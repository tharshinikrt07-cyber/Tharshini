import { createBlueprintTrace } from "./blueprint.js";
import {
  createPantographRig,
  updatePantographRig,
} from "./pantograph.js";

export const LEVEL_THREE_PANTOGRAPH_COUNT = 3;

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
      }),
    ),
  };
}

function selectPantographFromInput(state, input) {
  for (const [index, action] of PANTOGRAPH_SELECTION_ACTIONS.entries()) {
    if (input.actionsPressed.has(action)) {
      state.activePantographIndex = index;
      return;
    }
  }

  if (input.actionsPressed.has("nextPantograph")) {
    state.activePantographIndex =
      (state.activePantographIndex + 1) % state.pantographs.length;
  }
}

export function updateLevelThreeRig(
  state,
  input,
  deltaSeconds,
  width,
  height,
  layouts = [],
) {
  selectPantographFromInput(state, input);
  const activePantograph = state.pantographs[state.activePantographIndex];
  const previousAzimuth = activePantograph.rig.azimuth;
  const previousScale = activePantograph.rig.scale;

  updatePantographRig(
    activePantograph.rig,
    input,
    deltaSeconds,
    width,
    height,
    layouts[state.activePantographIndex],
  );

  const azimuthDifference =
    activePantograph.rig.azimuth - previousAzimuth;
  return {
    azimuthChange: Math.atan2(
      Math.sin(azimuthDifference),
      Math.cos(azimuthDifference),
    ),
    scaleChange: activePantograph.rig.scale - previousScale,
    activePantographIndex: state.activePantographIndex,
  };
}
