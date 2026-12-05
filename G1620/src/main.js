import {
  createInitialGameState,
  GAME_STATES,
  transitionGameState,
} from "./game-state.js";
import { createInputController } from "./input.js";
import {
  clearBlueprintTrace,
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
import { getWallBounds, renderSeaChart } from "./sea-chart.js";
import {
  createLevelOneProgress,
  renderLevelOne,
  updateLevelOneProgress,
} from "./level-one.js";
import {
  renderLevelTwo,
  updateLevelTwo,
  updateLevelTwoRig,
} from "./level-two.js";
import {
  renderLevelThree,
  updateLevelThree,
  updateLevelThreeRig,
} from "./level-three.js";
import { renderLevelFive, updateLevelFive } from "./level-five.js";
import {
  consumeScarceVentReserve,
  SCARCE_VENT_RESERVE_SECONDS,
} from "./vent-reserve.js";
import { createLevelState } from "./level-loader.js";
import {
  createPressureSystem,
  PRESSURE_REDLINE,
  renderPressureGauge,
  updatePressure,
} from "./pressure.js";
import {
  renderGameHud,
  renderLevelSelect,
  renderOutcome,
  renderPauseOverlay,
  getHoveredLevel,
  selectLevelFromInput,
  selectOutcomeAction,
  selectPauseAction,
} from "./game-ui.js";
import { createAudioManager } from "./audio.js";
import { loadSaveData, saveProgress } from "./save-data.js";

const MAX_DELTA_SECONDS = 0.1;
const COVERAGE_SCORE_MULTIPLIER = 10;
const COMPLETION_SCORE_BONUS = 250;
const PRESSURE_RESERVE_SCORE_MULTIPLIER = 2;
const canvas = document.getElementById("game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("The game canvas element is missing.");
}

const context = canvas.getContext("2d", { alpha: false });

if (!context) {
  throw new Error("A 2D canvas rendering context is unavailable.");
}

let gameState = createInitialGameState();
const savedProgress = loadSaveData();
const bestScores = { ...savedProgress.bestScores };
const completedLevels = new Set(savedProgress.completedLevels);
let saveNotice = savedProgress.notice;
export const audioManager = createAudioManager(savedProgress.soundEnabled);
export const inputController = createInputController(canvas);
export const pantographRig = createPantographRig();
export const blueprintTrace = createBlueprintTrace();
export const pressureSystem = createPressureSystem();
export let levelOneProgress = createLevelOneProgress();
export let levelTwoState = null;
export let levelThreeState = null;
export let levelFourState = null;
export let levelFiveState = null;
export let activeLevel = 1;
let canvasWidth = 0;
let canvasHeight = 0;
let elapsedSeconds = 0;
let animationSeconds = 0;
let screenEnteredAt = 0;
let previousFrameTime = null;
let hoveredLevel = null;

function transitionTo(screen) {
  gameState = transitionGameState(gameState, screen);
  screenEnteredAt = animationSeconds;
}

function persistProgress() {
  saveNotice = saveProgress({
    bestScores,
    completedLevels: Array.from(completedLevels),
    soundEnabled: audioManager.isEnabled(),
  });
}

function resetLevel(level) {
  const levelState = createLevelState(level);
  activeLevel = level;
  audioManager.setPaused(false);
  pressureSystem.value = 0;
  pressureSystem.isVenting = false;
  pantographRig.azimuth = 0;
  pantographRig.scale = 1;
  clearBlueprintTrace(blueprintTrace);
  levelOneProgress = levelState.levelOneProgress;
  levelTwoState = levelState.levelTwoState;
  levelThreeState = levelState.levelThreeState;
  levelFourState = levelState.levelFourState || null;
  levelFiveState = levelState.levelFiveState || null;
}

function getRunScore() {
  const nodes =
    activeLevel === 2
      ? levelTwoState.nodes
      : activeLevel === 3
        ? levelThreeState.pantographs
        : activeLevel === 4
          ? levelFourState.nodes
          : activeLevel === 5
            ? levelFiveState.pantographs
            : null;
  const coverage = nodes
    ? nodes.reduce((total, node) => total + node.accuracy, 0)
    : levelOneProgress.accuracy;
  const completedCount = nodes
    ? nodes.filter((node) => node.completed).length
    : Number(levelOneProgress.completed);

  return (
    Math.round(coverage * COVERAGE_SCORE_MULTIPLIER) +
    completedCount * COMPLETION_SCORE_BONUS
  );
}

function getFinalScore() {
  return (
    getRunScore() +
    Math.round(
      Math.max(0, 100 - pressureSystem.value) *
        PRESSURE_RESERVE_SCORE_MULTIPLIER,
    )
  );
}

function finishRun(screen) {
  transitionTo(screen);
  bestScores[activeLevel] = Math.max(bestScores[activeLevel], getFinalScore());
  if (
    screen === GAME_STATES.LEVEL_COMPLETE ||
    screen === GAME_STATES.GAME_COMPLETE
  ) {
    completedLevels.add(activeLevel);
  }
  persistProgress();
  audioManager.playEffect(
    [GAME_STATES.LEVEL_COMPLETE, GAME_STATES.GAME_COMPLETE].includes(screen)
      ? "complete"
      : "fail",
  );
}

function restartGame() {
  resetLevel(activeLevel);
  if (gameState.screen === GAME_STATES.PLAYING) {
    screenEnteredAt = animationSeconds;
  } else {
    transitionTo(GAME_STATES.PLAYING);
  }
  audioManager.playEffect("restart");
}

function returnToLevelSelect() {
  transitionTo(GAME_STATES.MENU);
  audioManager.setPaused(false);
}

function unlockAudio() {
  void audioManager.unlock();
}

window.addEventListener("keydown", unlockAudio);
window.addEventListener("pointerdown", unlockAudio, { passive: true });

function updateLevelOneRig(input, deltaSeconds) {
  const previousAzimuth = pantographRig.azimuth;
  const previousScale = pantographRig.scale;
  updatePantographRig(
    pantographRig,
    input,
    deltaSeconds,
    canvasWidth,
    canvasHeight,
  );
  const azimuthDifference = pantographRig.azimuth - previousAzimuth;

  return {
    azimuthChange: Math.atan2(
      Math.sin(azimuthDifference),
      Math.cos(azimuthDifference),
    ),
    scaleChange: pantographRig.scale - previousScale,
  };
}

function update(deltaSeconds) {
  if (canvasWidth <= 0 || canvasHeight <= 0) {
    return;
  }

  animationSeconds += deltaSeconds;
  if (gameState.screen !== GAME_STATES.PAUSED) {
    elapsedSeconds += deltaSeconds;
  }
  const input = inputController.getSnapshot();
  if (gameState.screen !== GAME_STATES.MENU) {
    hoveredLevel = null;
  }

  if (input.actionsPressed.has("toggleAudio")) {
    const soundEnabled = audioManager.toggle();
    if (soundEnabled) {
      audioManager.playEffect("toggle");
    }
    persistProgress();
  }

  if (gameState.screen === GAME_STATES.PAUSED) {
    const pauseAction = selectPauseAction(
      input,
      canvasWidth,
      canvasHeight,
    );
    if (pauseAction === "resume") {
      transitionTo(GAME_STATES.PLAYING);
      audioManager.setPaused(false);
      audioManager.playEffect("resume");
    } else if (pauseAction === "restart") {
      restartGame();
    } else if (pauseAction === "menu") {
      returnToLevelSelect();
    }
    return;
  }

  if (
    gameState.screen === GAME_STATES.GAME_OVER ||
    gameState.screen === GAME_STATES.LEVEL_COMPLETE ||
    gameState.screen === GAME_STATES.GAME_COMPLETE
  ) {
    const outcomeMode =
      gameState.screen === GAME_STATES.LEVEL_COMPLETE && activeLevel === 5
        ? "continue"
        : "replay";
    const outcomeAction = selectOutcomeAction(
      input,
      canvasWidth,
      canvasHeight,
      outcomeMode,
    );
    if (outcomeAction === "restart") {
      restartGame();
    } else if (outcomeAction === "menu") {
      returnToLevelSelect();
    } else if (outcomeAction === "continue") {
      transitionTo(GAME_STATES.GAME_COMPLETE);
      audioManager.playEffect("gameComplete");
    }
    return;
  }

  if (gameState.screen === GAME_STATES.PLAYING) {
    if (input.actionsPressed.has("pause")) {
      transitionTo(GAME_STATES.PAUSED);
      audioManager.setPaused(true);
      audioManager.playEffect("pause");
      return;
    }
    if (input.actionsPressed.has("restart")) {
      restartGame();
      return;
    }
  }

  if (gameState.screen === GAME_STATES.MENU) {
    const nextHoveredLevel = getHoveredLevel(
      input.pointer,
      canvasWidth,
      canvasHeight,
    );
    if (nextHoveredLevel !== hoveredLevel) {
      hoveredLevel = nextHoveredLevel;
      if (hoveredLevel !== null) {
        audioManager.playEffect("menuHover");
      }
    }

    const selectedLevel = selectLevelFromInput(
      input,
      canvasWidth,
      canvasHeight,
    );
    if (selectedLevel === null) {
      return;
    }
    hoveredLevel = null;
    resetLevel(selectedLevel);
    transitionTo(GAME_STATES.PLAYING);
    audioManager.playEffect("start");
    return;
  }

  if (gameState.screen !== GAME_STATES.PLAYING) {
    return;
  }

  const stormRouteState =
    activeLevel === 2
      ? levelTwoState
      : activeLevel === 4
        ? levelFourState
        : null;
  const multiRigState =
    activeLevel === 3
      ? levelThreeState
      : activeLevel === 5
        ? levelFiveState
        : null;
  const movement = stormRouteState
    ? updateLevelTwoRig(
        stormRouteState,
        input,
        deltaSeconds,
        canvasWidth,
        canvasHeight,
      )
      : multiRigState
        ? updateLevelThreeRig(
            multiRigState,
            input,
            deltaSeconds,
            canvasWidth,
            canvasHeight,
          )
        : updateLevelOneRig(input, deltaSeconds);
  const traceStarted =
    input.buttonsPressed.has(0) || input.actionsPressed.has("confirm");
  const activeStormBlocked =
    stormRouteState &&
    stormRouteState.nodes[stormRouteState.activeNodeIndex].stormSystem.blocked;
  const activePantographStormBlocked =
    multiRigState &&
    activeLevel === 5 &&
    multiRigState.pantographs[
      multiRigState.activePantographIndex
    ].stormSystem.blocked;
  if (traceStarted && !activeStormBlocked && !activePantographStormBlocked) {
    audioManager.playEffect("trace");
  }
  const ventRequested = input.actionsDown.has("vent");
  const scarceVentLevel = activeLevel === 4 || activeLevel === 5;
  const isVenting =
    scarceVentLevel
      ? ventRequested && pressureSystem.value > 0
      : ventRequested;
  const requestedVentingSeconds =
    scarceVentLevel
      ? consumeScarceVentReserve(
          activeLevel === 4 ? levelFourState : levelFiveState,
          isVenting,
          deltaSeconds,
        )
      : isVenting
        ? deltaSeconds
        : 0;
  const effectiveVentingSeconds = updatePressure(pressureSystem, {
    azimuthChange: movement.azimuthChange,
    scaleChange: movement.scaleChange,
    isTracing:
      input.buttonsDown.has(0) ||
      input.buttonsPressed.has(0) ||
      input.actionsDown.has("confirm") ||
      input.actionsPressed.has("confirm"),
    isVenting: requestedVentingSeconds > 0,
    ventingSeconds: requestedVentingSeconds,
    deltaSeconds,
  });
  if (scarceVentLevel) {
    const ventState = activeLevel === 4 ? levelFourState : levelFiveState;
    ventState.ventReserveSeconds = Math.max(
      0,
      Math.min(
        SCARCE_VENT_RESERVE_SECONDS,
        ventState.ventReserveSeconds +
          requestedVentingSeconds -
          effectiveVentingSeconds,
      ),
    );
  }
  if (pressureSystem.value >= PRESSURE_REDLINE) {
    pressureSystem.isVenting = false;
    finishRun(GAME_STATES.GAME_OVER);
    return;
  }

  if (stormRouteState) {
    const completedBefore = stormRouteState.nodes.filter(
      (node) => node.completed,
    ).length;
    updateLevelTwo(
      stormRouteState,
      input,
      deltaSeconds,
      canvasWidth,
      canvasHeight,
    );
    const completedAfter = stormRouteState.nodes.filter(
      (node) => node.completed,
    ).length;
    if (completedAfter > completedBefore) {
      audioManager.playEffect("node");
    }
    if (stormRouteState.completed) {
      finishRun(GAME_STATES.LEVEL_COMPLETE);
    }
    return;
  }

  if (activeLevel === 3) {
    const pantographCompleted = updateLevelThree(
      levelThreeState,
      input,
      deltaSeconds,
      canvasWidth,
      canvasHeight,
    );
    if (pantographCompleted) {
      audioManager.playEffect("node");
    }
    if (levelThreeState.completed) {
      finishRun(GAME_STATES.LEVEL_COMPLETE);
    }
    return;
  }

  if (activeLevel === 5) {
    const pantographCompleted = updateLevelFive(
      levelFiveState,
      input,
      deltaSeconds,
      canvasWidth,
      canvasHeight,
    );
    if (pantographCompleted) {
      audioManager.playEffect("node");
    }
    if (levelFiveState.completed) {
      finishRun(GAME_STATES.LEVEL_COMPLETE);
    }
    return;
  }

  const geometry = getPantographGeometry(
    pantographRig,
    canvasWidth,
    canvasHeight,
  );
  const wallBounds = getWallBounds(canvasWidth, canvasHeight);
  updateBlueprintTrace(
    blueprintTrace,
    input,
    geometry.needle,
    geometry.pivot,
    geometry.armLength,
    pantographRig.scale,
  );
  const { accuracy } = evaluateTraceAccuracy(
    blueprintTrace,
    wallBounds,
    geometry.armLength,
  );
  updateLevelOneProgress(levelOneProgress, {
    azimuthChange: movement.azimuthChange,
    scaleChange: movement.scaleChange,
    accuracy,
  });
  if (levelOneProgress.completed) {
    finishRun(GAME_STATES.LEVEL_COMPLETE);
  }
}

function render() {
  const isMenu = gameState.screen === GAME_STATES.MENU;
  const isLevelTwo = !isMenu && activeLevel === 2 && levelTwoState;
  const isLevelThree = !isMenu && activeLevel === 3 && levelThreeState;
  const isLevelFour = !isMenu && activeLevel === 4 && levelFourState;
  const isLevelFive = !isMenu && activeLevel === 5 && levelFiveState;
  const hasCustomWalls =
    isLevelTwo || isLevelThree || isLevelFour || isLevelFive;
  renderSeaChart(context, canvasWidth, canvasHeight, elapsedSeconds, {
    drawWall: !hasCustomWalls,
    sectorLabel: isLevelTwo
      ? "DECLINATION STORMS - SECTOR 02"
      : isLevelThree
        ? "MULTI-RIG PASSAGE - SECTOR 03"
        : isLevelFour
          ? "SCARCE SUPPLY - SECTOR 04"
          : isLevelFive
            ? "FINAL STORM PASSAGE - SECTOR 05"
            : "CALM TIDE - SECTOR 01",
  });

  if (isMenu) {
    renderLevelSelect(
      context,
      canvasWidth,
      canvasHeight,
      completedLevels,
      bestScores,
      audioManager.isEnabled(),
      saveNotice,
      hoveredLevel,
      animationSeconds,
    );
    canvas.dataset.screen = gameState.screen;
    return;
  }

  renderPressureGauge(context, pressureSystem, canvasWidth, canvasHeight);
  if (isLevelTwo || isLevelFour) {
    renderLevelTwo(
      context,
      isLevelTwo ? levelTwoState : levelFourState,
      gameState.screen,
      canvasWidth,
      canvasHeight,
      elapsedSeconds,
    );
  } else if (isLevelThree) {
    renderLevelThree(
      context,
      levelThreeState,
      gameState.screen,
      canvasWidth,
      canvasHeight,
      elapsedSeconds,
    );
  } else if (isLevelFive) {
    renderLevelFive(
      context,
      levelFiveState,
      gameState.screen,
      canvasWidth,
      canvasHeight,
      elapsedSeconds,
    );
  } else {
    const wallBounds = getWallBounds(canvasWidth, canvasHeight);
    const geometry = getPantographGeometry(
      pantographRig,
      canvasWidth,
      canvasHeight,
    );
    renderWallTrace(
      context,
      blueprintTrace,
      wallBounds,
      geometry.armLength,
      canvasWidth,
      canvasHeight,
    );
    renderBlueprintTrace(
      context,
      blueprintTrace,
      geometry.pivot,
      geometry.armLength,
      canvasWidth,
      canvasHeight,
    );
    renderPantographRig(
      context,
      pantographRig,
      canvasWidth,
      canvasHeight,
      elapsedSeconds,
      wallBounds,
    );
    if (gameState.screen === GAME_STATES.PLAYING) {
      renderLevelOne(
        context,
        levelOneProgress,
        gameState.screen,
        canvasWidth,
        canvasHeight,
      );
    }
  }
  const completedNodes =
    activeLevel === 2
      ? levelTwoState.nodes.filter((node) => node.completed).length
      : activeLevel === 3
        ? levelThreeState.pantographs.filter((pantograph) => pantograph.completed)
            .length
        : activeLevel === 4
          ? levelFourState.nodes.filter((node) => node.completed).length
          : activeLevel === 5
            ? levelFiveState.pantographs.filter((pantograph) => pantograph.completed)
                .length
            : Number(levelOneProgress.completed);
  const coverage =
    activeLevel === 2
      ? levelTwoState.nodes[levelTwoState.activeNodeIndex].accuracy
      : activeLevel === 3
        ? levelThreeState.pantographs[
            levelThreeState.activePantographIndex
          ].accuracy
        : activeLevel === 4
          ? levelFourState.nodes[levelFourState.activeNodeIndex].accuracy
          : activeLevel === 5
            ? levelFiveState.pantographs[
                levelFiveState.activePantographIndex
              ].accuracy
            : levelOneProgress.accuracy;
  const nodeCount =
    activeLevel === 2
      ? levelTwoState.nodes.length
      : activeLevel === 3
        ? levelThreeState.pantographs.length
        : activeLevel === 4
          ? levelFourState.nodes.length
          : activeLevel === 5
            ? levelFiveState.pantographs.length
            : 1;
  renderGameHud(
    context,
    canvasWidth,
    getRunScore(),
    activeLevel,
    coverage,
    completedNodes,
    nodeCount,
  );
  renderOutcome(context, gameState.screen, canvasWidth, canvasHeight, {
    level: activeLevel,
    score: getFinalScore(),
    pressure: pressureSystem.value,
    coverage,
    completedNodes,
    nodeCount,
  }, animationSeconds - screenEnteredAt);
  if (gameState.screen === GAME_STATES.PAUSED) {
    renderPauseOverlay(
      context,
      canvasWidth,
      canvasHeight,
      animationSeconds - screenEnteredAt,
    );
  }
  canvas.dataset.screen = gameState.screen;
}

function resizeCanvas() {
  const { width, height } = canvas.getBoundingClientRect();

  if (width <= 0 || height <= 0) {
    return;
  }

  canvasWidth = width;
  canvasHeight = height;

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(width * pixelRatio);
  const pixelHeight = Math.round(height * pixelRatio);

  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  context.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
}

function gameLoop(timestamp) {
  const deltaSeconds =
    previousFrameTime === null
      ? 0
      : Math.min(
          Math.max((timestamp - previousFrameTime) / 1000, 0),
          MAX_DELTA_SECONDS,
        );
  previousFrameTime = timestamp;

  update(deltaSeconds);
  inputController.endFrame();
  render();
  window.requestAnimationFrame(gameLoop);
}

window.addEventListener("resize", resizeCanvas, { passive: true });
resizeCanvas();
window.requestAnimationFrame(gameLoop);
