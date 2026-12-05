import { GAME_STATES } from "./game-state.js";

const INK = "#514733";
const BORDER = "#836b45";
const ACCENT = "#8f4338";
const PAPER = "rgba(244, 233, 204, 0.97)";

function getMenuLayout(width, height) {
  const fontSize = Math.max(
    8,
    Math.min(16, width * 0.026, height * 0.035),
  );
  const compact = width < 600 && height >= 460;
  const shortViewport = height < 460;
  const columnCount = compact
    ? 1
    : width < 850 || shortViewport
      ? 2
      : 3;
  const panelWidth = Math.min(width - 24, 760);
  const buttonHeight = Math.max(
    compact ? 40 : shortViewport ? 34 : 48,
    Math.min(86, height * (compact ? 0.1 : 0.13)),
  );
  const buttonGap = compact ? 12 : shortViewport ? 8 : 18;
  const headerHeight = fontSize * 4.4;
  const rowCount = compact ? 5 : Math.ceil(5 / columnCount);
  const buttonGroupHeight =
    buttonHeight * rowCount + buttonGap * (rowCount - 1);
  const footerHeight = fontSize * 4.4 + 16;
  const panelHeight = headerHeight + buttonGroupHeight + footerHeight + 24;
  const panelX = (width - panelWidth) / 2;
  const panelY = Math.max(8, (height - panelHeight) / 2);
  const buttonWidth = compact
    ? panelWidth - 32
    : (panelWidth - 48 - buttonGap * (columnCount - 1)) / columnCount;
  const buttonY = panelY + headerHeight;
  const firstButtonX = compact
    ? panelX + (panelWidth - buttonWidth) / 2
    : panelX + 24;

  return {
    fontSize,
    panel: { x: panelX, y: panelY, width: panelWidth, height: panelHeight },
    buttons: Array.from({ length: 5 }, (_, index) => ({
      level: index + 1,
      x: compact
        ? firstButtonX
        : firstButtonX + (index % columnCount) * (buttonWidth + buttonGap),
      y: compact
        ? buttonY + index * (buttonHeight + buttonGap)
        : buttonY + Math.floor(index / columnCount) * (buttonHeight + buttonGap),
      width: buttonWidth,
      height: buttonHeight,
    })),
    footerY: buttonY + buttonGroupHeight + fontSize * 1.3,
  };
}

export function getLevelSelectButtons(width, height) {
  if (width <= 0 || height <= 0) {
    return [];
  }

  return getMenuLayout(width, height).buttons;
}

function getLevelSelectButtonAtPosition(x, y, width, height) {
  return getLevelSelectButtons(width, height).find(
    ({ x: buttonX, y: buttonY, width: buttonWidth, height: buttonHeight }) =>
      x >= buttonX &&
      x <= buttonX + buttonWidth &&
      y >= buttonY &&
      y <= buttonY + buttonHeight,
  );
}

export function getHoveredLevel(pointer, width, height) {
  if (!pointer || !pointer.inside) {
    return null;
  }

  const button = getLevelSelectButtonAtPosition(
    pointer.x,
    pointer.y,
    width,
    height,
  );
  return button ? button.level : null;
}

export function selectLevelFromInput(input, width, height) {
  if (input.actionsPressed.has("startLevelTwo")) {
    return 2;
  }

  if (input.actionsPressed.has("startLevelThree")) {
    return 3;
  }

  if (input.actionsPressed.has("startLevelFour")) {
    return 4;
  }

  if (input.actionsPressed.has("startLevelFive")) {
    return 5;
  }

  if (input.actionsPressed.has("confirm")) {
    return 1;
  }

  if (!input.buttonsPressed.has(0)) {
    return null;
  }

  const button = getLevelSelectButtonAtPosition(
    input.pointer.x,
    input.pointer.y,
    width,
    height,
  );

  return button ? button.level : null;
}

