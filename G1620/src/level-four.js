import { createLevelTwoState } from "./level-two.js";

export const LEVEL_FOUR_STORM_SPEED_MULTIPLIER = 2;
export const LEVEL_FOUR_VENT_RESERVE_SECONDS = 6;

export function createLevelFourState() {
  return {
    ...createLevelTwoState(LEVEL_FOUR_STORM_SPEED_MULTIPLIER),
    levelNumber: 4,
    ventReserveSeconds: LEVEL_FOUR_VENT_RESERVE_SECONDS,
  };
}

export function consumeLevelFourVentReserve(
  state,
  isVenting,
  deltaSeconds,
) {
  if (
    !state ||
    !Number.isFinite(state.ventReserveSeconds) ||
    state.ventReserveSeconds < 0 ||
    state.ventReserveSeconds > LEVEL_FOUR_VENT_RESERVE_SECONDS ||
    typeof isVenting !== "boolean" ||
    !Number.isFinite(deltaSeconds) ||
    deltaSeconds < 0
  ) {
    throw new TypeError("Level 4 resource updates require valid state and timing.");
  }

  if (!isVenting || deltaSeconds === 0 || state.ventReserveSeconds === 0) {
    return 0;
  }

  const ventingSeconds = Math.min(deltaSeconds, state.ventReserveSeconds);
  state.ventReserveSeconds -= ventingSeconds;
  return ventingSeconds;
}
