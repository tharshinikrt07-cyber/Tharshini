import { createInitialGameState } from "./game-state.js";

const canvas = document.getElementById("game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("The game canvas element is missing.");
}

const context = canvas.getContext("2d", { alpha: false });

if (!context) {
  throw new Error("A 2D canvas rendering context is unavailable.");
}

const gameState = createInitialGameState();

function render(width, height) {
  context.fillStyle = "#f3e7c7";
  context.fillRect(0, 0, width, height);
  canvas.dataset.screen = gameState.screen;
}

function resizeCanvas() {
  const { width, height } = canvas.getBoundingClientRect();

  if (width <= 0 || height <= 0) {
    return;
  }

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(width * pixelRatio);
  const pixelHeight = Math.round(height * pixelRatio);

  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  context.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
  render(width, height);
}

window.addEventListener("resize", resizeCanvas, { passive: true });
resizeCanvas();
