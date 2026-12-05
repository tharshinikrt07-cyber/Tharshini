import {
  createLevelThreeState,
  getLevelThreePantographLayout,
  LEVEL_THREE_ACCURACY_GOAL,
  updateLevelThreeRig,
} from "./level-three.js";
import {
  evaluateTraceAccuracy,
  updateBlueprintTrace,
} from "./blueprint.js";
import { getPantographGeometry, mapMiniaturePoint } from "./pantograph.js";
import { createStormSystem, updateStormSystem } from "./storms.js";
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

export { updateLevelThreeRig as updateLevelFiveRig };
