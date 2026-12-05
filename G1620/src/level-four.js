import { createLevelTwoState } from "./level-two.js";
import {
  consumeScarceVentReserve,
  SCARCE_VENT_RESERVE_SECONDS,
} from "./vent-reserve.js";

export const LEVEL_FOUR_STORM_SPEED_MULTIPLIER = 2;
export const LEVEL_FOUR_VENT_RESERVE_SECONDS =
  SCARCE_VENT_RESERVE_SECONDS;
export { consumeScarceVentReserve as consumeLevelFourVentReserve };

export function createLevelFourState() {
  return {
    ...createLevelTwoState(LEVEL_FOUR_STORM_SPEED_MULTIPLIER),
    levelNumber: 4,
    ventReserveSeconds: LEVEL_FOUR_VENT_RESERVE_SECONDS,
  };
}
