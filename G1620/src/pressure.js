const FULL_TURN = Math.PI * 2;
const PRESSURE_CAPACITY = 100;
export const PRESSURE_SAFE_LIMIT = 70;
export const PRESSURE_REDLINE = 90;

const ROTATION_COST_PER_RADIAN = 2.4;
const SCALE_COST_PER_UNIT = 20;
const TRACING_COST_PER_SECOND = 2.5;
const VENTING_RATE_PER_SECOND = 30;

export function createPressureSystem() {
  return { value: 0, isVenting: false };
}

export function updatePressure(
  pressureSystem,
  { azimuthChange, scaleChange, isTracing, isVenting, deltaSeconds },
) {
  if (
    !pressureSystem ||
    !Number.isFinite(pressureSystem.value) ||
    !Number.isFinite(azimuthChange) ||
    !Number.isFinite(scaleChange) ||
    !Number.isFinite(deltaSeconds) ||
    deltaSeconds < 0 ||
    typeof isTracing !== "boolean" ||
    typeof isVenting !== "boolean"
  ) {
    throw new TypeError("Pressure updates require valid state and action values.");
  }

  const actionPressure =
    Math.abs(azimuthChange) * ROTATION_COST_PER_RADIAN +
    Math.abs(scaleChange) * SCALE_COST_PER_UNIT +
    (isTracing ? TRACING_COST_PER_SECOND * deltaSeconds : 0);

  const ventedPressure = isVenting
    ? VENTING_RATE_PER_SECOND * deltaSeconds
    : 0;
  pressureSystem.value = Math.min(
    PRESSURE_CAPACITY,
    Math.max(0, pressureSystem.value + actionPressure - ventedPressure),
  );
  pressureSystem.isVenting = isVenting;
}

function drawPressureZone(context, centerX, centerY, radius, start, end, color) {
  context.beginPath();
  context.arc(
    centerX,
    centerY,
    radius,
    Math.PI + start * Math.PI,
    Math.PI + end * Math.PI,
  );
  context.strokeStyle = color;
  context.stroke();
}

