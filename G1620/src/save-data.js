import { MAX_LEVELS } from "./level-loader.js";

const STORAGE_KEY = "g1620.progress.v1";
const SAVE_VERSION = 1;
const MAX_SAVED_SCORE = 10000000;

function createBestScores() {
  return Object.fromEntries(
    Array.from({ length: MAX_LEVELS }, (_, index) => [index + 1, 0]),
  );
}

function isValidScore(score) {
  return (
    Number.isSafeInteger(score) && score >= 0 && score <= MAX_SAVED_SCORE
  );
}

function createDefaultSaveData(notice = "") {
  return {
    bestScores: createBestScores(),
    completedLevels: [],
    soundEnabled: true,
    notice,
  };
}

function isValidSaveData(data) {
  return (
    data &&
    typeof data === "object" &&
    data.version === SAVE_VERSION &&
    data.bestScores &&
    isValidScore(data.bestScores[1]) &&
    isValidScore(data.bestScores[2]) &&
    Array.from({ length: MAX_LEVELS - 2 }, (_, index) => index + 3).every(
      (level) =>
        !(level in data.bestScores) || isValidScore(data.bestScores[level]),
    ) &&
    Array.isArray(data.completedLevels) &&
    data.completedLevels.every(
      (level) => Number.isInteger(level) && level >= 1 && level <= MAX_LEVELS,
    ) &&
    typeof data.soundEnabled === "boolean"
  );
}

export function loadSaveData() {
  let serialized;
  try {
    serialized = window.localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    console.error("G1620 progress could not be read from local storage.", error);
    return createDefaultSaveData("SAVING UNAVAILABLE");
  }

  if (serialized === null) {
    return createDefaultSaveData();
  }

  try {
    const data = JSON.parse(serialized);
    if (!isValidSaveData(data)) {
      throw new TypeError("Saved G1620 progress has an invalid shape.");
    }

    return {
      bestScores: { ...createBestScores(), ...data.bestScores },
      completedLevels: [...new Set(data.completedLevels)],
      soundEnabled: data.soundEnabled,
      notice: "",
    };
  } catch (error) {
    console.error("G1620 progress is invalid and has been reset.", error);
    return createDefaultSaveData("SAVE DATA INVALID - PROGRESS RESET");
  }
}

export function saveProgress({ bestScores, completedLevels, soundEnabled }) {
  const data = {
    version: SAVE_VERSION,
    bestScores: Object.fromEntries(
      Array.from(
        { length: MAX_LEVELS },
        (_, index) => [index + 1, bestScores[index + 1]],
      ),
    ),
    completedLevels: [...new Set(completedLevels)],
    soundEnabled,
  };

  if (!isValidSaveData(data)) {
    throw new TypeError("G1620 progress cannot be saved in an invalid format.");
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return "";
  } catch (error) {
    console.error("G1620 progress could not be saved to local storage.", error);
    return "SAVING UNAVAILABLE - PROGRESS NOT STORED";
  }
}
