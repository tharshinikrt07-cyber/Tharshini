import { GAME_STATES } from "./game-state.js";
import {
  createBlueprintTrace,
  evaluateTraceAccuracy,
  renderBlueprintTrace,
  renderWallTrace,
  updateBlueprintTrace,
} from "./blueprint.js";
import {
  createPantographRig,
  getPantographGeometry,
  mapMiniaturePoint,
  renderPantographRig,
  updatePantographRig,
} from "./pantograph.js";
import { getChartLayout, renderGiantWall } from "./sea-chart.js";
import {
  createStormSystem,
  renderStormSystem,
  updateStormSystem,
} from "./storms.js";

export const LEVEL_TWO_NODE_COUNT = 3;
export const LEVEL_TWO_ACCURACY_GOAL = 40;

const NODE_SELECTION_ACTIONS = Object.freeze([
  "selectNodeOne",
  "selectNodeTwo",
  "selectNodeThree",
]);

export function createLevelTwoState(stormSpeedMultiplier = 1) {
  return {
    activeNodeIndex: 0,
    nodes: Array.from({ length: LEVEL_TWO_NODE_COUNT }, () => ({
      rig: createPantographRig(),
      trace: createBlueprintTrace(),
      stormSystem: createStormSystem(stormSpeedMultiplier),
      accuracy: 0,
      completed: false,
      completionEffectSeconds: 0,
    })),
    completed: false,
  };
}

export function getLevelTwoNodeLayout(nodeIndex, width, height) {
  if (
    !Number.isInteger(nodeIndex) ||
    nodeIndex < 0 ||
    nodeIndex >= LEVEL_TWO_NODE_COUNT ||
    width <= 0 ||
    height <= 0
  ) {
    throw new TypeError("Level 2 node layouts require a valid node and canvas.");
  }

  const chart = getChartLayout(width, height);
  const shortViewport = height < 400;
  const armLength =
    Math.min(width, height) * (shortViewport ? 0.055 : 0.075);
  const baseTopInset =
    width < 520 ? Math.min(40, chart.chartHeight * 0.12) : 0;
  const statusFontSize = Math.max(8, Math.min(11, width * 0.014));
  const statusBottom = 54 + statusFontSize * 4.1 + 12;
  const firstCenterWithoutInset =
    chart.chartY + chart.chartHeight / (LEVEL_TWO_NODE_COUNT * 2);
  const requiredTopInset = shortViewport
    ? Math.max(
        0,
        ((statusBottom + armLength + 12 - firstCenterWithoutInset) *
          LEVEL_TWO_NODE_COUNT) /
          (LEVEL_TWO_NODE_COUNT - 0.5),
      )
    : 0;
  const topInset = Math.min(
    chart.chartHeight * 0.6,
    Math.max(baseTopInset, requiredTopInset),
  );
  const rowHeight =
    (chart.chartHeight - topInset) / LEVEL_TWO_NODE_COUNT;
  const centerY =
    chart.chartY + topInset + rowHeight * (nodeIndex + 0.5);
  const wallWidth = chart.chartWidth * 0.25;
  const wallHeight = Math.min(rowHeight * 0.46, wallWidth * 0.54);
  const wallX = chart.chartX + chart.chartWidth * 0.68;
  const wallY = centerY - wallHeight / 2;
  const wallBounds = {
    x: wallX,
    y: wallY,
    width: wallWidth,
    height: wallHeight,
    origin: {
      x: wallX + wallWidth / 2,
      y: centerY,
    },
  };

  return {
    pivot: {
      x: chart.chartX + chart.chartWidth * 0.4,
      y: centerY,
    },
    armLength,
    wallBounds,
  };
}

function findNextIncompleteNode(state, startIndex) {
  for (let offset = 1; offset <= state.nodes.length; offset += 1) {
    const index = (startIndex + offset) % state.nodes.length;
    if (!state.nodes[index].completed) {
      return index;
    }
  }

  return startIndex;
}

function selectNodeFromInput(state, input, width, height) {
  for (const [index, action] of NODE_SELECTION_ACTIONS.entries()) {
    if (input.actionsPressed.has(action) && !state.nodes[index].completed) {
      state.activeNodeIndex = index;
      return;
    }
  }

  if (input.actionsPressed.has("nextNode")) {
    state.activeNodeIndex = findNextIncompleteNode(
      state,
      state.activeNodeIndex,
    );
    return;
  }

  if (!input.buttonsPressed.has(0)) {
    return;
  }

  let closestIndex = -1;
  let closestDistance = Infinity;
  for (let index = 0; index < state.nodes.length; index += 1) {
    if (state.nodes[index].completed) {
      continue;
    }

    const layout = getLevelTwoNodeLayout(index, width, height);
    const distance = Math.hypot(
      input.pointer.x - layout.pivot.x,
      input.pointer.y - layout.pivot.y,
    );
    if (distance <= layout.armLength * 1.35 && distance < closestDistance) {
      closestIndex = index;
      closestDistance = distance;
    }
  }

  if (closestIndex >= 0) {
    state.activeNodeIndex = closestIndex;
  }
}

