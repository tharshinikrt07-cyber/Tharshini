import { GAME_STATES } from "./game-state.js";

export const LEVEL_ONE_ACCURACY_GOAL = 40;

const ROTATION_PRACTICE_TARGET = 0.3;
const SCALE_PRACTICE_TARGET = 0.1;
const PRACTICE_TARGET_TOLERANCE = Number.EPSILON * 8;

const TUTORIAL_STEPS = Object.freeze([
  Object.freeze({
    title: "STEP 1 OF 3 - TURN THE NEEDLE",
    instruction: "Use A/D or left/right arrows to rotate the azimuth needle.",
  }),
  Object.freeze({
    title: "STEP 2 OF 3 - ADJUST THE SCALE",
    instruction: "Use W/S or up/down arrows to resize the wall output.",
  }),
  Object.freeze({
    title: "STEP 3 OF 3 - TRACE THE BLUEPRINT",
    instruction: "Hold Space and turn, or left-drag around the guide.",
  }),
]);

export function createLevelOneProgress() {
  return {
    tutorialStep: 0,
    rotationPractice: 0,
    scalePractice: 0,
    accuracy: 0,
    completed: false,
  };
}

export function updateLevelOneProgress(
  progress,
  { azimuthChange, scaleChange, accuracy },
) {
  if (
    !progress ||
    !Number.isFinite(azimuthChange) ||
    !Number.isFinite(scaleChange) ||
    !Number.isFinite(accuracy)
  ) {
    throw new TypeError("Level progress requires valid movement and accuracy values.");
  }

  progress.accuracy = Math.max(0, Math.min(100, accuracy));

  if (progress.completed) {
    return;
  }

  if (progress.tutorialStep === 0) {
    progress.rotationPractice += Math.abs(azimuthChange);
    if (
      progress.rotationPractice + PRACTICE_TARGET_TOLERANCE >=
      ROTATION_PRACTICE_TARGET
    ) {
      progress.tutorialStep = 1;
    }
  } else if (progress.tutorialStep === 1) {
    progress.scalePractice += Math.abs(scaleChange);
    if (
      progress.scalePractice + PRACTICE_TARGET_TOLERANCE >=
      SCALE_PRACTICE_TARGET
    ) {
      progress.tutorialStep = 2;
    }
  }

  if (
    progress.tutorialStep === TUTORIAL_STEPS.length - 1 &&
    progress.accuracy >= LEVEL_ONE_ACCURACY_GOAL
  ) {
    progress.completed = true;
  }
}

function drawPanel(context, x, y, width, height, accentColor = "#836b45") {
  context.save();
  context.fillStyle = "rgba(244, 233, 204, 0.96)";
  context.fillRect(x, y, width, height);
  context.strokeStyle = accentColor;
  context.lineWidth = 2;
  context.strokeRect(x, y, width, height);
  context.strokeStyle = "rgba(131, 107, 69, 0.58)";
  context.lineWidth = 0.8;
  context.strokeRect(x + 4, y + 4, width - 8, height - 8);
}

function drawMenu(context, width, height, fontSize) {
  const panelWidth = Math.min(width - 24, 440);
  const lineHeight = fontSize * 1.65;
  const lines = [
    "Calm chart - no storms.",
    `Trace ${LEVEL_ONE_ACCURACY_GOAL}% of the wall sectors to finish.`,
    "A/D turn | W/S scale | Space or left-drag trace",
    "Hold V to vent before pressure reaches the redline.",
    "Press L for Level 2: linked nodes and shifting storms.",
  ];
  const panelHeight =
    fontSize * 2.4 + lineHeight * lines.length + 30;
  const panelX = (width - panelWidth) / 2;
  const panelY = (height - panelHeight) / 2;

  drawPanel(context, panelX, panelY, panelWidth, panelHeight, "#8f4338");
  context.fillStyle = "#514733";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `bold ${fontSize * 1.25}px Georgia, serif`;
  context.fillText(
    "LEVEL 1 - GUIDED PASSAGE",
    width / 2,
    panelY + fontSize * 1.55,
  );
  context.font = `${fontSize}px Georgia, serif`;

  lines.forEach((line, index) => {
    context.fillText(
      line,
      width / 2,
      panelY + fontSize * 3.15 + lineHeight * index,
    );
  });

  context.fillStyle = "#8f4338";
  context.font = `bold ${fontSize}px Georgia, serif`;
  context.fillText(
    "ENTER / SPACE / CLICK: LEVEL 1",
    width / 2,
    panelY + panelHeight - fontSize * 1.1,
  );
  context.restore();
}