export function renderPressureGauge(context, pressureSystem, width, height) {
  if (width <= 0 || height <= 0) {
    return;
  }

  const compact = width < 800;
  const value = Math.max(0, Math.min(PRESSURE_CAPACITY, pressureSystem.value));
  const fraction = value / PRESSURE_CAPACITY;
  const radius = compact
    ? Math.max(12, Math.min(16, Math.min(width, height) * 0.04))
    : Math.max(16, Math.min(24, Math.min(width, height) * 0.05));
  const labelSize = compact
    ? Math.max(7, Math.min(8, width * 0.022))
    : Math.max(8, Math.min(10, width * 0.022));
  const centerX = width * (compact ? 0.8 : 0.5);
  const minimumCenterY = radius + labelSize * 1.5 + 2;
  const preferredCompactCenterY = Math.max(
    minimumCenterY,
    height < 400 ? minimumCenterY + 2 : height * 0.14,
  );
  const compactCenterY = Math.max(
    minimumCenterY,
    Math.max(58, height * 0.19) - radius - labelSize - 2,
  );
  const centerY = compact
    ? Math.min(preferredCompactCenterY, compactCenterY)
    : Math.max(radius + 14, height * 0.15);

  context.save();
  context.beginPath();
  context.arc(centerX, centerY, radius, 0, FULL_TURN);
  context.fillStyle = "#e8d9b6";
  context.fill();
  context.strokeStyle = "#836b45";
  context.lineWidth = 2;
  context.stroke();

  context.lineWidth = Math.max(3, radius * 0.2);
  context.lineCap = "round";
  drawPressureZone(context, centerX, centerY, radius * 0.75, 0, 1, "#c8bb95");
  drawPressureZone(
    context,
    centerX,
    centerY,
    radius * 0.75,
    0,
    PRESSURE_SAFE_LIMIT / PRESSURE_CAPACITY,
    "#557b62",
  );
  drawPressureZone(
    context,
    centerX,
    centerY,
    radius * 0.75,
    PRESSURE_SAFE_LIMIT / PRESSURE_CAPACITY,
    0.9,
    "#be8b43",
  );
  drawPressureZone(context, centerX, centerY, radius * 0.75, 0.9, 1, "#a94c40");

  const needleAngle = Math.PI + fraction * Math.PI;
  context.beginPath();
  context.moveTo(centerX, centerY);
  context.lineTo(
    centerX + Math.cos(needleAngle) * radius * 0.62,
    centerY + Math.sin(needleAngle) * radius * 0.62,
  );
  context.strokeStyle = "#8f4338";
  context.lineWidth = 2;
  context.lineCap = "round";
  context.stroke();

  context.beginPath();
  context.arc(centerX, centerY, 2.6, 0, FULL_TURN);
  context.fillStyle = "#59402b";
  context.fill();

  context.fillStyle = "#514733";
  context.font = `bold ${labelSize}px Georgia, serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(
    `${Math.round(value)}%`,
    centerX,
    centerY + radius * 0.42,
  );
  context.fillText("CENTRAL PRESSURE", centerX, centerY - radius - labelSize);
  context.font = `${labelSize}px Georgia, serif`;
  context.fillText(
    pressureSystem.isVenting
      ? "VENTING - COOLING"
      : `SAFE 0-${PRESSURE_SAFE_LIMIT}% | HOLD V`,
    centerX,
    centerY + radius + labelSize,
  );
  context.restore();
}

export function renderPressureFailure(
  context,
  pressureSystem,
  width,
  height,
) {
  if (width <= 0 || height <= 0) {
    return;
  }

  const panelWidth = Math.min(width - 28, 460);
  const panelHeight = Math.min(height - 28, 220);
  const panelX = (width - panelWidth) / 2;
  const panelY = (height - panelHeight) / 2;
  const centerX = width / 2;
  const badgeY = panelY + panelHeight * 0.27;
  const badgeRadius = Math.max(14, Math.min(22, panelWidth * 0.06));

  context.save();
  context.fillStyle = "rgba(35, 29, 21, 0.62)";
  context.fillRect(0, 0, width, height);

  context.fillStyle = "#eadcb7";
  context.fillRect(panelX, panelY, panelWidth, panelHeight);
  context.strokeStyle = "#59402b";
  context.lineWidth = 2;
  context.strokeRect(panelX, panelY, panelWidth, panelHeight);
  context.strokeStyle = "#8f4338";
  context.lineWidth = 1;
  context.strokeRect(panelX + 5, panelY + 5, panelWidth - 10, panelHeight - 10);

  context.beginPath();
  context.arc(centerX, badgeY, badgeRadius, 0, FULL_TURN);
  context.fillStyle = "#8f4338";
  context.fill();
  context.strokeStyle = "#d8b979";
  context.lineWidth = 2;
  context.stroke();
  context.fillStyle = "#f4e7c8";
  context.font = `bold ${badgeRadius * 1.5}px Georgia, serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("!", centerX, badgeY);

  context.fillStyle = "#8f4338";
  context.font = `bold ${Math.max(14, Math.min(22, panelWidth * 0.055))}px Georgia, serif`;
  context.fillText("PRESSURE REDLINE", centerX, panelY + panelHeight * 0.52);
  context.fillStyle = "#514733";
  context.font = `${Math.max(9, Math.min(14, panelWidth * 0.032))}px Georgia, serif`;
  context.fillText(
    `RIG PRESSURE: ${Math.round(pressureSystem.value)}%`,
    centerX,
    panelY + panelHeight * 0.66,
  );
  context.font = `bold ${Math.max(10, Math.min(15, panelWidth * 0.036))}px Georgia, serif`;
  context.fillText(
    "PRESS R TO RESTART",
    centerX,
    panelY + panelHeight * 0.84,
  );
  context.restore();
}
