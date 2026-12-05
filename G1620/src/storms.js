const FULL_TURN = Math.PI * 2;

const STORM_PATHS = Object.freeze([
  Object.freeze({
    angle: 0,
    progress: 0.42,
    progressSwing: 0.18,
    progressSpeed: 0.62,
    drift: 0.45,
    driftSpeed: 0.7,
    phase: 0,
  }),
  Object.freeze({
    angle: Math.PI / 2,
    progress: 0.7,
    progressSwing: 0.16,
    progressSpeed: 0.44,
    drift: 0.5,
    driftSpeed: 0.53,
    phase: 1.4,
  }),
]);

export function createStormSystem(speedMultiplier = 1) {
  if (!Number.isFinite(speedMultiplier) || speedMultiplier <= 0) {
    throw new TypeError("Storm speed must be a positive finite number.");
  }

  return {
    elapsedSeconds: 0,
    speedMultiplier,
    zones: [],
    blocked: false,
    warning: false,
  };
}

function getReferenceRoute(pivot, wallOrigin, radius, angle) {
  const direction = { x: Math.cos(angle), y: Math.sin(angle) };

  return {
    start: {
      x: pivot.x + direction.x * radius,
      y: pivot.y + direction.y * radius,
    },
    end: {
      x: wallOrigin.x + direction.x * radius,
      y: wallOrigin.y + direction.y * radius,
    },
  };
}

function getDistanceToRoute(start, end, zone) {
  const startX = (start.x - zone.x) / zone.radiusX;
  const startY = (start.y - zone.y) / zone.radiusY;
  const endX = (end.x - zone.x) / zone.radiusX;
  const endY = (end.y - zone.y) / zone.radiusY;
  const directionX = endX - startX;
  const directionY = endY - startY;
  const lengthSquared = directionX * directionX + directionY * directionY;
  const amount =
    lengthSquared === 0
      ? 0
      : Math.max(
          0,
          Math.min(
            1,
            -(
              startX * directionX +
              startY * directionY
            ) / lengthSquared,
          ),
        );
  const closestX = startX + directionX * amount;
  const closestY = startY + directionY * amount;

  return Math.hypot(closestX, closestY);
}

export function updateStormSystem(
  stormSystem,
  deltaSeconds,
  width,
  height,
  pivot,
  radius,
  wallBounds,
  routeStart,
  routeEnd,
  zoneScale = 1,
) {
  if (
    !stormSystem ||
    !Number.isFinite(stormSystem.speedMultiplier) ||
    stormSystem.speedMultiplier <= 0 ||
    !Number.isFinite(deltaSeconds) ||
    deltaSeconds < 0 ||
    !Number.isFinite(zoneScale) ||
    zoneScale <= 0 ||
    width <= 0 ||
    height <= 0 ||
    radius <= 0
  ) {
    throw new TypeError("Storm updates require valid layout and timing values.");
  }

  stormSystem.elapsedSeconds += deltaSeconds * stormSystem.speedMultiplier;
  const elapsedSeconds = stormSystem.elapsedSeconds;
  const routeX = wallBounds.origin.x - pivot.x;
  const routeY = wallBounds.origin.y - pivot.y;
  const routeLength = Math.hypot(routeX, routeY);
  const perpendicular = {
    x: routeLength === 0 ? 0 : -routeY / routeLength,
    y: routeLength === 0 ? 1 : routeX / routeLength,
  };
  const minimumDimension = Math.min(width, height);

  stormSystem.zones = STORM_PATHS.map((path) => {
    const referenceRoute = getReferenceRoute(
      pivot,
      wallBounds.origin,
      radius,
      path.angle,
    );
    const progress =
      path.progress +
      path.progressSwing * Math.sin(elapsedSeconds * path.progressSpeed);
    const sideOffset =
      radius * path.drift * Math.sin(elapsedSeconds * path.driftSpeed + path.phase);

    return {
      x:
        referenceRoute.start.x +
        (referenceRoute.end.x - referenceRoute.start.x) * progress +
        perpendicular.x * sideOffset,
      y:
        referenceRoute.start.y +
        (referenceRoute.end.y - referenceRoute.start.y) * progress +
        perpendicular.y * sideOffset,
      radiusX: Math.max(12, minimumDimension * 0.045) * zoneScale,
      radiusY: Math.max(10, minimumDimension * 0.05) * zoneScale,
    };
  });

  const distances = stormSystem.zones.map((zone) =>
    getDistanceToRoute(routeStart, routeEnd, zone),
  );
  stormSystem.blocked = distances.some((distance) => distance <= 1);
  stormSystem.warning = distances.some((distance) => distance <= 1.7);
}

