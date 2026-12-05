import { mapMiniaturePoint } from "./pantograph.js";

const FULL_TURN = Math.PI * 2;
const MIN_POINT_DISTANCE = 3;
const ACCURACY_SECTORS = 64;
const RADIAL_TOLERANCE = 0.18;

export function createBlueprintTrace() {
  return {
    strokes: [],
    activeStroke: null,
    wasBlocked: false,
  };
}

export function clearBlueprintTrace(trace) {
  trace.strokes.length = 0;
  trace.activeStroke = null;
  trace.wasBlocked = false;
}

function appendPoint(stroke, point, scale, minimumDistance) {
  const previousPoint = stroke[stroke.length - 1];

  if (
    previousPoint &&
    Math.hypot(point.x - previousPoint.x, point.y - previousPoint.y) <
      minimumDistance &&
    Math.abs(scale - previousPoint.scale) < 0.02
  ) {
    return;
  }

  stroke.push({ x: point.x, y: point.y, scale });
}

export function updateBlueprintTrace(
  trace,
  input,
  needle,
  pivot,
  radius,
  scale,
  routeBlocked = false,
) {
  if (input.buttonsPressed.has(2)) {
    clearBlueprintTrace(trace);
  }

  if (radius <= 0) {
    return;
  }

  const isTracing =
    input.buttonsDown.has(0) || input.actionsDown.has("confirm");
  const traceStarted =
    input.buttonsPressed.has(0) || input.actionsPressed.has("confirm");
  const traceEnded =
    input.buttonsReleased.has(0) || input.actionsReleased.has("confirm");

  if (routeBlocked) {
    trace.activeStroke = null;
    trace.wasBlocked = isTracing;
    return;
  }

  const shouldResume = trace.wasBlocked && isTracing;
  if (traceStarted || shouldResume) {
    trace.activeStroke = [];
    trace.strokes.push(trace.activeStroke);
    trace.wasBlocked = false;
  }

  if (trace.activeStroke && (isTracing || traceEnded)) {
    appendPoint(
      trace.activeStroke,
      {
        x: (needle.x - pivot.x) / radius,
        y: (needle.y - pivot.y) / radius,
      },
      scale,
      MIN_POINT_DISTANCE / radius,
    );
  }

  if (!isTracing && (traceEnded || !traceStarted)) {
    trace.activeStroke = null;
    trace.wasBlocked = false;
  }
}

function mapTracePoint(point, wallBounds, radius) {
  return mapMiniaturePoint(
    { x: point.x * radius, y: point.y * radius },
    { x: 0, y: 0 },
    wallBounds.origin,
    point.scale,
  );
}

function isInsideWall(point, wallBounds) {
  return (
    point.x >= wallBounds.x &&
    point.x <= wallBounds.x + wallBounds.width &&
    point.y >= wallBounds.y &&
    point.y <= wallBounds.y + wallBounds.height
  );
}

export function evaluateTraceAccuracy(trace, wallBounds, radius) {
  const coveredSectors = new Set();
  let boundaryViolations = 0;
  let sampleCount = 0;

  if (radius <= 0) {
    return {
      accuracy: 0,
      coveredSectors: 0,
      totalSectors: ACCURACY_SECTORS,
      boundaryViolations,
      sampleCount,
    };
  }

  for (const stroke of trace.strokes) {
    for (const point of stroke) {
      sampleCount += 1;
      const outputPoint = mapTracePoint(point, wallBounds, radius);
      const insideWall = isInsideWall(outputPoint, wallBounds);

      if (!insideWall) {
        boundaryViolations += 1;
      }

      const radialError = Math.abs(Math.hypot(point.x, point.y) - 1);
      if (!insideWall || radialError > RADIAL_TOLERANCE) {
        continue;
      }

      const angle = Math.atan2(point.y, point.x);
      const normalizedAngle = angle < 0 ? angle + FULL_TURN : angle;
      const sector = Math.round(
        (normalizedAngle / FULL_TURN) * ACCURACY_SECTORS,
      ) % ACCURACY_SECTORS;
      coveredSectors.add(sector);
    }
  }

  return {
    accuracy: Math.round((coveredSectors.size / ACCURACY_SECTORS) * 100),
    coveredSectors: coveredSectors.size,
    totalSectors: ACCURACY_SECTORS,
    boundaryViolations,
    sampleCount,
  };
}

