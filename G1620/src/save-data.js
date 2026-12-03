const STORAGE_KEY = "g1620.progress.v1";
const SAVE_VERSION = 1;
const MAX_SAVED_SCORE = 10000000;

function createDefaultSaveData(notice = "") {
  return {
    bestScores: { 1: 0, 2: 0 },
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
    Number.isSafeInteger(data.bestScores[1]) &&
    data.bestScores[1] >= 0 &&
    data.bestScores[1] <= MAX_SAVED_SCORE &&
    Number.isSafeInteger(data.bestScores[2]) &&
    data.bestScores[2] >= 0 &&
    data.bestScores[2] <= MAX_SAVED_SCORE &&
    Array.isArray(data.completedLevels) &&
    data.completedLevels.every((level) => level === 1 || level === 2) &&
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
      bestScores: { ...data.bestScores },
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
    bestScores: { 1: bestScores[1], 2: bestScores[2] },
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
