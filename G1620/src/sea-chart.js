const COLORS = Object.freeze({
  ink: "#514733",
  border: "#836b45",
  sea: "#9db8a8",
  seaLine: "rgba(54, 91, 82, 0.28)",
  grid: "rgba(237, 228, 194, 0.38)",
  coast: "#d7c89e",
  coastInk: "#8f805c",
  wall: "#b99262",
  wallLight: "#d1b27d",
  wallShade: "#765d42",
  roseRed: "#8f4338",
  roseGold: "#d5b66e",
});

const WAVE_ROW_COUNT = 8;
const WAVE_SAMPLE_SPACING = 18;

export function getChartLayout(width, height) {
  const margin = Math.max(8, Math.min(24, Math.min(width, height) * 0.035));
  const headerHeight = Math.max(20, Math.min(28, height * 0.07));
  const footerHeight = Math.max(14, Math.min(20, height * 0.05));
  const chartX = margin;
  const chartY = margin + headerHeight;
  const chartWidth = Math.max(1, width - margin * 2);
  const chartHeight = Math.max(1, height - chartY - margin - footerHeight);

  return {
    margin,
    headerHeight,
    footerHeight,
    chartX,
    chartY,
    chartWidth,
    chartHeight,
  };
}

function getWallBoundsFromLayout(layout) {
  const wallWidth = layout.chartWidth * 0.3;
  const wallHeight = Math.min(
    layout.chartHeight * 0.24,
    wallWidth * 0.65,
  );
  const x = layout.chartX + layout.chartWidth * 0.64;
  const y = layout.chartY + layout.chartHeight * 0.58;

  return {
    x,
    y,
    width: wallWidth,
    height: wallHeight,
    origin: {
      x: x + wallWidth * 0.5,
      y: y + wallHeight * 0.5,
    },
  };
}

export function getWallBounds(width, height) {
  return getWallBoundsFromLayout(getChartLayout(width, height));
}

function drawPaper(context, width, height) {
  const paper = context.createLinearGradient(0, 0, width, height);
  paper.addColorStop(0, "#f1e6c8");
  paper.addColorStop(0.52, "#e8d8b3");
  paper.addColorStop(1, "#dfcca3");
  context.fillStyle = paper;
  context.fillRect(0, 0, width, height);
}

function drawFrame(context, x, y, width, height, margin, pageWidth, pageHeight) {
  context.save();
  context.strokeStyle = COLORS.border;
  context.lineWidth = 1;
  context.strokeRect(
    margin * 0.45,
    margin * 0.45,
    pageWidth - margin * 0.9,
    pageHeight - margin * 0.9,
  );
  context.strokeStyle = "rgba(131, 107, 69, 0.5)";
  context.strokeRect(
    margin * 0.72,
    margin * 0.72,
    pageWidth - margin * 1.44,
    pageHeight - margin * 1.44,
  );

  const cornerSize = Math.max(5, margin * 0.5);
  context.lineWidth = 1.4;
  for (const [cornerX, cornerY, directionX, directionY] of [
    [x, y, 1, 1],
    [x + width, y, -1, 1],
    [x, y + height, 1, -1],
    [x + width, y + height, -1, -1],
  ]) {
    context.beginPath();
    context.moveTo(cornerX + directionX * cornerSize, cornerY);
    context.lineTo(cornerX, cornerY);
    context.lineTo(cornerX, cornerY + directionY * cornerSize);
    context.stroke();
  }
  context.restore();
}

function drawChartGrid(context, x, y, width, height) {
  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();
  context.strokeStyle = COLORS.grid;
  context.lineWidth = 0.7;

  for (let column = 1; column < 8; column += 1) {
    const gridX = x + (width * column) / 8;
    context.beginPath();
    context.moveTo(gridX, y);
    context.lineTo(gridX, y + height);
    context.stroke();
  }

  for (let row = 1; row < 6; row += 1) {
    const gridY = y + (height * row) / 6;
    context.beginPath();
    context.moveTo(x, gridY);
    context.lineTo(x + width, gridY);
    context.stroke();
  }
  context.restore();
}

