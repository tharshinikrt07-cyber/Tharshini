import { createLevelOneProgress } from "./level-one.js";
import { createLevelTwoState } from "./level-two.js";
import { createLevelThreeState } from "./level-three.js";
import { createLevelFourState } from "./level-four.js";
import { createLevelFiveState } from "./level-five.js";

export const MAX_LEVELS = 5;

const levelLoaders = new Map([
  [
    1,
    () => ({
      levelOneProgress: createLevelOneProgress(),
      levelTwoState: null,
      levelThreeState: null,
    }),
  ],
  [
    2,
    () => ({
      levelOneProgress: createLevelOneProgress(),
      levelTwoState: createLevelTwoState(),
      levelThreeState: null,
    }),
  ],
  [
    3,
    () => ({
      levelOneProgress: createLevelOneProgress(),
      levelTwoState: null,
      levelThreeState: createLevelThreeState(),
    }),
  ],
  [
    4,
    () => ({
      levelOneProgress: createLevelOneProgress(),
      levelTwoState: null,
      levelThreeState: null,
      levelFourState: createLevelFourState(),
    }),
  ],
  [
    5,
    () => ({
      levelOneProgress: createLevelOneProgress(),
      levelTwoState: null,
      levelThreeState: null,
      levelFiveState: createLevelFiveState(),
    }),
  ],
]);

export function createLevelState(level) {
  if (!Number.isInteger(level) || level < 1 || level > MAX_LEVELS) {
    throw new RangeError(`Level number must be between 1 and ${MAX_LEVELS}.`);
  }

  const loadLevel = levelLoaders.get(level);
  if (!loadLevel) {
    throw new Error(`Level ${level} has not been implemented yet.`);
  }

  return loadLevel();
}