function getDialogButtons(width, height, specifications) {
  if (width <= 0 || height <= 0) {
    return [];
  }

  const panelWidth = Math.min(width - 28, 460);
  const panelHeight = Math.min(height - 28, 250);
  const panelX = (width - panelWidth) / 2;
  const panelY = (height - panelHeight) / 2;
  const buttonHeight = Math.max(32, Math.min(44, panelHeight * 0.18));
  const buttonGap = 12;
  const buttonWidth = (panelWidth - 48 - buttonGap) / 2;
  const buttonY = panelY + panelHeight - buttonHeight - 14;

  return specifications.map((specification, index) => ({
    ...specification,
    x: panelX + 24 + index * (buttonWidth + buttonGap),
    y: buttonY,
    width: buttonWidth,
    height: buttonHeight,
  }));
}

export function getOutcomeButtons(width, height, mode = "replay") {
  const specifications =
    mode === "continue"
      ? [
          { action: "continue", label: "COMPLETE ATLAS (ENTER)" },
          { action: "menu", label: "LEVEL SELECT (M)" },
        ]
      : mode === "playAgain"
        ? [
            { action: "restart", label: "PLAY AGAIN (R)" },
            { action: "menu", label: "LEVEL SELECT (M)" },
          ]
        : [
            { action: "restart", label: "REPLAY (R)" },
            { action: "menu", label: "LEVEL SELECT (M)" },
          ];

  return getDialogButtons(width, height, specifications);
}

export function getPauseButtons(width, height) {
  return getDialogButtons(width, height, [
    { action: "resume", label: "RESUME (P)" },
    { action: "menu", label: "LEVEL SELECT (M)" },
  ]);
}

export function selectOutcomeAction(input, width, height, mode = "replay") {
  if (input.actionsPressed.has("restart")) {
    return "restart";
  }

  if (input.actionsPressed.has("confirm")) {
    return mode === "continue" ? "continue" : "restart";
  }

  if (input.actionsPressed.has("returnToMenu")) {
    return "menu";
  }

  if (!input.buttonsPressed.has(0)) {
    return null;
  }

  const button = getOutcomeButtons(width, height, mode).find(
    ({ x, y, width: buttonWidth, height: buttonHeight }) =>
      input.pointer.x >= x &&
      input.pointer.x <= x + buttonWidth &&
      input.pointer.y >= y &&
      input.pointer.y <= y + buttonHeight,
  );

  return button ? button.action : null;
}

export function selectPauseAction(input, width, height) {
  if (
    input.actionsPressed.has("pause") ||
    input.actionsPressed.has("confirm")
  ) {
    return "resume";
  }

  if (input.actionsPressed.has("restart")) {
    return "restart";
  }

  if (input.actionsPressed.has("returnToMenu")) {
    return "menu";
  }

  if (!input.buttonsPressed.has(0)) {
    return null;
  }

  const button = getPauseButtons(width, height).find(
    ({ x, y, width: buttonWidth, height: buttonHeight }) =>
      input.pointer.x >= x &&
      input.pointer.x <= x + buttonWidth &&
      input.pointer.y >= y &&
      input.pointer.y <= y + buttonHeight,
  );

  return button ? button.action : null;
}

function drawPanel(context, bounds, accent = BORDER) {
  context.fillStyle = PAPER;
  context.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
  context.strokeStyle = accent;
  context.lineWidth = 2;
  context.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
  context.strokeStyle = "rgba(131, 107, 69, 0.6)";
  context.lineWidth = 0.8;
  context.strokeRect(
    bounds.x + 5,
    bounds.y + 5,
    bounds.width - 10,
    bounds.height - 10,
  );
}