function drawWaves(context, x, y, width, height, elapsedSeconds) {
  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();
  context.strokeStyle = COLORS.seaLine;
  context.lineWidth = 1;

  const amplitude = Math.min(2.5, height * 0.007);
  for (let row = 0; row < WAVE_ROW_COUNT; row += 1) {
    const baseY = y + (height * (row + 0.5)) / WAVE_ROW_COUNT;
    context.beginPath();
    for (
      let pointX = x;
      pointX <= x + width;
      pointX += WAVE_SAMPLE_SPACING
    ) {
      const offset =
        Math.sin(pointX * 0.018 + elapsedSeconds * 1.25 + row * 0.7) * amplitude;
      if (pointX === x) {
        context.moveTo(pointX, baseY + offset);
      } else {
        context.lineTo(pointX, baseY + offset);
      }
    }
    context.stroke();
  }
  context.restore();
}

function drawNorthCoast(context, x, y, width, height) {
  context.save();
  context.beginPath();
  context.moveTo(x, y);
  context.lineTo(x + width * 0.38, y);
  context.quadraticCurveTo(
    x + width * 0.31,
    y + height * 0.1,
    x + width * 0.35,
    y + height * 0.18,
  );
  context.quadraticCurveTo(
    x + width * 0.24,
    y + height * 0.25,
    x + width * 0.29,
    y + height * 0.34,
  );
  context.quadraticCurveTo(
    x + width * 0.14,
    y + height * 0.3,
    x,
    y + height * 0.4,
  );
  context.closePath();
  context.fillStyle = COLORS.coast;
  context.fill();
  context.strokeStyle = COLORS.coastInk;
  context.lineWidth = 1.5;
  context.stroke();

  context.strokeStyle = "rgba(116, 105, 75, 0.44)";
  context.lineWidth = 0.8;
  for (let contour = 0; contour < 3; contour += 1) {
    context.beginPath();
    context.ellipse(
      x + width * 0.12,
      y + height * 0.04,
      width * (0.09 + contour * 0.035),
      height * (0.05 + contour * 0.035),
      -0.3,
      0.15,
      Math.PI * 0.82,
    );
    context.stroke();
  }
  context.restore();
}

function drawSouthCoast(context, x, y, width, height) {
  context.save();
  context.beginPath();
  context.moveTo(x + width * 0.53, y + height);
  context.quadraticCurveTo(
    x + width * 0.61,
    y + height * 0.86,
    x + width * 0.73,
    y + height * 0.9,
  );
  context.quadraticCurveTo(
    x + width * 0.86,
    y + height * 0.83,
    x + width,
    y + height * 0.89,
  );
  context.lineTo(x + width, y + height);
  context.closePath();
  context.fillStyle = COLORS.coast;
  context.fill();
  context.strokeStyle = COLORS.coastInk;
  context.lineWidth = 1.5;
  context.stroke();

  context.strokeStyle = "rgba(116, 105, 75, 0.45)";
  context.lineWidth = 0.8;
  for (let contour = 0; contour < 3; contour += 1) {
    context.beginPath();
    context.ellipse(
      x + width * (0.82 + contour * 0.035),
      y + height * 0.97,
      width * 0.07,
      height * (0.035 + contour * 0.025),
      0,
      Math.PI,
      Math.PI * 2,
    );
    context.stroke();
  }
  context.restore();
}