export function renderStormSystem(
  context,
  stormSystem,
  width,
  height,
  showWarning = true,
) {
  if (width <= 0 || height <= 0) {
    return;
  }

  for (const [index, zone] of stormSystem.zones.entries()) {
    context.save();
    context.beginPath();
    context.ellipse(
      zone.x,
      zone.y,
      zone.radiusX * 1.15,
      zone.radiusY * 1.12,
      0,
      0,
      FULL_TURN,
    );
    context.setLineDash([5, 4]);
    context.strokeStyle = stormSystem.blocked
      ? "rgba(153, 62, 53, 0.9)"
      : "rgba(216, 184, 111, 0.86)";
    context.lineWidth = 1.4;
    context.stroke();
    context.setLineDash([]);

    context.beginPath();
    context.ellipse(
      zone.x,
      zone.y + zone.radiusY * 0.18,
      zone.radiusX * 0.78,
      zone.radiusY * 0.54,
      0,
      0,
      FULL_TURN,
    );
    context.ellipse(
      zone.x - zone.radiusX * 0.36,
      zone.y - zone.radiusY * 0.05,
      zone.radiusX * 0.42,
      zone.radiusY * 0.42,
      0,
      0,
      FULL_TURN,
    );
    context.ellipse(
      zone.x + zone.radiusX * 0.28,
      zone.y - zone.radiusY * 0.08,
      zone.radiusX * 0.46,
      zone.radiusY * 0.48,
      0,
      0,
      FULL_TURN,
    );
    context.fillStyle = "rgba(55, 66, 64, 0.8)";
    context.fill();

    if (Math.sin(stormSystem.elapsedSeconds * 5 + index * 1.7) > 0) {
      context.beginPath();
      context.moveTo(zone.x + zone.radiusX * 0.05, zone.y - zone.radiusY * 0.1);
      context.lineTo(zone.x - zone.radiusX * 0.12, zone.y + zone.radiusY * 0.2);
      context.lineTo(zone.x + zone.radiusX * 0.06, zone.y + zone.radiusY * 0.18);
      context.lineTo(zone.x - zone.radiusX * 0.08, zone.y + zone.radiusY * 0.42);
      context.strokeStyle = "rgba(239, 211, 128, 0.95)";
      context.lineWidth = 1.7;
      context.lineJoin = "round";
      context.stroke();
    }

    context.fillStyle = "rgba(246, 231, 195, 0.9)";
    context.font = `bold ${Math.max(7, Math.min(9, width * 0.012))}px Georgia, serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("STORM", zone.x, zone.y + zone.radiusY * 0.25);
    context.restore();
  }

  if (!showWarning || !stormSystem.warning) {
    return;
  }

  const fontSize = Math.max(8, Math.min(11, width * 0.014));
  const message = stormSystem.blocked
    ? "ROUTE BLOCKED - TURN NEEDLE"
    : "STORM APPROACHING - REPOSITION";
  context.save();
  context.font = `bold ${fontSize}px Georgia, serif`;
  const panelWidth = Math.min(width - 20, context.measureText(message).width + 26);
  const panelHeight = fontSize + 12;
  const panelX = (width - panelWidth) / 2;
  const panelY = Math.min(height - panelHeight - 8, height * 0.24);
  context.globalAlpha =
    stormSystem.blocked
      ? 0.78 + Math.abs(Math.sin(stormSystem.elapsedSeconds * 5)) * 0.22
      : 0.82;
  context.fillStyle = "#eadcb7";
  context.fillRect(panelX, panelY, panelWidth, panelHeight);
  context.strokeStyle = stormSystem.blocked ? "#8f4338" : "#9b783d";
  context.lineWidth = 1.5;
  context.strokeRect(panelX, panelY, panelWidth, panelHeight);

  context.fillStyle = stormSystem.blocked ? "#8f4338" : "#765d32";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(message, width / 2, panelY + panelHeight / 2);
  context.restore();
}