function drawLevelCard(
  context,
  button,
  description,
  completion,
  fontSize,
  isHovered,
  animationSeconds,
) {
  context.save();
  context.shadowColor = isHovered
    ? "rgba(143, 67, 56, 0.55)"
    : "transparent";
  context.shadowBlur = isHovered
    ? 4 + (Math.sin(animationSeconds * 5) + 1) * 2
    : 0;
  context.fillStyle = "#ecdfbd";
  context.fillRect(button.x, button.y, button.width, button.height);
  context.strokeStyle = isHovered
    ? ACCENT
    : completion
      ? "#557b62"
      : BORDER;
  context.lineWidth = isHovered ? 2.2 : 1.6;
  context.strokeRect(button.x, button.y, button.width, button.height);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = ACCENT;
  context.font = `bold ${fontSize * 0.9}px Georgia, serif`;
  const titles = [
    "LEVEL 1 - GUIDED PASSAGE",
    "LEVEL 2 - STORM ROUTE",
    "LEVEL 3 - MULTI-RIG PASSAGE",
    "LEVEL 4 - SCARCE ROUTE",
    "LEVEL 5 - FINAL CHART",
  ];
  context.fillText(
    titles[button.level - 1],
    button.x + button.width / 2,
    button.y + button.height * 0.28,
    button.width - 16,
  );
  context.fillStyle = INK;
  context.font = `${fontSize * 0.76}px Georgia, serif`;
  context.fillText(
    description,
    button.x + button.width / 2,
    button.y + button.height * 0.56,
    button.width - 16,
  );
  context.fillStyle = completion ? "#557b62" : BORDER;
  context.font = `bold ${fontSize * 0.68}px Georgia, serif`;
  context.fillText(
    completion || "SELECT CHART",
    button.x + button.width / 2,
    button.y + button.height * 0.82,
    button.width - 16,
  );
  context.restore();
}

export function renderLevelSelect(
  context,
  width,
  height,
  completedLevels,
  bestScores,
  soundEnabled,
  saveNotice,
  hoveredLevel = null,
  animationSeconds = 0,
) {
  if (width <= 0 || height <= 0) {
    return;
  }

  const layout = getMenuLayout(width, height);
  const { panel, fontSize } = layout;
  drawPanel(context, panel, ACCENT);

  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = INK;
  context.font = `bold ${fontSize * 1.25}px Georgia, serif`;
  context.fillText(
    "G1620: COMPASS PANTOGRAPH",
    width / 2,
    panel.y + fontSize * 1.25,
    panel.width - 32,
  );
  context.font = `${fontSize * 0.82}px Georgia, serif`;
  context.fillText(
    "Trace 40% of each giant wall. Manage pressure; vent with V.",
    width / 2,
    panel.y + fontSize * 2.65,
    panel.width - 32,
  );

  const completionLabel = (level) =>
    completedLevels.has(level)
      ? `CHARTED | BEST ${String(bestScores[level]).padStart(6, "0")}`
      : bestScores[level] > 0
        ? `BEST SCORE ${String(bestScores[level]).padStart(6, "0")}`
        : "";
  drawLevelCard(
    context,
    layout.buttons[0],
    "Calm chart | No storms",
    completionLabel(1),
    fontSize,
    hoveredLevel === 1,
    animationSeconds,
  );
  drawLevelCard(
    context,
    layout.buttons[1],
    "Three linked nodes | Shifting storms",
    completionLabel(2),
    fontSize,
    hoveredLevel === 2,
    animationSeconds,
  );
  drawLevelCard(
    context,
    layout.buttons[2],
    "Three pantographs | Switch between rigs",
    completionLabel(3),
    fontSize,
    hoveredLevel === 3,
    animationSeconds,
  );
  drawLevelCard(
    context,
    layout.buttons[3],
    "Faster storms | Scarce venting",
    completionLabel(4),
    fontSize,
    hoveredLevel === 4,
    animationSeconds,
  );
  drawLevelCard(
    context,
    layout.buttons[4],
    "Three rigs | Storms | Scarce venting",
    completionLabel(5),
    fontSize,
    hoveredLevel === 5,
    animationSeconds,
  );

  context.fillStyle = INK;
  context.font = `bold ${fontSize * 0.76}px Georgia, serif`;
  context.fillText(
    `ENTER/SPACE: 1   L: 2   3: 3   4: 4   5: 5   B: SOUND ${soundEnabled ? "ON" : "OFF"}`,
    width / 2,
    layout.footerY,
    panel.width - 24,
  );
  context.font = `${fontSize * 0.7}px Georgia, serif`;
  context.fillText(
    "Click a chart card | A/D turn | W/S scale | Space trace | P pause.",
    width / 2,
    layout.footerY + fontSize * 1.2,
    panel.width - 24,
  );
  context.fillText(
    "Score = coverage x 10 + 250 per clear + 2 per spare pressure point.",
    width / 2,
    layout.footerY + fontSize * 2.35,
    panel.width - 24,
  );
  context.fillStyle = saveNotice ? ACCENT : INK;
  context.fillText(
    saveNotice || "Progress is saved automatically.",
    width / 2,
    layout.footerY + fontSize * 3.45,
    panel.width - 24,
  );
}

