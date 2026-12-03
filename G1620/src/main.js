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
  createLevelTwoState,
  renderLevelTwo,
  updateLevelTwo,
  updateLevelTwoRig,
} from "./level-two.js";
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
  selectLevelFromInput,
  selectOutcomeAction,
} from "./game-ui.js";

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
export const inputController = createInputController(canvas);
export const pantographRig = createPantographRig();
export const blueprintTrace = createBlueprintTrace();
export const pressureSystem = createPressureSystem();
export let levelOneProgress = createLevelOneProgress();
export let levelTwoState = null;
export let activeLevel = 1;
let canvasWidth = 0;
let canvasHeight = 0;
let elapsedSeconds = 0;
let previousFrameTime = null;
const bestScores = { 1: 0, 2: 0 };
const completedLevels = new Set();

function resetLevel(level) {
  activeLevel = level;
  pressureSystem.value = 0;
  pressureSystem.isVenting = false;
  pantographRig.azimuth = 0;
  pantographRig.scale = 1;
  clearBlueprintTrace(blueprintTrace);
  levelOneProgress = createLevelOneProgress();
  levelTwoState = level === 2 ? createLevelTwoState() : null;
}

function getRunScore() {
  const nodes = activeLevel === 2 ? levelTwoState.nodes : null;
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
  gameState = transitionGameState(gameState, screen);
  bestScores[activeLevel] = Math.max(bestScores[activeLevel], getFinalScore());
  if (screen === GAME_STATES.LEVEL_COMPLETE) {
    completedLevels.add(activeLevel);
  }
}

function restartGame() {
  resetLevel(activeLevel);
  gameState = transitionGameState(gameState, GAME_STATES.PLAYING);
}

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

  elapsedSeconds += deltaSeconds;
  const input = inputController.getSnapshot();

  if (
    gameState.screen === GAME_STATES.GAME_OVER ||
    gameState.screen === GAME_STATES.LEVEL_COMPLETE
  ) {
    const outcomeAction = selectOutcomeAction(
      input,
      canvasWidth,
      canvasHeight,
    );
    if (outcomeAction === "restart") {
      restartGame();
    } else if (outcomeAction === "menu") {
      gameState = transitionGameState(gameState, GAME_STATES.MENU);
    }
    return;
  }

  if (gameState.screen === GAME_STATES.MENU) {
    const selectedLevel = selectLevelFromInput(
      input,
      canvasWidth,
      canvasHeight,
    );
    if (selectedLevel === null) {
      return;
    }
    resetLevel(selectedLevel);
    gameState = transitionGameState(gameState, GAME_STATES.PLAYING);
  }

  if (gameState.screen !== GAME_STATES.PLAYING) {
    return;
  }

  const movement =
    activeLevel === 2
      ? updateLevelTwoRig(
          levelTwoState,
          input,
          deltaSeconds,
          canvasWidth,
          canvasHeight,
        )
      : updateLevelOneRig(input, deltaSeconds);
  updatePressure(pressureSystem, {
    azimuthChange: movement.azimuthChange,
    scaleChange: movement.scaleChange,
    isTracing:
      input.buttonsDown.has(0) ||
      input.buttonsPressed.has(0) ||
      input.actionsDown.has("confirm") ||
      input.actionsPressed.has("confirm"),
    isVenting: input.actionsDown.has("vent"),
    deltaSeconds,
  });
  if (pressureSystem.value >= PRESSURE_REDLINE) {
    pressureSystem.isVenting = false;
    finishRun(GAME_STATES.GAME_OVER);
    return;
  }

  if (activeLevel === 2) {
    updateLevelTwo(
      levelTwoState,
      input,
      deltaSeconds,
      canvasWidth,
      canvasHeight,
    );
    if (levelTwoState.completed) {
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
  renderSeaChart(context, canvasWidth, canvasHeight, elapsedSeconds, {
    drawWall: !isLevelTwo,
    sectorLabel: isLevelTwo
      ? "DECLINATION STORMS - SECTOR 02"
      : "CALM TIDE - SECTOR 01",
  });

  if (isMenu) {
    renderLevelSelect(
      context,
      canvasWidth,
      canvasHeight,
      completedLevels,
      bestScores,
    );
    canvas.dataset.screen = gameState.screen;
    return;
  }

  renderPressureGauge(context, pressureSystem, canvasWidth, canvasHeight);
  if (isLevelTwo) {
    renderLevelTwo(
      context,
      levelTwoState,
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
      : Number(levelOneProgress.completed);
  const coverage =
    activeLevel === 2
      ? levelTwoState.nodes[levelTwoState.activeNodeIndex].accuracy
      : levelOneProgress.accuracy;
  renderGameHud(
    context,
    canvasWidth,
    getRunScore(),
    activeLevel,
    coverage,
    completedNodes,
    activeLevel === 2 ? levelTwoState.nodes.length : 1,
  );
  renderOutcome(context, gameState.screen, canvasWidth, canvasHeight, {
    level: activeLevel,
    score: getFinalScore(),
    pressure: pressureSystem.value,
    coverage,
    completedNodes,
    nodeCount: activeLevel === 2 ? levelTwoState.nodes.length : 1,
  });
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
