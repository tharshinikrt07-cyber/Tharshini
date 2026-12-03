const FULL_TURN = Math.PI * 2;
const ROTATION_SPEED = 2.2;
const SCALE_MIN = 0.5;
const SCALE_MAX = 2.5;
const SCALE_SPEED = 0.6;
const SCALE_STEP = 0.1;

function normalizeAngle(angle) {
  return ((angle % FULL_TURN) + FULL_TURN) % FULL_TURN;
}

function getGeometry(rig, width, height, layout) {
  const armLength =
    layout && Number.isFinite(layout.armLength)
      ? layout.armLength
      : Math.min(width, height) * 0.14;
  const offsetLength = armLength * 0.34;
  const pivot =
    layout && layout.pivot
      ? layout.pivot
      : { x: width * 0.47, y: height * 0.51 };
  const direction = {
    x: Math.cos(rig.azimuth),
    y: Math.sin(rig.azimuth),
  };
  const perpendicular = { x: -direction.y, y: direction.x };
  const needle = {
    x: pivot.x + direction.x * armLength,
    y: pivot.y + direction.y * armLength,
  };
  const farPivot = {
    x: pivot.x + perpendicular.x * offsetLength,
    y: pivot.y + perpendicular.y * offsetLength,
  };
  const farNeedle = {
    x: needle.x + perpendicular.x * offsetLength,
    y: needle.y + perpendicular.y * offsetLength,
  };

  return {
    armLength,
    direction,
    pivot,
    needle,
    farPivot,
    farNeedle,
  };
}

export function getPantographGeometry(rig, width, height, layout) {
  return getGeometry(rig, width, height, layout);
}

function drawArm(context, start, end, thickness, armColor = "#ad7845") {
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  const length = Math.hypot(deltaX, deltaY);
  const highlightOffset = (thickness * 0.12) / length;

  context.beginPath();
  context.moveTo(start.x, start.y);
  context.lineTo(end.x, end.y);
  context.lineCap = "round";
  context.strokeStyle = "#59402b";
  context.lineWidth = thickness + 2;
  context.stroke();

  context.strokeStyle = armColor;
  context.lineWidth = thickness;
  context.stroke();

  context.beginPath();
  context.moveTo(
    start.x - deltaY * highlightOffset,
    start.y + deltaX * highlightOffset,
  );
  context.lineTo(
    end.x - deltaY * highlightOffset,
    end.y + deltaX * highlightOffset,
  );
  context.strokeStyle = "rgba(242, 207, 135, 0.72)";
  context.lineWidth = Math.max(0.8, thickness * 0.16);
  context.stroke();
}

function drawJoint(context, point, radius, highlighted = false) {
  context.beginPath();
  context.arc(point.x, point.y, radius, 0, FULL_TURN);
  context.fillStyle = highlighted ? "#814039" : "#815b39";
  context.fill();
  context.strokeStyle = "#4d3928";
  context.lineWidth = 1.4;
  context.stroke();

  context.beginPath();
  context.arc(point.x, point.y, radius * 0.58, 0, FULL_TURN);
  context.fillStyle = highlighted ? "#e5bd70" : "#d5b77c";
  context.fill();

  context.beginPath();
  context.arc(point.x, point.y, Math.max(1.2, radius * 0.16), 0, FULL_TURN);
  context.fillStyle = "#5b432d";
  context.fill();
}

export function createPantographRig() {
  return { azimuth: 0, scale: 1 };
}

export function mapMiniaturePoint(point, sourceOrigin, targetOrigin, scale) {
  return {
    x: targetOrigin.x + (point.x - sourceOrigin.x) * scale,
    y: targetOrigin.y + (point.y - sourceOrigin.y) * scale,
  };
}

export function updatePantographRig(
  rig,
  input,
  deltaSeconds,
  width,
  height,
  layout,
) {
  const turn =
    Number(input.actionsDown.has("moveRight")) -
    Number(input.actionsDown.has("moveLeft"));

  rig.azimuth = normalizeAngle(
    rig.azimuth + turn * ROTATION_SPEED * deltaSeconds,
  );

  const scaleDirection =
    Number(input.actionsDown.has("moveUp")) -
    Number(input.actionsDown.has("moveDown"));
  const scaleTap =
    scaleDirection === 0
      ? Number(input.actionsPressed.has("moveUp")) -
        Number(input.actionsPressed.has("moveDown"))
      : 0;
  rig.scale = Math.min(
    SCALE_MAX,
    Math.max(
      SCALE_MIN,
      rig.scale +
        scaleDirection * SCALE_SPEED * deltaSeconds +
        scaleTap * SCALE_STEP,
    ),
  );

  const isAiming =
    input.buttonsDown.has(0) || input.buttonsPressed.has(0);

  if (input.pointer.inside && isAiming) {
    const { pivot } = getGeometry(rig, width, height, layout);
    const deltaX = input.pointer.x - pivot.x;
    const deltaY = input.pointer.y - pivot.y;

    if (Math.hypot(deltaX, deltaY) > 10) {
      rig.azimuth = normalizeAngle(Math.atan2(deltaY, deltaX));
    }
  }
}