export function renderGameHud(
  context,
  width,
  score,
  level,
  coverage,
  completedNodes,
  nodeCount,
) {
  if (width <= 0) {
    return;
  }

  const panelWidth = Math.min(width - 24, width * 0.38);
  const panelHeight = 38;
  const x = 12;
  const y = 12;
  drawPanel(
    context,
    { x, y, width: panelWidth, height: panelHeight },
    BORDER,
  );

  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillStyle = ACCENT;
  context.font = `bold ${Math.max(8, Math.min(10, width * 0.025))}px Georgia, serif`;
  context.fillText(
    `SCORE ${String(score).padStart(6, "0")}`,
    x + 8,
    y + 12,
    panelWidth - 16,
  );
  context.fillStyle = INK;
  context.font = `${Math.max(7, Math.min(9, width * 0.022))}px Georgia, serif`;
  context.fillText(
    level === 1
      ? `WALL ${coverage}% / 40%`
      : level === 3 || level === 5
        ? `RIGS ${completedNodes}/${nodeCount} | ${coverage}%`
        : `NODES ${completedNodes}/${nodeCount} | ${coverage}%`,
    x + 8,
    y + 27,
    panelWidth - 16,
  );
}

export function renderOutcome(
  context,
  screen,
  width,
  height,
  { level, score, pressure, coverage, completedNodes, nodeCount },
  screenElapsedSeconds,
) {
  if (
    width <= 0 ||
    height <= 0 ||
    ![
      GAME_STATES.LEVEL_COMPLETE,
      GAME_STATES.GAME_COMPLETE,
      GAME_STATES.GAME_OVER,
    ].includes(screen)
  ) {
    return;
  }

  const opacity = Math.max(0, Math.min(1, screenElapsedSeconds / 0.24));
  context.save();
  context.globalAlpha = opacity;
  context.fillStyle = "rgba(35, 29, 21, 0.56)";
  context.fillRect(0, 0, width, height);

  const panelWidth = Math.min(width - 28, 460);
  const panelHeight = Math.min(height - 28, 250);
  const panel = {
    x: (width - panelWidth) / 2,
    y: (height - panelHeight) / 2,
    width: panelWidth,
    height: panelHeight,
  };
  const isGameComplete = screen === GAME_STATES.GAME_COMPLETE;
  const isComplete =
    screen === GAME_STATES.LEVEL_COMPLETE || isGameComplete;
  const finalLevelWin =
    screen === GAME_STATES.LEVEL_COMPLETE && level === 5;
  const buttonMode = isGameComplete
    ? "playAgain"
    : finalLevelWin
      ? "continue"
      : "replay";
  const accent = isComplete ? "#557b62" : ACCENT;
  const fontSize = Math.max(9, Math.min(17, width * 0.04));
  drawPanel(context, panel, accent);

  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = accent;
  context.font = `bold ${fontSize * 1.15}px Georgia, serif`;
  context.fillText(
    isGameComplete
      ? "ATLAS COMPLETE"
      : finalLevelWin
        ? "FINAL LEVEL CHARTED"
        : isComplete
          ? "PASSAGE CHARTED"
          : "PRESSURE REDLINE",
    width / 2,
    panel.y + panel.height * 0.22,
    panel.width - 24,
  );
  context.fillStyle = INK;
  context.font = `${fontSize * 0.8}px Georgia, serif`;
  context.fillText(
    isGameComplete
      ? "The final chart is mapped - your G1620 expedition is complete."
      : isComplete
        ? level === 1
          ? "The calm passage is safely mapped."
          : level === 2
            ? "All three storm-route nodes are charted."
            : level === 3
              ? "All three pantographs have charted the route."
              : level === 4
                ? "The scarce-supply storm route is charted."
                : "All three final storm pantographs are charted."
        : `Pressure reached ${Math.round(pressure)}% - above the redline.`,
    width / 2,
    panel.y + panel.height * 0.4,
    panel.width - 24,
  );
  context.fillStyle = ACCENT;
  context.font = `bold ${fontSize}px Georgia, serif`;
  context.fillText(
    `FINAL SCORE  ${String(score).padStart(6, "0")}`,
    width / 2,
    panel.y + panel.height * 0.58,
    panel.width - 24,
  );
  context.fillStyle = INK;
  context.font = `${fontSize * 0.7}px Georgia, serif`;
  context.fillText(
    level === 1
      ? `Wall coverage: ${coverage}%`
      : level === 3 || level === 5
        ? `Pantographs complete: ${completedNodes}/${nodeCount} | Active coverage: ${coverage}%`
        : `Nodes complete: ${completedNodes}/${nodeCount} | Active coverage: ${coverage}%`,
    width / 2,
    panel.y + panel.height * 0.72,
    panel.width - 24,
  );

  for (const button of getOutcomeButtons(width, height, buttonMode)) {
    context.fillStyle = "#ecdfbd";
    context.fillRect(button.x, button.y, button.width, button.height);
    context.strokeStyle = BORDER;
    context.lineWidth = 1.4;
    context.strokeRect(button.x, button.y, button.width, button.height);
    context.fillStyle = INK;
    context.font = `bold ${Math.max(8, fontSize * 0.68)}px Georgia, serif`;
    context.fillText(
      button.label,
      button.x + button.width / 2,
      button.y + button.height / 2,
      button.width - 8,
    );
  }
  context.restore();
}