export function renderWallTrace(
  context,
  trace,
  wallBounds,
  radius,
  width,
  height,
) {
  const score = evaluateTraceAccuracy(trace, wallBounds, radius);

  context.save();
  context.beginPath();
  context.rect(wallBounds.x, wallBounds.y, wallBounds.width, wallBounds.height);
  context.clip();
  context.strokeStyle = "#315b6a";
  context.fillStyle = "#315b6a";
  context.lineWidth = Math.max(1.5, Math.min(3, width * 0.0035));
  context.lineCap = "round";
  context.lineJoin = "round";

  for (const stroke of trace.strokes) {
    if (stroke.length === 0) {
      continue;
    }

    if (stroke.length === 1) {
      const point = mapTracePoint(stroke[0], wallBounds, radius);
      if (isInsideWall(point, wallBounds)) {
        context.beginPath();
        context.arc(point.x, point.y, 2, 0, FULL_TURN);
        context.fill();
      }
      continue;
    }

    const firstPoint = mapTracePoint(stroke[0], wallBounds, radius);
    context.beginPath();
    context.moveTo(firstPoint.x, firstPoint.y);
    for (let point = 1; point < stroke.length; point += 1) {
      const outputPoint = mapTracePoint(stroke[point], wallBounds, radius);
      context.lineTo(outputPoint.x, outputPoint.y);
    }
    context.stroke();
  }
  context.restore();

  const labelSize = Math.max(7, Math.min(10, width * 0.012));
  const labelY = Math.min(
    height - labelSize,
    wallBounds.y + wallBounds.height + labelSize * 1.4,
  );
  const label = `ACC ${score.accuracy}% | OUT ${score.boundaryViolations}`;
  context.save();
  context.font = `bold ${labelSize}px Georgia, serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.lineWidth = 2.5;
  context.strokeStyle = "#eadcb7";
  context.strokeText(label, wallBounds.x + wallBounds.width / 2, labelY);
  context.fillStyle = "#514733";
  context.fillText(label, wallBounds.x + wallBounds.width / 2, labelY);
  context.restore();

  return score;
}

function drawBlueprintGuide(context, pivot, radius) {
  context.save();
  context.strokeStyle = "rgba(50, 91, 105, 0.72)";
  context.lineWidth = 1.5;
  context.setLineDash([7, 5]);
  context.beginPath();
  context.arc(pivot.x, pivot.y, radius, 0, FULL_TURN);
  context.stroke();
  context.setLineDash([]);

  for (let mark = 0; mark < 8; mark += 1) {
    const angle = (mark * FULL_TURN) / 8;
    const innerRadius = radius - (mark % 2 === 0 ? 9 : 5);
    context.beginPath();
    context.moveTo(
      pivot.x + Math.cos(angle) * innerRadius,
      pivot.y + Math.sin(angle) * innerRadius,
    );
    context.lineTo(
      pivot.x + Math.cos(angle) * (radius + 4),
      pivot.y + Math.sin(angle) * (radius + 4),
    );
    context.strokeStyle = "rgba(50, 91, 105, 0.76)";
    context.lineWidth = mark % 2 === 0 ? 1.4 : 0.9;
    context.stroke();
  }

  const start = { x: pivot.x + radius, y: pivot.y };
  context.beginPath();
  context.arc(start.x, start.y, 3.5, 0, FULL_TURN);
  context.fillStyle = "#e4c676";
  context.fill();
  context.strokeStyle = "#4d7180";
  context.lineWidth = 1.2;
  context.stroke();
  context.restore();
}

function drawRecordedStrokes(context, strokes, pivot, radius) {
  const toCanvasPoint = (point) => ({
    x: pivot.x + point.x * radius,
    y: pivot.y + point.y * radius,
  });

  context.save();
  context.strokeStyle = "#315b6a";
  context.fillStyle = "#315b6a";
  context.lineWidth = 3;
  context.lineCap = "round";
  context.lineJoin = "round";

  for (const stroke of strokes) {
    if (stroke.length === 0) {
      continue;
    }

    if (stroke.length === 1) {
      const point = toCanvasPoint(stroke[0]);
      context.beginPath();
      context.arc(point.x, point.y, 2, 0, FULL_TURN);
      context.fill();
      continue;
    }

    const firstPoint = toCanvasPoint(stroke[0]);
    context.beginPath();
    context.moveTo(firstPoint.x, firstPoint.y);
    for (let point = 1; point < stroke.length; point += 1) {
      const canvasPoint = toCanvasPoint(stroke[point]);
      context.lineTo(canvasPoint.x, canvasPoint.y);
    }
    context.stroke();
  }

  context.restore();
}

function drawBlueprintLabels(context, trace, pivot, radius, width, height) {
  const labelSize = Math.max(7, Math.min(10, width * 0.012));
  const titleY = Math.max(12, pivot.y - radius - 13);
  const instructionY = Math.min(height - 7, pivot.y + radius + 18);

  context.save();
  context.fillStyle = "#354f50";
  context.font = `bold ${labelSize}px Georgia, serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("MINIATURE BLUEPRINT", pivot.x, titleY);

  context.font = `${labelSize}px Georgia, serif`;
  const instruction = trace.activeStroke
    ? "INKING BLUEPRINT..."
    : trace.strokes.length === 0
      ? "HOLD SPACE OR LEFT-DRAG TO TRACE"
      : `${trace.strokes.length} STROKE(S) - RIGHT-CLICK TO CLEAR`;
  context.fillText(instruction, pivot.x, instructionY);
  context.restore();
}

export function renderBlueprintTrace(
  context,
  trace,
  pivot,
  radius,
  width,
  height,
  options = {},
) {
  if (radius <= 0 || width <= 0 || height <= 0) {
    return;
  }

  drawBlueprintGuide(context, pivot, radius);
  drawRecordedStrokes(context, trace.strokes, pivot, radius);
  if (options.showLabels !== false) {
    drawBlueprintLabels(context, trace, pivot, radius, width, height);
  }
}