export function updateLevelTwoRig(state, input, deltaSeconds, width, height) {
  selectNodeFromInput(state, input, width, height);
  const node = state.nodes[state.activeNodeIndex];

  if (node.completed) {
    return { azimuthChange: 0, scaleChange: 0 };
  }

  const layout = getLevelTwoNodeLayout(
    state.activeNodeIndex,
    width,
    height,
  );
  const previousAzimuth = node.rig.azimuth;
  const previousScale = node.rig.scale;
  updatePantographRig(
    node.rig,
    input,
    deltaSeconds,
    width,
    height,
    layout,
  );
  const azimuthDifference = node.rig.azimuth - previousAzimuth;

  return {
    azimuthChange: Math.atan2(
      Math.sin(azimuthDifference),
      Math.cos(azimuthDifference),
    ),
    scaleChange: node.rig.scale - previousScale,
  };
}

export function updateLevelTwo(state, input, deltaSeconds, width, height) {
  if (state.completed) {
    return;
  }

  const activeNodeIndex = state.activeNodeIndex;

  for (const [index, node] of state.nodes.entries()) {
    node.completionEffectSeconds = Math.max(
      0,
      node.completionEffectSeconds - deltaSeconds,
    );
    const layout = getLevelTwoNodeLayout(index, width, height);
    const geometry = getPantographGeometry(
      node.rig,
      width,
      height,
      layout,
    );
    const outputPoint = mapMiniaturePoint(
      geometry.needle,
      geometry.pivot,
      layout.wallBounds.origin,
      node.rig.scale,
    );

    updateStormSystem(
      node.stormSystem,
      deltaSeconds,
      width,
      height,
      geometry.pivot,
      geometry.armLength,
      layout.wallBounds,
      geometry.needle,
      outputPoint,
      0.65,
    );

    if (index !== activeNodeIndex || node.completed) {
      continue;
    }

    updateBlueprintTrace(
      node.trace,
      input,
      geometry.needle,
      geometry.pivot,
      geometry.armLength,
      node.rig.scale,
      node.stormSystem.blocked,
    );
    node.accuracy = evaluateTraceAccuracy(
      node.trace,
      layout.wallBounds,
      geometry.armLength,
    ).accuracy;
    if (node.accuracy >= LEVEL_TWO_ACCURACY_GOAL) {
      node.completed = true;
      node.trace.activeStroke = null;
      node.completionEffectSeconds = 0.72;
    }
  }

  if (state.nodes[activeNodeIndex].completed) {
    if (state.nodes.every((node) => node.completed)) {
      state.completed = true;
    } else {
      state.activeNodeIndex = findNextIncompleteNode(state, activeNodeIndex);
    }
  }
}

function drawNodeLinks(context, state, width, height) {
  context.save();
  context.strokeStyle = "rgba(151, 117, 61, 0.82)";
  context.lineWidth = 2;
  context.setLineDash([5, 5]);

  for (let index = 0; index < state.nodes.length - 1; index += 1) {
    const current = getLevelTwoNodeLayout(index, width, height).wallBounds;
    const next = getLevelTwoNodeLayout(index + 1, width, height).wallBounds;
    context.beginPath();
    context.moveTo(
      current.origin.x,
      current.y + current.height,
    );
    context.lineTo(next.origin.x, next.y);
    context.stroke();
  }

  context.restore();
}

function drawNodeCompletionEffect(context, node, origin) {
  if (node.completionEffectSeconds <= 0) {
    return;
  }

  const progress = 1 - node.completionEffectSeconds / 0.72;
  const radius = 8 + progress * 34;
  context.save();
  context.globalAlpha = 1 - progress;
  context.shadowColor = "#f3d37e";
  context.shadowBlur = 12 * (1 - progress);
  context.strokeStyle = "#f0d48d";
  context.lineWidth = 2;
  context.beginPath();
  context.arc(origin.x, origin.y, radius, 0, Math.PI * 2);
  context.stroke();
  context.beginPath();
  for (let ray = 0; ray < 8; ray += 1) {
    const angle = (ray * Math.PI) / 4;
    context.moveTo(
      origin.x + Math.cos(angle) * radius * 0.48,
      origin.y + Math.sin(angle) * radius * 0.48,
    );
    context.lineTo(
      origin.x + Math.cos(angle) * (radius + 7),
      origin.y + Math.sin(angle) * (radius + 7),
    );
  }
  context.stroke();
  context.restore();
}