function drawScaledOutput(
  context,
  origin,
  point,
  scale,
  pulse,
  width,
  height,
  thickness,
  wallBounds,
) {
  const isInsideWall =
    point.x >= wallBounds.x &&
    point.x <= wallBounds.x + wallBounds.width &&
    point.y >= wallBounds.y &&
    point.y <= wallBounds.y + wallBounds.height;
  const displayPoint = {
    x: Math.max(wallBounds.x, Math.min(wallBounds.x + wallBounds.width, point.x)),
    y: Math.max(wallBounds.y, Math.min(wallBounds.y + wallBounds.height, point.y)),
  };

  context.save();
  context.beginPath();
  context.rect(wallBounds.x, wallBounds.y, wallBounds.width, wallBounds.height);
  context.clip();
  drawArm(
    context,
    origin,
    point,
    Math.max(2.5, thickness * 0.42),
    isInsideWall ? undefined : "#b5483d",
  );
  context.restore();

  context.save();

  context.beginPath();
  context.arc(origin.x, origin.y, 4.5, 0, FULL_TURN);
  context.fillStyle = "#f0d48d";
  context.fill();
  context.strokeStyle = "#5b432d";
  context.lineWidth = 1.2;
  context.stroke();

  context.shadowColor = "rgba(255, 224, 112, 0.9)";
  context.shadowBlur = 7 + pulse * 7;
  context.beginPath();
  context.arc(displayPoint.x, displayPoint.y, 6 + pulse * 1.5, 0, FULL_TURN);
  context.fillStyle = isInsideWall
    ? "rgba(143, 63, 54, 0.9)"
    : "rgba(181, 72, 61, 0.95)";
  context.fill();
  context.shadowBlur = 0;
  context.strokeStyle = "#f1d58e";
  context.lineWidth = 1.5;
  context.stroke();

  if (!isInsideWall) {
    context.beginPath();
    context.arc(displayPoint.x, displayPoint.y, 9 + pulse * 2, 0, FULL_TURN);
    context.strokeStyle = "#b5483d";
    context.lineWidth = 2;
    context.stroke();
  }

  const label = isInsideWall ? `${scale.toFixed(1)}x` : `${scale.toFixed(1)}x OUT`;
  context.font = "bold 9px Georgia, serif";
  const labelWidth = context.measureText(label).width;
  const labelX = Math.max(
    4,
    Math.min(width - labelWidth - 4, displayPoint.x + 8),
  );
  const labelY = Math.max(12, Math.min(height - 4, displayPoint.y - 5));
  context.textAlign = "left";
  context.textBaseline = "bottom";
  context.lineJoin = "round";
  context.lineWidth = 3;
  context.strokeStyle = "#eadcb7";
  context.strokeText(label, labelX, labelY);
  context.fillStyle = "#514733";
  context.fillText(label, labelX, labelY);
  context.restore();
}

export function renderPantographRig(
  context,
  rig,
  width,
  height,
  elapsedSeconds,
  wallBounds,
  layout,
) {
  if (width <= 0 || height <= 0) {
    return;
  }

  const geometry = getGeometry(rig, width, height, layout);
  const scaledPoint = mapMiniaturePoint(
    geometry.needle,
    geometry.pivot,
    wallBounds.origin,
    rig.scale,
  );
  const thickness = Math.max(5, Math.min(9, Math.min(width, height) * 0.014));
  const jointRadius = Math.max(4, Math.min(7, Math.min(width, height) * 0.012));
  const pulse = 0.5 + Math.sin(elapsedSeconds * 3) * 0.5;

  context.save();
  context.globalAlpha = 0.24;
  context.beginPath();
  context.moveTo(geometry.pivot.x, geometry.pivot.y);
  context.lineTo(geometry.needle.x, geometry.needle.y);
  context.lineTo(geometry.farNeedle.x, geometry.farNeedle.y);
  context.lineTo(geometry.farPivot.x, geometry.farPivot.y);
  context.closePath();
  context.fillStyle = "#6b5338";
  context.fill();
  context.restore();

  context.save();
  drawArm(context, geometry.pivot, geometry.needle, thickness);
  drawArm(context, geometry.needle, geometry.farNeedle, thickness * 0.72);
  drawArm(context, geometry.farNeedle, geometry.farPivot, thickness);
  drawArm(context, geometry.farPivot, geometry.pivot, thickness * 0.72);

  drawJoint(context, geometry.farNeedle, jointRadius * 0.8);
  drawJoint(context, geometry.farPivot, jointRadius * 0.8);
  drawJoint(context, geometry.pivot, jointRadius * 1.35);

  context.save();
  context.shadowColor = "rgba(255, 224, 112, 0.92)";
  context.shadowBlur = 8 + pulse * 8;
  context.beginPath();
  context.arc(geometry.needle.x, geometry.needle.y, jointRadius * 1.7, 0, FULL_TURN);
  context.fillStyle = "rgba(238, 195, 91, 0.9)";
  context.fill();
  context.restore();

  drawJoint(context, geometry.needle, jointRadius * 1.05, true);

  const needleTip = {
    x: geometry.needle.x + geometry.direction.x * jointRadius * 3.2,
    y: geometry.needle.y + geometry.direction.y * jointRadius * 3.2,
  };
  context.beginPath();
  context.moveTo(geometry.needle.x, geometry.needle.y);
  context.lineTo(needleTip.x, needleTip.y);
  context.strokeStyle = "#8b3f36";
  context.lineWidth = 2.4;
  context.lineCap = "round";
  context.stroke();
  drawScaledOutput(
    context,
    wallBounds.origin,
    scaledPoint,
    rig.scale,
    pulse,
    width,
    height,
    thickness,
    wallBounds,
  );
  context.restore();
}
