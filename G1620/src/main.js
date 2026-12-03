import { createInitialGameState } from "./game-state.js";
import { createInputController } from "./input.js";
import {
  createBlueprintTrace,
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
  createPressureSystem,
  renderPressureGauge,
  updatePressure,
} from "./pressure.js";

const MAX_DELTA_SECONDS = 0.1;
const canvas = document.getElementById("game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("The game canvas element is missing.");
}

const context = canvas.getContext("2d", { alpha: false });

if (!context) {
  throw new Error("A 2D canvas rendering context is unavailable.");
}

const gameState = createInitialGameState();
export const inputController = createInputController(canvas);
export const pantographRig = createPantographRig();
export const blueprintTrace = createBlueprintTrace();
export const pressureSystem = createPressureSystem();
let canvasWidth = 0;
let canvasHeight = 0;
let elapsedSeconds = 0;
let previousFrameTime = null;

function update(deltaSeconds) {
  elapsedSeconds += deltaSeconds;
  const input = inputController.getSnapshot();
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
  const azimuthChange = Math.atan2(
    Math.sin(azimuthDifference),
    Math.cos(azimuthDifference),
  );
  updatePressure(pressureSystem, {
    azimuthChange,
    scaleChange: pantographRig.scale - previousScale,
    isTracing:
      input.buttonsDown.has(0) ||
      input.buttonsPressed.has(0) ||
      input.actionsDown.has("confirm") ||
      input.actionsPressed.has("confirm"),
    deltaSeconds,
  });
  const geometry = getPantographGeometry(
    pantographRig,
    canvasWidth,
    canvasHeight,
  );
  updateBlueprintTrace(
    blueprintTrace,
    input,
    geometry.needle,
    geometry.pivot,
    geometry.armLength,
    pantographRig.scale,
  );
}

function render() {
  renderSeaChart(context, canvasWidth, canvasHeight, elapsedSeconds);
  renderPressureGauge(context, pressureSystem, canvasWidth, canvasHeight);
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