function drawLevelTwoStatus(context, state, screen, width, height) {
  const levelNumber = state.levelNumber || 2;
  const hasVentReserve = Number.isFinite(state.ventReserveSeconds);
  const compact = width < 520;
  const fontSize = Math.max(8, Math.min(11, width * 0.014));
  const panelWidth = Math.min(
    width - 24,
    compact ? Math.max(160, width * 0.54) : 340,
  );
  const panelHeight = fontSize * 4.1 + 12;
  const panelX = 12;
  const panelY = 54;
  const node = state.nodes[state.activeNodeIndex];
  const stormMessage = node.stormSystem.blocked
    ? "ROUTE BLOCKED - TURN NEEDLE"
    : node.stormSystem.warning
      ? "STORM NEAR - REPOSITION"
      : compact
        ? "1-3 / CLICK | TAB | V | P PAUSE"
        : "1-3 / CLICK SWITCH | TAB NEXT | V VENT | P PAUSE";

  context.save();
  context.fillStyle = "rgba(244, 233, 204, 0.95)";
  context.fillRect(panelX, panelY, panelWidth, panelHeight);
  context.strokeStyle = node.stormSystem.blocked ? "#8f4338" : "#836b45";
  context.lineWidth = 1.5;
  context.strokeRect(panelX, panelY, panelWidth, panelHeight);
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillStyle = "#8f4338";
  context.font = `bold ${fontSize}px Georgia, serif`;

  if (screen === GAME_STATES.LEVEL_COMPLETE) {
    context.fillText(
      levelNumber === 4
        ? "SUPPLY ROUTE CHARTED - ALL THREE NODES COMPLETE"
        : "NETWORK CHARTED - ALL THREE NODES COMPLETE",
      panelX + 9,
      panelY + fontSize * 1.15,
      panelWidth - 18,
    );
    context.fillStyle = "#514733";
    context.fillText(
      levelNumber === 4
        ? "Press R to replay the scarce supply route."
        : "Press R to replay the storm route.",
      panelX + 9,
      panelY + fontSize * 2.7,
      panelWidth - 18,
    );
    context.restore();
    return;
  }

  context.fillText(
    `LEVEL ${levelNumber} - NODE ${state.activeNodeIndex + 1} OF ${state.nodes.length}`,
    panelX + 9,
    panelY + fontSize * 1.1,
    panelWidth - 18,
  );
  context.fillStyle = "#514733";
  context.fillText(
    `Coverage ${node.accuracy}% / ${LEVEL_TWO_ACCURACY_GOAL}%${
      hasVentReserve ? ` | VENT ${state.ventReserveSeconds.toFixed(1)}s` : ""
    }`,
    panelX + 9,
    panelY + fontSize * 2.35,
    panelWidth - 18,
  );
  context.fillStyle = node.stormSystem.blocked ? "#8f4338" : "#514733";
  context.fillText(
    stormMessage,
    panelX + 9,
    panelY + fontSize * 3.6,
    panelWidth - 18,
  );

  const markerY = panelY + panelHeight - 8;
  const markerWidth = Math.min(18, (panelWidth - 28) / state.nodes.length);
  const markerGap = 5;
  const markersWidth =
    markerWidth * state.nodes.length + markerGap * (state.nodes.length - 1);
  const markerStartX = panelX + panelWidth - markersWidth - 10;

  state.nodes.forEach((entry, index) => {
    context.beginPath();
    context.arc(
      markerStartX + index * (markerWidth + markerGap) + markerWidth / 2,
      markerY,
      3,
      0,
      Math.PI * 2,
    );
    context.fillStyle = entry.completed
      ? "#557b62"
      : index === state.activeNodeIndex
        ? "#8f4338"
        : "#b7a982";
    context.fill();
  });
  context.restore();
}

export function renderLevelTwo(
  context,
  state,
  screen,
  width,
  height,
  elapsedSeconds,
) {
  if (width <= 0 || height <= 0) {
    return;
  }

  const labelSize = Math.max(8, Math.min(11, width * 0.012));
  drawNodeLinks(context, state, width, height);

  for (const [index, node] of state.nodes.entries()) {
    const layout = getLevelTwoNodeLayout(index, width, height);
    const geometry = getPantographGeometry(
      node.rig,
      width,
      height,
      layout,
    );
    renderGiantWall(
      context,
      layout.wallBounds,
      labelSize,
      state.levelNumber === 4
        ? `SCARCE SUPPLY NODE ${index + 1}`
        : `LINKED NODE ${index + 1}`,
    );
    context.save();
    context.beginPath();
    context.arc(
      geometry.pivot.x,
      geometry.pivot.y,
      geometry.armLength + 5,
      0,
      Math.PI * 2,
    );
    context.setLineDash(index === state.activeNodeIndex ? [4, 3] : [2, 5]);
    context.strokeStyle = node.completed
      ? "rgba(85, 123, 98, 0.9)"
      : index === state.activeNodeIndex
        ? "rgba(143, 67, 56, 0.9)"
        : "rgba(131, 107, 69, 0.6)";
    context.lineWidth = index === state.activeNodeIndex ? 1.8 : 1;
    context.stroke();
    context.restore();
    renderWallTrace(
      context,
      node.trace,
      layout.wallBounds,
      geometry.armLength,
      width,
      height,
    );
    renderBlueprintTrace(
      context,
      node.trace,
      geometry.pivot,
      geometry.armLength,
      width,
      height,
    );
    renderPantographRig(
      context,
      node.rig,
      width,
      height,
      elapsedSeconds,
      layout.wallBounds,
      layout,
    );
    renderStormSystem(
      context,
      node.stormSystem,
      width,
      height,
      false,
    );
    drawNodeCompletionEffect(context, node, layout.wallBounds.origin);
  }

  drawLevelTwoStatus(context, state, screen, width, height);
}