function drawCompassRose(context, centerX, centerY, radius, labelSize) {
  context.save();
  context.translate(centerX, centerY);

  context.beginPath();
  context.arc(0, 0, radius * 1.08, 0, Math.PI * 2);
  context.fillStyle = "rgba(238, 225, 190, 0.76)";
  context.fill();
  context.strokeStyle = COLORS.border;
  context.lineWidth = 1;
  context.stroke();

  for (let point = 0; point < 16; point += 1) {
    const angle = -Math.PI / 2 + (point * Math.PI) / 8;
    const tipRadius = point % 2 === 0 ? radius : radius * 0.67;
    const sideRadius = radius * 0.15;
    const sideAngle = Math.PI / 16;

    context.beginPath();
    context.moveTo(
      Math.cos(angle - sideAngle) * sideRadius,
      Math.sin(angle - sideAngle) * sideRadius,
    );
    context.lineTo(Math.cos(angle) * tipRadius, Math.sin(angle) * tipRadius);
    context.lineTo(
      Math.cos(angle + sideAngle) * sideRadius,
      Math.sin(angle + sideAngle) * sideRadius,
    );
    context.closePath();
    context.fillStyle = point % 2 === 0 ? COLORS.roseRed : COLORS.roseGold;
    context.fill();
    context.strokeStyle = "rgba(81, 71, 51, 0.7)";
    context.lineWidth = 0.65;
    context.stroke();
  }

  context.beginPath();
  context.arc(0, 0, radius * 0.13, 0, Math.PI * 2);
  context.fillStyle = "#f0e2bd";
  context.fill();
  context.strokeStyle = COLORS.border;
  context.stroke();

  context.fillStyle = COLORS.ink;
  context.font = `bold ${labelSize}px Georgia, serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("N", 0, -radius * 1.3);
  context.fillText("E", radius * 1.3, 0);
  context.fillText("S", 0, radius * 1.3);
  context.fillText("W", -radius * 1.3, 0);
  context.restore();
}

export function renderGiantWall(
  context,
  wall,
  labelSize,
  label = "GIANT WALL - 01",
) {
  const { x: wallX, y: wallY, width: wallWidth, height: wallHeight } = wall;
  const towerWidth = wallWidth * 0.16;
  const towerHeight = wallHeight * 0.34;
  const bodyY = wallY + towerHeight * 0.48;
  const bodyHeight = wallHeight - towerHeight * 0.48;

  context.save();
  context.fillStyle = "rgba(67, 58, 42, 0.18)";
  context.beginPath();
  context.ellipse(
    wallX + wallWidth * 0.52,
    wallY + wallHeight * 1.02,
    wallWidth * 0.58,
    wallHeight * 0.12,
    0,
    0,
    Math.PI * 2,
  );
  context.fill();

  context.fillStyle = COLORS.wall;
  context.fillRect(wallX, bodyY, wallWidth, bodyHeight);
  context.fillStyle = COLORS.wallLight;
  context.fillRect(wallX, bodyY, wallWidth, Math.max(2, wallHeight * 0.045));
  context.fillStyle = COLORS.wallShade;
  context.fillRect(
    wallX,
    bodyY + bodyHeight - Math.max(2, wallHeight * 0.045),
    wallWidth,
    Math.max(2, wallHeight * 0.045),
  );

  for (const towerX of [wallX, wallX + wallWidth - towerWidth]) {
    context.fillStyle = COLORS.wall;
    context.fillRect(towerX, wallY, towerWidth, wallHeight);
    context.fillStyle = COLORS.wallLight;
    context.fillRect(towerX, wallY, towerWidth, Math.max(2, wallHeight * 0.05));
    context.fillStyle = COLORS.wallShade;
    context.fillRect(
      towerX,
      wallY + wallHeight - Math.max(2, wallHeight * 0.05),
      towerWidth,
      Math.max(2, wallHeight * 0.05),
    );
  }

  const merlonWidth = Math.max(3, wallWidth * 0.065);
  const merlonHeight = Math.max(3, wallHeight * 0.09);
  for (
    let merlonX = wallX;
    merlonX < wallX + wallWidth;
    merlonX += merlonWidth * 1.8
  ) {
    context.fillStyle = COLORS.wallLight;
    context.fillRect(merlonX, wallY - merlonHeight * 0.45, merlonWidth, merlonHeight);
    context.fillRect(merlonX, bodyY - merlonHeight * 0.45, merlonWidth, merlonHeight);
  }

  context.strokeStyle = COLORS.wallShade;
  context.lineWidth = 0.8;
  const courseCount = 4;
  for (let course = 1; course < courseCount; course += 1) {
    const courseY = bodyY + (bodyHeight * course) / courseCount;
    context.beginPath();
    context.moveTo(wallX, courseY);
    context.lineTo(wallX + wallWidth, courseY);
    context.stroke();
  }

  const stoneWidth = wallWidth / 8;
  for (let course = 0; course < courseCount; course += 1) {
    const seamOffset = course % 2 === 0 ? 0 : stoneWidth / 2;
    const courseY = bodyY + (bodyHeight * course) / courseCount;
    const nextCourseY = bodyY + (bodyHeight * (course + 1)) / courseCount;
    for (let seamX = wallX + seamOffset; seamX < wallX + wallWidth; seamX += stoneWidth) {
      context.beginPath();
      context.moveTo(seamX, courseY);
      context.lineTo(seamX, nextCourseY);
      context.stroke();
    }
  }

  context.strokeStyle = COLORS.ink;
  context.lineWidth = 1;
  context.strokeRect(wallX, bodyY, wallWidth, bodyHeight);
  context.strokeRect(wallX, wallY, towerWidth, wallHeight);
  context.strokeRect(wallX + wallWidth - towerWidth, wallY, towerWidth, wallHeight);
  context.fillStyle = COLORS.ink;
  context.font = `${labelSize}px Georgia, serif`;
  context.textAlign = "center";
  context.textBaseline = "bottom";
  context.fillText(label, wallX + wallWidth / 2, wallY - labelSize * 0.65);
  context.restore();
}

export function renderSeaChart(
  context,
  width,
  height,
  elapsedSeconds,
  options = {},
) {
  if (width <= 0 || height <= 0) {
    return;
  }

  const layout = getChartLayout(width, height);
  const wall = getWallBoundsFromLayout(layout);
  const {
    margin,
    headerHeight,
    chartX,
    chartY,
    chartWidth,
    chartHeight,
  } = layout;
  const labelSize = Math.max(9, Math.min(13, width * 0.014));
  const footerTextY = height - margin - layout.footerHeight * 0.5;

  drawPaper(context, width, height);

  context.fillStyle = COLORS.sea;
  context.fillRect(chartX, chartY, chartWidth, chartHeight);
  drawChartGrid(context, chartX, chartY, chartWidth, chartHeight);
  drawWaves(context, chartX, chartY, chartWidth, chartHeight, elapsedSeconds);
  drawNorthCoast(context, chartX, chartY, chartWidth, chartHeight);
  drawSouthCoast(context, chartX, chartY, chartWidth, chartHeight);
  drawCompassRose(
    context,
    chartX + chartWidth * 0.2,
    chartY + chartHeight * 0.51,
    Math.min(chartWidth * 0.1, chartHeight * 0.13),
    labelSize,
  );
  if (options.drawWall !== false) {
    renderGiantWall(context, wall, labelSize);
  }

  context.strokeStyle = COLORS.border;
  context.lineWidth = 1.2;
  context.strokeRect(chartX, chartY, chartWidth, chartHeight);
  context.strokeStyle = "rgba(131, 107, 69, 0.55)";
  context.lineWidth = 0.7;
  context.strokeRect(chartX + 3, chartY + 3, chartWidth - 6, chartHeight - 6);

  context.fillStyle = COLORS.ink;
  context.font = `600 ${labelSize}px Georgia, serif`;
  context.textBaseline = "middle";
  if (height >= 400) {
    context.textAlign = "left";
    context.fillText(
      "CARTOGRAPHER'S PASSAGE",
      margin,
      margin + headerHeight * 0.5,
    );
    context.textAlign = "right";
    context.fillText(
      options.sectorLabel || "CALM TIDE - SECTOR 01",
      width - margin,
      margin + headerHeight * 0.5,
    );
  }
  context.font = `${Math.max(8, labelSize - 1)}px Georgia, serif`;
  context.textAlign = "left";
  context.fillText("G1620 - NORTH ATLANTIC CHART", margin, footerTextY);
  context.textAlign = "right";
  context.fillText("DECLINATION 04 N", width - margin, footerTextY);

  drawFrame(
    context,
    chartX,
    chartY,
    chartWidth,
    chartHeight,
    margin,
    width,
    height,
  );
}
