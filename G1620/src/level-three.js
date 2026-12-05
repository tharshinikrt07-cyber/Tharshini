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
  renderPantographRig,
  updatePantographRig,
} from "./pantograph.js";
import { getChartLayout, renderGiantWall } from "./sea-chart.js";

export const LEVEL_THREE_PANTOGRAPH_COUNT = 3;
export const LEVEL_THREE_ACCURACY_GOAL = 40;

const PANTOGRAPH_ROW_POSITIONS = Object.freeze([0.32, 0.6, 0.88]);
const PANTOGRAPH_SELECTION_ACTIONS = Object.freeze([
  "selectPantographOne",
  "selectPantographTwo",
  "selectPantographThree",
]);

export function createLevelThreeState() {
  return {
    activePantographIndex: 0,
    pantographs: Array.from(
      { length: LEVEL_THREE_PANTOGRAPH_COUNT },
      () => ({
        rig: createPantographRig(),
        trace: createBlueprintTrace(),
        accuracy: 0,
        completed: false,
        completionEffectSeconds: 0,
      }),
    ),
    completed: false,
  };
}

export function getLevelThreePantographLayout(index, width, height) {
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= LEVEL_THREE_PANTOGRAPH_COUNT ||
    width <= 0 ||
    height <= 0
  ) {
    throw new TypeError("Level 3 layouts require a valid rig and canvas.");
  }

  const chart = getChartLayout(width, height);
  const laneHeight = chart.chartHeight / LEVEL_THREE_PANTOGRAPH_COUNT;
  const centerY = chart.chartY + chart.chartHeight * PANTOGRAPH_ROW_POSITIONS[index];
  const armLength =
    Math.min(width, height) * (height < 400 ? 0.055 : 0.075);
  const wallWidth = chart.chartWidth * 0.25;
  const wallHeight = Math.min(laneHeight * 0.46, wallWidth * 0.54);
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

function findNextIncompletePantograph(state, startIndex) {
  for (let offset = 1; offset <= state.pantographs.length; offset += 1) {
    const index = (startIndex + offset) % state.pantographs.length;
    if (!state.pantographs[index].completed) {
      return index;
    }
  }

  return startIndex;
}

function selectPantographFromInput(state, input, width, height) {
  for (const [index, action] of PANTOGRAPH_SELECTION_ACTIONS.entries()) {
    if (
      input.actionsPressed.has(action) &&
      !state.pantographs[index].completed
    ) {
      state.activePantographIndex = index;
      return;
    }
  }

  if (input.actionsPressed.has("nextPantograph")) {
    state.activePantographIndex = findNextIncompletePantograph(
      state,
      state.activePantographIndex,
    );
    return;
  }

  if (!input.buttonsPressed.has(0)) {
    return;
  }

  let closestIndex = -1;
  let closestDistance = Infinity;
  for (let index = 0; index < state.pantographs.length; index += 1) {
    if (state.pantographs[index].completed) {
      continue;
    }

    const layout = getLevelThreePantographLayout(index, width, height);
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
    state.activePantographIndex = closestIndex;
  }
}

export function updateLevelThreeRig(state, input, deltaSeconds, width, height) {
  selectPantographFromInput(state, input, width, height);
  const activePantograph = state.pantographs[state.activePantographIndex];

  if (activePantograph.completed) {
    return { azimuthChange: 0, scaleChange: 0 };
  }

  const layout = getLevelThreePantographLayout(
    state.activePantographIndex,
    width,
    height,
  );
  const previousAzimuth = activePantograph.rig.azimuth;
  const previousScale = activePantograph.rig.scale;
  updatePantographRig(
    activePantograph.rig,
    input,
    deltaSeconds,
    width,
    height,
    layout,
  );
  const azimuthDifference =
    activePantograph.rig.azimuth - previousAzimuth;

  return {
    azimuthChange: Math.atan2(
      Math.sin(azimuthDifference),
      Math.cos(azimuthDifference),
    ),
    scaleChange: activePantograph.rig.scale - previousScale,
  };
}

export function updateLevelThree(state, input, deltaSeconds, width, height) {
  if (state.completed) {
    return false;
  }

  for (const pantograph of state.pantographs) {
    pantograph.completionEffectSeconds = Math.max(
      0,
      pantograph.completionEffectSeconds - deltaSeconds,
    );
  }

  const activeIndex = state.activePantographIndex;
  const activePantograph = state.pantographs[activeIndex];
  if (activePantograph.completed) {
    return false;
  }

  const layout = getLevelThreePantographLayout(activeIndex, width, height);
  const geometry = getPantographGeometry(
    activePantograph.rig,
    width,
    height,
    layout,
  );
  updateBlueprintTrace(
    activePantograph.trace,
    input,
    geometry.needle,
    geometry.pivot,
    geometry.armLength,
    activePantograph.rig.scale,
  );
  activePantograph.accuracy = evaluateTraceAccuracy(
    activePantograph.trace,
    layout.wallBounds,
    geometry.armLength,
  ).accuracy;

  if (activePantograph.accuracy < LEVEL_THREE_ACCURACY_GOAL) {
    return false;
  }

  activePantograph.completed = true;
  activePantograph.trace.activeStroke = null;
  activePantograph.completionEffectSeconds = 0.72;
  state.completed = state.pantographs.every(
    (pantograph) => pantograph.completed,
  );
  if (!state.completed) {
    state.activePantographIndex = findNextIncompletePantograph(
      state,
      activeIndex,
    );
  }
  return true;
}

