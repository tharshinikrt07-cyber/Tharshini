import { GAME_STATES } from "./game-state.js";
import {
  createLevelThreeState,
  getLevelThreePantographLayout,
  LEVEL_THREE_ACCURACY_GOAL,
  updateLevelThreeRig,
} from "./level-three.js";
import {
  evaluateTraceAccuracy,
  renderBlueprintTrace,
  renderWallTrace,
  updateBlueprintTrace,
} from "./blueprint.js";
import {
  getPantographGeometry,
  mapMiniaturePoint,
  renderPantographRig,
} from "./pantograph.js";
import { renderGiantWall } from "./sea-chart.js";
import {
  createStormSystem,
  renderStormSystem,
  updateStormSystem,
} from "./storms.js";
import { SCARCE_VENT_RESERVE_SECONDS } from "./vent-reserve.js";

export const LEVEL_FIVE_PANTOGRAPH_COUNT = 3;
export const LEVEL_FIVE_STORM_SPEED_MULTIPLIER = 2;
export const LEVEL_FIVE_VENT_RESERVE_SECONDS =
  SCARCE_VENT_RESERVE_SECONDS;

export function createLevelFiveState() {
  const state = createLevelThreeState();

  for (const pantograph of state.pantographs) {
    pantograph.stormSystem = createStormSystem(
      LEVEL_FIVE_STORM_SPEED_MULTIPLIER,
    );
  }

  return {
    ...state,
    levelNumber: 5,
    ventReserveSeconds: LEVEL_FIVE_VENT_RESERVE_SECONDS,
  };
}

export function updateLevelFive(state, input, deltaSeconds, width, height) {
  if (state.completed) {
    return false;
  }

  for (const [index, pantograph] of state.pantographs.entries()) {
    pantograph.completionEffectSeconds = Math.max(
      0,
      pantograph.completionEffectSeconds - deltaSeconds,
    );

    const layout = getLevelThreePantographLayout(index, width, height);
    const geometry = getPantographGeometry(
      pantograph.rig,
      width,
      height,
      layout,
    );
    const outputPoint = mapMiniaturePoint(
      geometry.needle,
      geometry.pivot,
      layout.wallBounds.origin,
      pantograph.rig.scale,
    );

    updateStormSystem(
      pantograph.stormSystem,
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
    activePantograph.stormSystem.blocked,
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
    const nextIndex = state.pantographs.findIndex(
      (pantograph, index) => index > activeIndex && !pantograph.completed,
    );
    state.activePantographIndex =
      nextIndex >= 0
        ? nextIndex
        : state.pantographs.findIndex((pantograph) => !pantograph.completed);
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

function drawLevelFiveStatus(context, state, screen, width) {
  const compact = width < 520;
  const fontSize = Math.max(8, Math.min(11, width * 0.014));
  const panelWidth = Math.min(
    width - 24,
    compact ? Math.max(160, width * 0.6) : 380,
  );
  const panelHeight = fontSize * 4.1 + 12;
  const panelX = 12;
  const panelY = 54;
  const pantograph = state.pantographs[state.activePantographIndex];
  const storm = pantograph.stormSystem;
  const isComplete = [
    GAME_STATES.LEVEL_COMPLETE,
    GAME_STATES.GAME_COMPLETE,
  ].includes(screen);
  const title =
    screen === GAME_STATES.GAME_COMPLETE
      ? "FIVE-LEVEL ATLAS COMPLETE"
      : isComplete
        ? "FINAL STORM ROUTE CHARTED"
        : `LEVEL 5 - RIG ${state.activePantographIndex + 1} OF ${state.pantographs.length}`;
  const detail =
    screen === GAME_STATES.GAME_COMPLETE
      ? "All five charts are complete."
      : isComplete
        ? "ENTER/SPACE: COMPLETE ATLAS | R: REPLAY"
        : `Coverage ${pantograph.accuracy}% / ${LEVEL_THREE_ACCURACY_GOAL}% | VENT ${state.ventReserveSeconds.toFixed(1)}s`;
  const controls = storm.blocked
    ? "ROUTE BLOCKED - TURN NEEDLE"
    : storm.warning
      ? "STORM NEAR - REPOSITION"
      : compact
        ? "1-3 / TAB | V VENT | P PAUSE"
        : "1-3 OR CLICK SELECT | TAB NEXT | V VENT | P PAUSE";

  context.save();
  context.fillStyle = "rgba(244, 233, 204, 0.95)";
  context.fillRect(panelX, panelY, panelWidth, panelHeight);
  context.strokeStyle = storm.blocked ? "#8f4338" : "#836b45";
  context.lineWidth = 1.5;
  context.strokeRect(panelX, panelY, panelWidth, panelHeight);
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillStyle = "#8f4338";
  context.font = `bold ${fontSize}px Georgia, serif`;
  context.fillText(
    title,
    panelX + 9,
    panelY + fontSize * 1.1,
    panelWidth - 18,
  );
  context.fillStyle = "#514733";
  context.font = `${fontSize}px Georgia, serif`;
  context.fillText(
    detail,
    panelX + 9,
    panelY + fontSize * 2.35,
    panelWidth - 18,
  );
  if (screen === GAME_STATES.PLAYING) {
    context.fillText(
      controls,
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

export function renderLevelFive(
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
      `FINAL RIG ${index + 1}`,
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
    renderStormSystem(
      context,
      pantograph.stormSystem,
      width,
      height,
      false,
    );
    drawCompletionEffect(context, pantograph, layout.wallBounds.origin);
  }

  drawLevelFiveStatus(context, state, screen, width);
}

export { updateLevelThreeRig as updateLevelFiveRig };