export function renderPauseOverlay(
  context,
  width,
  height,
  screenElapsedSeconds,
) {
  if (width <= 0 || height <= 0) {
    return;
  }

  const opacity = Math.max(0, Math.min(1, screenElapsedSeconds / 0.18));
  const panelWidth = Math.min(width - 28, 460);
  const panelHeight = Math.min(height - 28, 250);
  const panel = {
    x: (width - panelWidth) / 2,
    y: (height - panelHeight) / 2,
    width: panelWidth,
    height: panelHeight,
  };
  const fontSize = Math.max(9, Math.min(17, width * 0.04));

  context.save();
  context.globalAlpha = opacity;
  context.fillStyle = "rgba(35, 29, 21, 0.56)";
  context.fillRect(0, 0, width, height);
  drawPanel(context, panel, BORDER);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = ACCENT;
  context.font = `bold ${fontSize * 1.15}px Georgia, serif`;
  context.fillText(
    "PASSAGE PAUSED",
    width / 2,
    panel.y + panel.height * 0.25,
    panel.width - 24,
  );
  context.fillStyle = INK;
  context.font = `${fontSize * 0.78}px Georgia, serif`;
  context.fillText(
    "P / ESC / SPACE: RESUME | R: RESTART",
    width / 2,
    panel.y + panel.height * 0.48,
    panel.width - 24,
  );
  context.fillText(
    "M: LEVEL SELECT | B: SOUND",
    width / 2,
    panel.y + panel.height * 0.64,
    panel.width - 24,
  );

  for (const button of getPauseButtons(width, height)) {
    context.fillStyle = "#ecdfbd";
    context.fillRect(button.x, button.y, button.width, button.height);
    context.strokeStyle = BORDER;
    context.lineWidth = 1.4;
    context.strokeRect(button.x, button.y, button.width, button.height);
    context.fillStyle = INK;
    context.font = `bold ${Math.max(8, fontSize * 0.68)}px Georgia, serif`;
    context.fillText(
      button.label,
      button.x + button.width / 2,
      button.y + button.height / 2,
      button.width - 8,
    );
  }
  context.restore();
}