function drawCompletionEffect(context, pantograph, origin) {
  if (pantograph.completionEffectSeconds <= 0) {
    return;
  }

  const progress = 1 - pantograph.completionEffectSeconds / 0.72;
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
  context.restore();
}

function drawLevelThreeStatus(context, state, screen, width) {
  const compact = width < 520;
  const fontSize = Math.max(8, Math.min(11, width * 0.014));
  const panelWidth = Math.min(
    width - 24,
    compact ? Math.max(160, width * 0.58) : 360,
  );
  const panelHeight = fontSize * 4.1 + 12;
  const panelX = 12;
  const panelY = 54;
  const pantograph = state.pantographs[state.activePantographIndex];
  const contextLine = compact
    ? "1-3 / TAB SWITCH | V VENT | P PAUSE"
    : "1-3 OR CLICK SELECT | TAB NEXT | V VENT | P PAUSE";
  const statusTitle =
    screen === GAME_STATES.LEVEL_COMPLETE
      ? "ALL THREE PANTOGRAPHS - ROUTE CHARTED"
      : `LEVEL 3 - PANTOGRAPH ${state.activePantographIndex + 1} OF ${state.pantographs.length}`;
  const statusDetail =
    screen === GAME_STATES.LEVEL_COMPLETE
      ? "Press R to replay the multi-rig passage."
      : `Coverage ${pantograph.accuracy}% / ${LEVEL_THREE_ACCURACY_GOAL}%`;

  context.save();
  context.fillStyle = "rgba(244, 233, 204, 0.95)";
  context.fillRect(panelX, panelY, panelWidth, panelHeight);
  context.strokeStyle = "#836b45";
  context.lineWidth = 1.5;
  context.strokeRect(panelX, panelY, panelWidth, panelHeight);
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillStyle = "#8f4338";
  context.font = `bold ${fontSize}px Georgia, serif`;
  context.fillText(
    statusTitle,
    panelX + 9,
    panelY + fontSize * 1.1,
    panelWidth - 18,
  );
  context.fillStyle = "#514733";
  context.font = `${fontSize}px Georgia, serif`;
  context.fillText(
    statusDetail,
    panelX + 9,
    panelY + fontSize * 2.35,
    panelWidth - 18,
  );
  if (screen === GAME_STATES.PLAYING) {
    context.fillText(
      contextLine,
      panelX + 9,
      panelY + fontSize * 3.6,
      panelWidth - 18,
    );
  }

  const markerY = panelY + panelHeight - 8;
  const markerGap = 5;
  const markerWidth = Math.min(
    18,
    (panelWidth - 28) / state.pantographs.length,
  );
  const markersWidth =
    markerWidth * state.pantographs.length +
    markerGap * (state.pantographs.length - 1);
  const markerStartX = panelX + panelWidth - markersWidth - 10;

  state.pantographs.forEach((entry, index) => {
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
      : index === state.activePantographIndex
        ? "#8f4338"
        : "#b7a982";
    context.fill();
  });
  context.restore();
}

export function renderLevelThree(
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
  for (const [index, pantograph] of state.pantographs.entries()) {
    const layout = getLevelThreePantographLayout(index, width, height);
    const geometry = getPantographGeometry(
      pantograph.rig,
      width,
      height,
      layout,
    );
    renderGiantWall(
      context,
      layout.wallBounds,
      labelSize,
      `PANTOGRAPH ${index + 1} WALL`,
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
    context.setLineDash(index === state.activePantographIndex ? [4, 3] : [2, 5]);
    context.strokeStyle = pantograph.completed
      ? "rgba(85, 123, 98, 0.9)"
      : index === state.activePantographIndex
        ? "rgba(143, 67, 56, 0.9)"
        : "rgba(131, 107, 69, 0.6)";
    context.lineWidth = index === state.activePantographIndex ? 1.8 : 1;
    context.stroke();
    context.restore();
    renderWallTrace(
      context,
      pantograph.trace,
      layout.wallBounds,
      geometry.armLength,
      width,
      height,
    );
    renderBlueprintTrace(
      context,
      pantograph.trace,
      geometry.pivot,
      geometry.armLength,
      width,
      height,
      { showLabels: false },
    );
    renderPantographRig(
      context,
      pantograph.rig,
      width,
      height,
      elapsedSeconds,
      layout.wallBounds,
      layout,
    );
    drawCompletionEffect(context, pantograph, layout.wallBounds.origin);
  }

  drawLevelThreeStatus(context, state, screen, width);
}
