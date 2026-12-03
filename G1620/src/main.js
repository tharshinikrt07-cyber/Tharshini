import { createInitialGameState } from "./game-state.js";
import { createInputController } from "./input.js";
import {
  createPantographRig,
  renderPantographRig,
  updatePantographRig,
} from "./pantograph.js";
import { getWallBounds, renderSeaChart } from "./sea-chart.js";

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
let canvasWidth = 0;
let canvasHeight = 0;
let elapsedSeconds = 0;
let previousFrameTime = null;

function update(deltaSeconds) {
  elapsedSeconds += deltaSeconds;
  updatePantographRig(
    pantographRig,
    inputController.getSnapshot(),
    deltaSeconds,
    canvasWidth,
    canvasHeight,
  );
}

function render() {
  renderSeaChart(context, canvasWidth, canvasHeight, elapsedSeconds);
  const wallBounds = getWallBounds(canvasWidth, canvasHeight);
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