function drawTutorial(context, progress, width, height, fontSize) {
  const panelWidth = Math.min(width - 24, 460);
  const lineHeight = fontSize * 1.5;
  const panelHeight = fontSize * 5 + 28;
  const panelX = 12;
  const panelY = Math.max(58, height * 0.19);
  const step = TUTORIAL_STEPS[progress.tutorialStep];

  drawPanel(context, panelX, panelY, panelWidth, panelHeight);
  context.fillStyle = "#8f4338";
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.font = `bold ${fontSize}px Georgia, serif`;
  context.fillText(step.title, panelX + 12, panelY + fontSize * 1.2);
  context.fillStyle = "#514733";
  context.font = `${fontSize}px Georgia, serif`;
  context.fillText(step.instruction, panelX + 12, panelY + fontSize * 2.6);
  const coverageLabel =
    `Hold V to vent | Wall coverage: ${progress.accuracy}% / ` +
    `${LEVEL_ONE_ACCURACY_GOAL}%`;
  context.fillText(
    coverageLabel,
    panelX + 12,
    panelY + fontSize * 3.8,
  );

  const meterX = panelX + 12;
  const meterY = panelY + panelHeight - 15;
  const meterWidth = panelWidth - 24;
  context.fillStyle = "rgba(81, 71, 51, 0.2)";
  context.fillRect(meterX, meterY, meterWidth, 5);
  context.fillStyle = progress.accuracy >= LEVEL_ONE_ACCURACY_GOAL
    ? "#557b62"
    : "#8f4338";
  context.fillRect(
    meterX,
    meterY,
    meterWidth * (progress.accuracy / 100),
    5,
  );
  context.restore();
}

function drawCompletion(context, progress, width, height, fontSize) {
  const panelWidth = Math.min(width - 24, 390);
  const panelHeight = fontSize * 7 + 34;
  const panelX = (width - panelWidth) / 2;
  const panelY = (height - panelHeight) / 2;

  drawPanel(context, panelX, panelY, panelWidth, panelHeight, "#557b62");
  context.fillStyle = "#557b62";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `bold ${fontSize * 1.5}px Georgia, serif`;
  context.fillText("PASSAGE CHARTED", width / 2, panelY + fontSize * 1.7);
  context.fillStyle = "#514733";
  context.font = `${fontSize}px Georgia, serif`;
  context.fillText(
    `Wall coverage: ${progress.accuracy}%`,
    width / 2,
    panelY + fontSize * 3.5,
  );
  context.fillText(
    "The calm passage is safely mapped.",
    width / 2,
    panelY + fontSize * 4.8,
  );
  context.fillStyle = "#8f4338";
  context.font = `bold ${fontSize}px Georgia, serif`;
  context.fillText(
    "PRESS R TO REPLAY LEVEL 1",
    width / 2,
    panelY + panelHeight - fontSize * 1.2,
  );
  context.restore();
}

export function renderLevelOne(
  context,
  progress,
  screen,
  width,
  height,
) {
  if (width <= 0 || height <= 0) {
    return;
  }

  const fontSize = Math.max(8, Math.min(13, width * 0.022));

  if (screen === GAME_STATES.MENU) {
    drawMenu(context, width, height, fontSize);
  } else if (screen === GAME_STATES.PLAYING) {
    drawTutorial(context, progress, width, height, fontSize);
  } else if (screen === GAME_STATES.LEVEL_COMPLETE) {
    drawCompletion(context, progress, width, height, fontSize);
  }
}
