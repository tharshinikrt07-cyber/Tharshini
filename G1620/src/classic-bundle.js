(function (global) {
  "use strict";
  const modules = Object.create(null);

  modules["game-state"] = (() => {
    const GAME_STATES = Object.freeze({
      MENU: "menu",
      PLAYING: "playing",
      PAUSED: "paused",
      LEVEL_COMPLETE: "level-complete",
      GAME_COMPLETE: "game-complete",
      GAME_OVER: "game-over",
    });

    const VALID_STATES = Object.values(GAME_STATES);

    const ALLOWED_TRANSITIONS = Object.freeze({
      [GAME_STATES.MENU]: [GAME_STATES.PLAYING],
      [GAME_STATES.PLAYING]: [
        GAME_STATES.PAUSED,
        GAME_STATES.LEVEL_COMPLETE,
        GAME_STATES.GAME_COMPLETE,
        GAME_STATES.GAME_OVER,
      ],
      [GAME_STATES.PAUSED]: [GAME_STATES.PLAYING, GAME_STATES.MENU],
      [GAME_STATES.LEVEL_COMPLETE]: [
        GAME_STATES.PLAYING,
        GAME_STATES.GAME_COMPLETE,
        GAME_STATES.MENU,
      ],
      [GAME_STATES.GAME_COMPLETE]: [GAME_STATES.PLAYING, GAME_STATES.MENU],
      [GAME_STATES.GAME_OVER]: [GAME_STATES.PLAYING, GAME_STATES.MENU],
    });

    function createInitialGameState() {
      return Object.freeze({ screen: GAME_STATES.MENU });
    }

    function transitionGameState(currentState, nextScreen) {
      if (!currentState || !VALID_STATES.includes(currentState.screen)) {
        throw new TypeError("The current game state is invalid.");
      }

      if (!VALID_STATES.includes(nextScreen)) {
        throw new TypeError(`Unknown game state: ${nextScreen}`);
      }

      if (!ALLOWED_TRANSITIONS[currentState.screen].includes(nextScreen)) {
        throw new Error(
          `Cannot transition from "${currentState.screen}" to "${nextScreen}".`,
        );
      }

      return Object.freeze({ ...currentState, screen: nextScreen });
    }
    return {
      transitionGameState: transitionGameState,
      createInitialGameState: createInitialGameState,
      GAME_STATES: GAME_STATES,
    };
  })();

  modules["input"] = (() => {
    const CONTROL_BINDINGS = Object.freeze({
      moveUp: Object.freeze(["ArrowUp", "KeyW"]),
      moveDown: Object.freeze(["ArrowDown", "KeyS"]),
      moveLeft: Object.freeze(["ArrowLeft", "KeyA"]),
      moveRight: Object.freeze(["ArrowRight", "KeyD"]),
      confirm: Object.freeze(["Enter", "Space"]),
      pause: Object.freeze(["Escape", "KeyP"]),
      restart: Object.freeze(["KeyR"]),
      vent: Object.freeze(["KeyV"]),
      toggleAudio: Object.freeze(["KeyB"]),
      startLevelTwo: Object.freeze(["KeyL"]),
      startLevelThree: Object.freeze(["Digit3"]),
      startLevelFour: Object.freeze(["Digit4"]),
      startLevelFive: Object.freeze(["Digit5"]),
      selectNodeOne: Object.freeze(["Digit1"]),
      selectNodeTwo: Object.freeze(["Digit2"]),
      selectNodeThree: Object.freeze(["Digit3"]),
      nextNode: Object.freeze(["Tab"]),
      selectPantographOne: Object.freeze(["Digit1"]),
      selectPantographTwo: Object.freeze(["Digit2"]),
      selectPantographThree: Object.freeze(["Digit3"]),
      nextPantograph: Object.freeze(["Tab"]),
      returnToMenu: Object.freeze(["KeyM"]),
      primaryPointer: Object.freeze(["Mouse0"]),
      secondaryPointer: Object.freeze(["Mouse2"]),
    });

    const POINTER_BINDING_PREFIX = "Mouse";
    const KEY_CODES = new Set(
      Object.values(CONTROL_BINDINGS)
        .flat()
        .filter((binding) => !binding.startsWith(POINTER_BINDING_PREFIX)),
    );

    function isEditableTarget(target) {
      if (!(target instanceof HTMLElement)) {
        return false;
      }

      return (
        target.isContentEditable ||
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT"
      );
    }

    function resolveActions(bindings, keyCodes, pointerButtons) {
      const actions = new Set();

      for (const [action, actionBindings] of Object.entries(bindings)) {
        const isActive = actionBindings.some((binding) => {
          if (binding.startsWith(POINTER_BINDING_PREFIX)) {
            return pointerButtons.has(Number(binding.slice(POINTER_BINDING_PREFIX.length)));
          }

          return keyCodes.has(binding);
        });

        if (isActive) {
          actions.add(action);
        }
      }

      return actions;
    }

    function createInputController(canvas) {
      if (!(canvas instanceof HTMLCanvasElement)) {
        throw new TypeError("An HTML canvas is required for input handling.");
      }

      const keysDown = new Set();
      const keysPressed = new Set();
      const keysReleased = new Set();
      const buttonsDown = new Set();
      const buttonsPressed = new Set();
      const buttonsReleased = new Set();
      const pointer = { x: 0, y: 0, inside: false };

      function updatePointer(event) {
        const bounds = canvas.getBoundingClientRect();
        pointer.x = event.clientX - bounds.left;
        pointer.y = event.clientY - bounds.top;
        pointer.inside =
          event.clientX >= bounds.left &&
          event.clientX < bounds.right &&
          event.clientY >= bounds.top &&
          event.clientY < bounds.bottom;
      }

      function handleKeyDown(event) {
        if (
          !KEY_CODES.has(event.code) ||
          isEditableTarget(event.target) ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey
        ) {
          return;
        }

        event.preventDefault();
        if (!keysDown.has(event.code)) {
          keysPressed.add(event.code);
        }
        keysDown.add(event.code);
      }

      function handleKeyUp(event) {
        if (!KEY_CODES.has(event.code)) {
          return;
        }

        if (keysDown.delete(event.code)) {
          keysReleased.add(event.code);
        }
      }

      function handlePointerMove(event) {
        updatePointer(event);
      }

      function handlePointerDown(event) {
        updatePointer(event);
        if (!buttonsDown.has(event.button)) {
          buttonsPressed.add(event.button);
        }
        buttonsDown.add(event.button);
        canvas.focus();
        event.preventDefault();
      }

      function handlePointerUp(event) {
        updatePointer(event);
        if (buttonsDown.delete(event.button)) {
          buttonsReleased.add(event.button);
        }
      }

      function handlePointerCancel(event) {
        handlePointerUp(event);
        pointer.inside = false;
      }

      function handlePointerLeave() {
        pointer.inside = false;
      }

      function handleFocusLoss() {
        for (const code of keysDown) {
          keysReleased.add(code);
        }
        for (const button of buttonsDown) {
          buttonsReleased.add(button);
        }
        keysDown.clear();
        buttonsDown.clear();
        pointer.inside = false;
      }

      function getSnapshot() {
        return Object.freeze({
          keysDown: new Set(keysDown),
          keysPressed: new Set(keysPressed),
          keysReleased: new Set(keysReleased),
          buttonsDown: new Set(buttonsDown),
          buttonsPressed: new Set(buttonsPressed),
          buttonsReleased: new Set(buttonsReleased),
          pointer: Object.freeze({ ...pointer }),
          actionsDown: resolveActions(CONTROL_BINDINGS, keysDown, buttonsDown),
          actionsPressed: resolveActions(CONTROL_BINDINGS, keysPressed, buttonsPressed),
          actionsReleased: resolveActions(
            CONTROL_BINDINGS,
            keysReleased,
            buttonsReleased,
          ),
        });
      }

      function endFrame() {
        keysPressed.clear();
        keysReleased.clear();
        buttonsPressed.clear();
        buttonsReleased.clear();
      }

      function dispose() {
        window.removeEventListener("keydown", handleKeyDown);
        window.removeEventListener("keyup", handleKeyUp);
        window.removeEventListener("blur", handleFocusLoss);
        canvas.removeEventListener("pointermove", handlePointerMove);
        canvas.removeEventListener("pointerdown", handlePointerDown);
        canvas.removeEventListener("pointerenter", handlePointerMove);
        canvas.removeEventListener("pointerleave", handlePointerLeave);
        canvas.removeEventListener("contextmenu", preventContextMenu);
        window.removeEventListener("pointerup", handlePointerUp);
        window.removeEventListener("pointercancel", handlePointerCancel);
        handleFocusLoss();
        endFrame();
      }

      function preventContextMenu(event) {
        event.preventDefault();
      }

      window.addEventListener("keydown", handleKeyDown);
      window.addEventListener("keyup", handleKeyUp);
      window.addEventListener("blur", handleFocusLoss);
      canvas.addEventListener("pointermove", handlePointerMove);
      canvas.addEventListener("pointerdown", handlePointerDown);
      canvas.addEventListener("pointerenter", handlePointerMove);
      canvas.addEventListener("pointerleave", handlePointerLeave);
      canvas.addEventListener("contextmenu", preventContextMenu);
      window.addEventListener("pointerup", handlePointerUp);
      window.addEventListener("pointercancel", handlePointerCancel);

      return Object.freeze({ getSnapshot, endFrame, dispose });
    }
    return {
      createInputController: createInputController,
      CONTROL_BINDINGS: CONTROL_BINDINGS,
    };
  })();

  modules["pantograph"] = (() => {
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

    function getPantographGeometry(rig, width, height, layout) {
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

    function createPantographRig() {
      return { azimuth: 0, scale: 1 };
    }

    function mapMiniaturePoint(point, sourceOrigin, targetOrigin, scale) {
      return {
        x: targetOrigin.x + (point.x - sourceOrigin.x) * scale,
        y: targetOrigin.y + (point.y - sourceOrigin.y) * scale,
      };
    }

    function updatePantographRig(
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

    function renderPantographRig(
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
    return {
      renderPantographRig: renderPantographRig,
      updatePantographRig: updatePantographRig,
      mapMiniaturePoint: mapMiniaturePoint,
      createPantographRig: createPantographRig,
      getPantographGeometry: getPantographGeometry,
    };
  })();

  modules["sea-chart"] = (() => {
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

    function getChartLayout(width, height) {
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

    function getWallBounds(width, height) {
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

    function renderGiantWall(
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

    function renderSeaChart(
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
    return {
      renderSeaChart: renderSeaChart,
      renderGiantWall: renderGiantWall,
      getWallBounds: getWallBounds,
      getChartLayout: getChartLayout,
    };
  })();

  modules["storms"] = (() => {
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

    function createStormSystem(speedMultiplier = 1) {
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

    function updateStormSystem(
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

    function renderStormSystem(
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
    return {
      renderStormSystem: renderStormSystem,
      updateStormSystem: updateStormSystem,
      createStormSystem: createStormSystem,
    };
  })();

  modules["vent-reserve"] = (() => {
    const SCARCE_VENT_RESERVE_SECONDS = 6;

    function consumeScarceVentReserve(state, isVenting, deltaSeconds) {
      if (
        !state ||
        !Number.isFinite(state.ventReserveSeconds) ||
        state.ventReserveSeconds < 0 ||
        state.ventReserveSeconds > SCARCE_VENT_RESERVE_SECONDS ||
        typeof isVenting !== "boolean" ||
        !Number.isFinite(deltaSeconds) ||
        deltaSeconds < 0
      ) {
        throw new TypeError("Vent reserve updates require valid state and timing.");
      }

      if (!isVenting || deltaSeconds === 0 || state.ventReserveSeconds === 0) {
        return 0;
      }

      const ventingSeconds = Math.min(deltaSeconds, state.ventReserveSeconds);
      state.ventReserveSeconds -= ventingSeconds;
      return ventingSeconds;
    }
    return {
      consumeScarceVentReserve: consumeScarceVentReserve,
      SCARCE_VENT_RESERVE_SECONDS: SCARCE_VENT_RESERVE_SECONDS,
    };
  })();

  modules["blueprint"] = (() => {
    const { mapMiniaturePoint } = modules["pantograph"];

    const FULL_TURN = Math.PI * 2;
    const MIN_POINT_DISTANCE = 3;
    const ACCURACY_SECTORS = 64;
    const RADIAL_TOLERANCE = 0.18;

    function createBlueprintTrace() {
      return {
        strokes: [],
        activeStroke: null,
        wasBlocked: false,
      };
    }

    function clearBlueprintTrace(trace) {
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

    function updateBlueprintTrace(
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

    function evaluateTraceAccuracy(trace, wallBounds, radius) {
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

    function renderWallTrace(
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

    function renderBlueprintTrace(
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
    return {
      renderBlueprintTrace: renderBlueprintTrace,
      renderWallTrace: renderWallTrace,
      evaluateTraceAccuracy: evaluateTraceAccuracy,
      updateBlueprintTrace: updateBlueprintTrace,
      clearBlueprintTrace: clearBlueprintTrace,
      createBlueprintTrace: createBlueprintTrace,
    };
  })();

  modules["pressure"] = (() => {
    const FULL_TURN = Math.PI * 2;
    const PRESSURE_CAPACITY = 100;
    const PRESSURE_SAFE_LIMIT = 70;
    const PRESSURE_REDLINE = 90;

    const ROTATION_COST_PER_RADIAN = 2.4;
    const SCALE_COST_PER_UNIT = 20;
    const TRACING_COST_PER_SECOND = 2.5;
    const VENTING_RATE_PER_SECOND = 30;

    function createPressureSystem() {
      return { value: 0, isVenting: false };
    }

    function updatePressure(
      pressureSystem,
      {
        azimuthChange,
        scaleChange,
        isTracing,
        isVenting,
        deltaSeconds,
        ventingSeconds = deltaSeconds,
      },
    ) {
      if (
        !pressureSystem ||
        !Number.isFinite(pressureSystem.value) ||
        !Number.isFinite(azimuthChange) ||
        !Number.isFinite(scaleChange) ||
        !Number.isFinite(deltaSeconds) ||
        deltaSeconds < 0 ||
        !Number.isFinite(ventingSeconds) ||
        ventingSeconds < 0 ||
        ventingSeconds > deltaSeconds ||
        typeof isTracing !== "boolean" ||
        typeof isVenting !== "boolean"
      ) {
        throw new TypeError("Pressure updates require valid state and action values.");
      }

      const actionPressure =
        Math.abs(azimuthChange) * ROTATION_COST_PER_RADIAN +
        Math.abs(scaleChange) * SCALE_COST_PER_UNIT +
        (isTracing ? TRACING_COST_PER_SECOND * deltaSeconds : 0);

      const pressureBeforeVenting = Math.max(
        0,
        pressureSystem.value + actionPressure,
      );
      const effectiveVentingSeconds = isVenting
        ? Math.min(
            ventingSeconds,
            pressureBeforeVenting / VENTING_RATE_PER_SECOND,
          )
        : 0;
      const ventedPressure =
        VENTING_RATE_PER_SECOND * effectiveVentingSeconds;
      pressureSystem.value = Math.min(
        PRESSURE_CAPACITY,
        Math.max(0, pressureBeforeVenting - ventedPressure),
      );
      pressureSystem.isVenting = effectiveVentingSeconds > 0;
      return effectiveVentingSeconds;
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

    function renderPressureGauge(context, pressureSystem, width, height) {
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
    return {
      renderPressureGauge: renderPressureGauge,
      updatePressure: updatePressure,
      createPressureSystem: createPressureSystem,
      PRESSURE_REDLINE: PRESSURE_REDLINE,
      PRESSURE_SAFE_LIMIT: PRESSURE_SAFE_LIMIT,
    };
  })();

  modules["level-one"] = (() => {
    const { GAME_STATES } = modules["game-state"];

    const LEVEL_ONE_ACCURACY_GOAL = 40;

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

    function createLevelOneProgress() {
      return {
        tutorialStep: 0,
        rotationPractice: 0,
        scalePractice: 0,
        accuracy: 0,
        completed: false,
      };
    }

    function updateLevelOneProgress(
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

    function drawTutorial(context, progress, width, height, fontSize) {
      const panelWidth = Math.min(width - 24, 460);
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

    function renderLevelOne(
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

      if (screen === GAME_STATES.PLAYING) {
        drawTutorial(context, progress, width, height, fontSize);
      }
    }
    return {
      renderLevelOne: renderLevelOne,
      updateLevelOneProgress: updateLevelOneProgress,
      createLevelOneProgress: createLevelOneProgress,
      LEVEL_ONE_ACCURACY_GOAL: LEVEL_ONE_ACCURACY_GOAL,
    };
  })();

  modules["level-two"] = (() => {
    const { GAME_STATES } = modules["game-state"];
    const { createBlueprintTrace, evaluateTraceAccuracy, renderBlueprintTrace, renderWallTrace, updateBlueprintTrace } = modules["blueprint"];
    const { createPantographRig, getPantographGeometry, mapMiniaturePoint, renderPantographRig, updatePantographRig } = modules["pantograph"];
    const { getChartLayout, renderGiantWall } = modules["sea-chart"];
    const { createStormSystem, renderStormSystem, updateStormSystem } = modules["storms"];

    const LEVEL_TWO_NODE_COUNT = 3;
    const LEVEL_TWO_ACCURACY_GOAL = 40;

    const NODE_SELECTION_ACTIONS = Object.freeze([
      "selectNodeOne",
      "selectNodeTwo",
      "selectNodeThree",
    ]);

    function createLevelTwoState(stormSpeedMultiplier = 1) {
      return {
        activeNodeIndex: 0,
        nodes: Array.from({ length: LEVEL_TWO_NODE_COUNT }, () => ({
          rig: createPantographRig(),
          trace: createBlueprintTrace(),
          stormSystem: createStormSystem(stormSpeedMultiplier),
          accuracy: 0,
          completed: false,
          completionEffectSeconds: 0,
        })),
        completed: false,
      };
    }

    function getLevelTwoNodeLayout(nodeIndex, width, height) {
      if (
        !Number.isInteger(nodeIndex) ||
        nodeIndex < 0 ||
        nodeIndex >= LEVEL_TWO_NODE_COUNT ||
        width <= 0 ||
        height <= 0
      ) {
        throw new TypeError("Level 2 node layouts require a valid node and canvas.");
      }

      const chart = getChartLayout(width, height);
      const shortViewport = height < 400;
      const armLength =
        Math.min(width, height) * (shortViewport ? 0.055 : 0.075);
      const baseTopInset =
        width < 520 ? Math.min(40, chart.chartHeight * 0.12) : 0;
      const statusFontSize = Math.max(8, Math.min(11, width * 0.014));
      const statusBottom = 54 + statusFontSize * 4.1 + 12;
      const firstCenterWithoutInset =
        chart.chartY + chart.chartHeight / (LEVEL_TWO_NODE_COUNT * 2);
      const requiredTopInset = shortViewport
        ? Math.max(
            0,
            ((statusBottom + armLength + 12 - firstCenterWithoutInset) *
              LEVEL_TWO_NODE_COUNT) /
              (LEVEL_TWO_NODE_COUNT - 0.5),
          )
        : 0;
      const topInset = Math.min(
        chart.chartHeight * 0.6,
        Math.max(baseTopInset, requiredTopInset),
      );
      const rowHeight =
        (chart.chartHeight - topInset) / LEVEL_TWO_NODE_COUNT;
      const centerY =
        chart.chartY + topInset + rowHeight * (nodeIndex + 0.5);
      const wallWidth = chart.chartWidth * 0.25;
      const wallHeight = Math.min(rowHeight * 0.46, wallWidth * 0.54);
      const wallX = chart.chartX + chart.chartWidth * 0.68;
      const wallY = centerY - wallHeight / 2;
      const wallBounds = {
        x: wallX,
        y: wallY,
        width: wallWidth,
        height: wallHeight,
        origin: {
          x: wallX + wallWidth / 2,
          y: centerY,
        },
      };

      return {
        pivot: {
          x: chart.chartX + chart.chartWidth * 0.4,
          y: centerY,
        },
        armLength,
        wallBounds,
      };
    }

    function findNextIncompleteNode(state, startIndex) {
      for (let offset = 1; offset <= state.nodes.length; offset += 1) {
        const index = (startIndex + offset) % state.nodes.length;
        if (!state.nodes[index].completed) {
          return index;
        }
      }

      return startIndex;
    }

    function selectNodeFromInput(state, input, width, height) {
      for (const [index, action] of NODE_SELECTION_ACTIONS.entries()) {
        if (input.actionsPressed.has(action) && !state.nodes[index].completed) {
          state.activeNodeIndex = index;
          return;
        }
      }

      if (input.actionsPressed.has("nextNode")) {
        state.activeNodeIndex = findNextIncompleteNode(
          state,
          state.activeNodeIndex,
        );
        return;
      }

      if (!input.buttonsPressed.has(0)) {
        return;
      }

      let closestIndex = -1;
      let closestDistance = Infinity;
      for (let index = 0; index < state.nodes.length; index += 1) {
        if (state.nodes[index].completed) {
          continue;
        }

        const layout = getLevelTwoNodeLayout(index, width, height);
        const distance = Math.hypot(
          input.pointer.x - layout.pivot.x,
          input.pointer.y - layout.pivot.y,
        );
        if (distance <= layout.armLength * 1.35 && distance < closestDistance) {
          closestIndex = index;
          closestDistance = distance;
        }
      }

      if (closestIndex >= 0) {
        state.activeNodeIndex = closestIndex;
      }
    }

    function updateLevelTwoRig(state, input, deltaSeconds, width, height) {
      selectNodeFromInput(state, input, width, height);
      const node = state.nodes[state.activeNodeIndex];

      if (node.completed) {
        return { azimuthChange: 0, scaleChange: 0 };
      }

      const layout = getLevelTwoNodeLayout(
        state.activeNodeIndex,
        width,
        height,
      );
      const previousAzimuth = node.rig.azimuth;
      const previousScale = node.rig.scale;
      updatePantographRig(
        node.rig,
        input,
        deltaSeconds,
        width,
        height,
        layout,
      );
      const azimuthDifference = node.rig.azimuth - previousAzimuth;

      return {
        azimuthChange: Math.atan2(
          Math.sin(azimuthDifference),
          Math.cos(azimuthDifference),
        ),
        scaleChange: node.rig.scale - previousScale,
      };
    }

    function updateLevelTwo(state, input, deltaSeconds, width, height) {
      if (state.completed) {
        return;
      }

      const activeNodeIndex = state.activeNodeIndex;

      for (const [index, node] of state.nodes.entries()) {
        node.completionEffectSeconds = Math.max(
          0,
          node.completionEffectSeconds - deltaSeconds,
        );
        const layout = getLevelTwoNodeLayout(index, width, height);
        const geometry = getPantographGeometry(
          node.rig,
          width,
          height,
          layout,
        );
        const outputPoint = mapMiniaturePoint(
          geometry.needle,
          geometry.pivot,
          layout.wallBounds.origin,
          node.rig.scale,
        );

        updateStormSystem(
          node.stormSystem,
          deltaSeconds,
          width,
          height,
          geometry.pivot,
          geometry.armLength,
          layout.wallBounds,
          geometry.needle,
          outputPoint,
          0.65,
        );

        if (index !== activeNodeIndex || node.completed) {
          continue;
        }

        updateBlueprintTrace(
          node.trace,
          input,
          geometry.needle,
          geometry.pivot,
          geometry.armLength,
          node.rig.scale,
          node.stormSystem.blocked,
        );
        node.accuracy = evaluateTraceAccuracy(
          node.trace,
          layout.wallBounds,
          geometry.armLength,
        ).accuracy;
        if (node.accuracy >= LEVEL_TWO_ACCURACY_GOAL) {
          node.completed = true;
          node.trace.activeStroke = null;
          node.completionEffectSeconds = 0.72;
        }
      }

      if (state.nodes[activeNodeIndex].completed) {
        if (state.nodes.every((node) => node.completed)) {
          state.completed = true;
        } else {
          state.activeNodeIndex = findNextIncompleteNode(state, activeNodeIndex);
        }
      }
    }

    function drawNodeLinks(context, state, width, height) {
      context.save();
      context.strokeStyle = "rgba(151, 117, 61, 0.82)";
      context.lineWidth = 2;
      context.setLineDash([5, 5]);

      for (let index = 0; index < state.nodes.length - 1; index += 1) {
        const current = getLevelTwoNodeLayout(index, width, height).wallBounds;
        const next = getLevelTwoNodeLayout(index + 1, width, height).wallBounds;
        context.beginPath();
        context.moveTo(
          current.origin.x,
          current.y + current.height,
        );
        context.lineTo(next.origin.x, next.y);
        context.stroke();
      }

      context.restore();
    }

    function drawNodeCompletionEffect(context, node, origin) {
      if (node.completionEffectSeconds <= 0) {
        return;
      }

      const progress = 1 - node.completionEffectSeconds / 0.72;
      const radius = 8 + progress * 34;
      context.save();
      context.globalAlpha = 1 - progress;
      context.shadowColor = "#f3d37e";
      context.shadowBlur = 12 * (1 - progress);
      context.strokeStyle = "#f0d48d";
      context.lineWidth = 2;
      context.beginPath();
      context.arc(origin.x, origin.y, radius, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      for (let ray = 0; ray < 8; ray += 1) {
        const angle = (ray * Math.PI) / 4;
        context.moveTo(
          origin.x + Math.cos(angle) * radius * 0.48,
          origin.y + Math.sin(angle) * radius * 0.48,
        );
        context.lineTo(
          origin.x + Math.cos(angle) * (radius + 7),
          origin.y + Math.sin(angle) * (radius + 7),
        );
      }
      context.stroke();
      context.restore();
    }

    function drawLevelTwoStatus(context, state, screen, width, height) {
      const levelNumber = state.levelNumber || 2;
      const hasVentReserve = Number.isFinite(state.ventReserveSeconds);
      const compact = width < 520;
      const fontSize = Math.max(8, Math.min(11, width * 0.014));
      const panelWidth = Math.min(
        width - 24,
        compact ? Math.max(160, width * 0.54) : 340,
      );
      const panelHeight = fontSize * 4.1 + 12;
      const panelX = 12;
      const panelY = 54;
      const node = state.nodes[state.activeNodeIndex];
      const stormMessage = node.stormSystem.blocked
        ? "ROUTE BLOCKED - TURN NEEDLE"
        : node.stormSystem.warning
          ? "STORM NEAR - REPOSITION"
          : compact
            ? "1-3 / CLICK | TAB | V | P PAUSE"
            : "1-3 / CLICK SWITCH | TAB NEXT | V VENT | P PAUSE";

      context.save();
      context.fillStyle = "rgba(244, 233, 204, 0.95)";
      context.fillRect(panelX, panelY, panelWidth, panelHeight);
      context.strokeStyle = node.stormSystem.blocked ? "#8f4338" : "#836b45";
      context.lineWidth = 1.5;
      context.strokeRect(panelX, panelY, panelWidth, panelHeight);
      context.textAlign = "left";
      context.textBaseline = "middle";
      context.fillStyle = "#8f4338";
      context.font = `bold ${fontSize}px Georgia, serif`;

      if (screen === GAME_STATES.LEVEL_COMPLETE) {
        context.fillText(
          levelNumber === 4
            ? "SUPPLY ROUTE CHARTED - ALL THREE NODES COMPLETE"
            : "NETWORK CHARTED - ALL THREE NODES COMPLETE",
          panelX + 9,
          panelY + fontSize * 1.15,
          panelWidth - 18,
        );
        context.fillStyle = "#514733";
        context.fillText(
          levelNumber === 4
            ? "Press R to replay the scarce supply route."
            : "Press R to replay the storm route.",
          panelX + 9,
          panelY + fontSize * 2.7,
          panelWidth - 18,
        );
        context.restore();
        return;
      }

      context.fillText(
        `LEVEL ${levelNumber} - NODE ${state.activeNodeIndex + 1} OF ${state.nodes.length}`,
        panelX + 9,
        panelY + fontSize * 1.1,
        panelWidth - 18,
      );
      context.fillStyle = "#514733";
      context.fillText(
        `Coverage ${node.accuracy}% / ${LEVEL_TWO_ACCURACY_GOAL}%${
          hasVentReserve ? ` | VENT ${state.ventReserveSeconds.toFixed(1)}s` : ""
        }`,
        panelX + 9,
        panelY + fontSize * 2.35,
        panelWidth - 18,
      );
      context.fillStyle = node.stormSystem.blocked ? "#8f4338" : "#514733";
      context.fillText(
        stormMessage,
        panelX + 9,
        panelY + fontSize * 3.6,
        panelWidth - 18,
      );

      const markerY = panelY + panelHeight - 8;
      const markerWidth = Math.min(18, (panelWidth - 28) / state.nodes.length);
      const markerGap = 5;
      const markersWidth =
        markerWidth * state.nodes.length + markerGap * (state.nodes.length - 1);
      const markerStartX = panelX + panelWidth - markersWidth - 10;

      state.nodes.forEach((entry, index) => {
        context.beginPath();
        context.arc(
          markerStartX + index * (markerWidth + markerGap) + markerWidth / 2,
          markerY,
          3,
          0,
          Math.PI * 2,
        );
        context.fillStyle = entry.completed
          ? "#557b62"
          : index === state.activeNodeIndex
            ? "#8f4338"
            : "#b7a982";
        context.fill();
      });
      context.restore();
    }

    function renderLevelTwo(
      context,
      state,
      screen,
      width,
      height,
      elapsedSeconds,
    ) {
      if (width <= 0 || height <= 0) {
        return;
      }

      const labelSize = Math.max(8, Math.min(11, width * 0.012));
      drawNodeLinks(context, state, width, height);

      for (const [index, node] of state.nodes.entries()) {
        const layout = getLevelTwoNodeLayout(index, width, height);
        const geometry = getPantographGeometry(
          node.rig,
          width,
          height,
          layout,
        );
        renderGiantWall(
          context,
          layout.wallBounds,
          labelSize,
          state.levelNumber === 4
            ? `SCARCE SUPPLY NODE ${index + 1}`
            : `LINKED NODE ${index + 1}`,
        );
        context.save();
        context.beginPath();
        context.arc(
          geometry.pivot.x,
          geometry.pivot.y,
          geometry.armLength + 5,
          0,
          Math.PI * 2,
        );
        context.setLineDash(index === state.activeNodeIndex ? [4, 3] : [2, 5]);
        context.strokeStyle = node.completed
          ? "rgba(85, 123, 98, 0.9)"
          : index === state.activeNodeIndex
            ? "rgba(143, 67, 56, 0.9)"
            : "rgba(131, 107, 69, 0.6)";
        context.lineWidth = index === state.activeNodeIndex ? 1.8 : 1;
        context.stroke();
        context.restore();
        renderWallTrace(
          context,
          node.trace,
          layout.wallBounds,
          geometry.armLength,
          width,
          height,
        );
        renderBlueprintTrace(
          context,
          node.trace,
          geometry.pivot,
          geometry.armLength,
          width,
          height,
        );
        renderPantographRig(
          context,
          node.rig,
          width,
          height,
          elapsedSeconds,
          layout.wallBounds,
          layout,
        );
        renderStormSystem(
          context,
          node.stormSystem,
          width,
          height,
          false,
        );
        drawNodeCompletionEffect(context, node, layout.wallBounds.origin);
      }

      drawLevelTwoStatus(context, state, screen, width, height);
    }
    return {
      renderLevelTwo: renderLevelTwo,
      updateLevelTwo: updateLevelTwo,
      updateLevelTwoRig: updateLevelTwoRig,
      getLevelTwoNodeLayout: getLevelTwoNodeLayout,
      createLevelTwoState: createLevelTwoState,
      LEVEL_TWO_ACCURACY_GOAL: LEVEL_TWO_ACCURACY_GOAL,
      LEVEL_TWO_NODE_COUNT: LEVEL_TWO_NODE_COUNT,
    };
  })();

  modules["level-three"] = (() => {
    const { GAME_STATES } = modules["game-state"];
    const { createBlueprintTrace, evaluateTraceAccuracy, renderBlueprintTrace, renderWallTrace, updateBlueprintTrace } = modules["blueprint"];
    const { createPantographRig, getPantographGeometry, renderPantographRig, updatePantographRig } = modules["pantograph"];
    const { getChartLayout, renderGiantWall } = modules["sea-chart"];

    const LEVEL_THREE_PANTOGRAPH_COUNT = 3;
    const LEVEL_THREE_ACCURACY_GOAL = 40;

    const PANTOGRAPH_ROW_POSITIONS = Object.freeze([0.32, 0.6, 0.88]);
    const PANTOGRAPH_SELECTION_ACTIONS = Object.freeze([
      "selectPantographOne",
      "selectPantographTwo",
      "selectPantographThree",
    ]);

    function createLevelThreeState() {
      return {
        activePantographIndex: 0,
        pantographs: Array.from(
          { length: LEVEL_THREE_PANTOGRAPH_COUNT },
          () => ({
            rig: createPantographRig(),
            trace: createBlueprintTrace(),
            accuracy: 0,
            completed: false,
            completionEffectSeconds: 0,
          }),
        ),
        completed: false,
      };
    }

    function getLevelThreePantographLayout(index, width, height) {
      if (
        !Number.isInteger(index) ||
        index < 0 ||
        index >= LEVEL_THREE_PANTOGRAPH_COUNT ||
        width <= 0 ||
        height <= 0
      ) {
        throw new TypeError("Level 3 layouts require a valid rig and canvas.");
      }

      const chart = getChartLayout(width, height);
      const laneHeight = chart.chartHeight / LEVEL_THREE_PANTOGRAPH_COUNT;
      const centerY = chart.chartY + chart.chartHeight * PANTOGRAPH_ROW_POSITIONS[index];
      const armLength =
        Math.min(width, height) * (height < 400 ? 0.055 : 0.075);
      const wallWidth = chart.chartWidth * 0.25;
      const wallHeight = Math.min(laneHeight * 0.46, wallWidth * 0.54);
      const wallX = chart.chartX + chart.chartWidth * 0.68;
      const wallY = centerY - wallHeight / 2;
      const wallBounds = {
        x: wallX,
        y: wallY,
        width: wallWidth,
        height: wallHeight,
        origin: {
          x: wallX + wallWidth / 2,
          y: centerY,
        },
      };

      return {
        pivot: {
          x: chart.chartX + chart.chartWidth * 0.4,
          y: centerY,
        },
        armLength,
        wallBounds,
      };
    }

    function findNextIncompletePantograph(state, startIndex) {
      for (let offset = 1; offset <= state.pantographs.length; offset += 1) {
        const index = (startIndex + offset) % state.pantographs.length;
        if (!state.pantographs[index].completed) {
          return index;
        }
      }

      return startIndex;
    }

    function selectPantographFromInput(state, input, width, height) {
      for (const [index, action] of PANTOGRAPH_SELECTION_ACTIONS.entries()) {
        if (
          input.actionsPressed.has(action) &&
          !state.pantographs[index].completed
        ) {
          state.activePantographIndex = index;
          return;
        }
      }

      if (input.actionsPressed.has("nextPantograph")) {
        state.activePantographIndex = findNextIncompletePantograph(
          state,
          state.activePantographIndex,
        );
        return;
      }

      if (!input.buttonsPressed.has(0)) {
        return;
      }

      let closestIndex = -1;
      let closestDistance = Infinity;
      for (let index = 0; index < state.pantographs.length; index += 1) {
        if (state.pantographs[index].completed) {
          continue;
        }

        const layout = getLevelThreePantographLayout(index, width, height);
        const distance = Math.hypot(
          input.pointer.x - layout.pivot.x,
          input.pointer.y - layout.pivot.y,
        );
        if (distance <= layout.armLength * 1.35 && distance < closestDistance) {
          closestIndex = index;
          closestDistance = distance;
        }
      }

      if (closestIndex >= 0) {
        state.activePantographIndex = closestIndex;
      }
    }

    function updateLevelThreeRig(state, input, deltaSeconds, width, height) {
      selectPantographFromInput(state, input, width, height);
      const activePantograph = state.pantographs[state.activePantographIndex];

      if (activePantograph.completed) {
        return { azimuthChange: 0, scaleChange: 0 };
      }

      const layout = getLevelThreePantographLayout(
        state.activePantographIndex,
        width,
        height,
      );
      const previousAzimuth = activePantograph.rig.azimuth;
      const previousScale = activePantograph.rig.scale;
      updatePantographRig(
        activePantograph.rig,
        input,
        deltaSeconds,
        width,
        height,
        layout,
      );
      const azimuthDifference =
        activePantograph.rig.azimuth - previousAzimuth;

      return {
        azimuthChange: Math.atan2(
          Math.sin(azimuthDifference),
          Math.cos(azimuthDifference),
        ),
        scaleChange: activePantograph.rig.scale - previousScale,
      };
    }

    function updateLevelThree(state, input, deltaSeconds, width, height) {
      if (state.completed) {
        return false;
      }

      for (const pantograph of state.pantographs) {
        pantograph.completionEffectSeconds = Math.max(
          0,
          pantograph.completionEffectSeconds - deltaSeconds,
        );
      }

      const activeIndex = state.activePantographIndex;
      const activePantograph = state.pantographs[activeIndex];
      if (activePantograph.completed) {
        return false;
      }

      const layout = getLevelThreePantographLayout(activeIndex, width, height);
      const geometry = getPantographGeometry(
        activePantograph.rig,
        width,
        height,
        layout,
      );
      updateBlueprintTrace(
        activePantograph.trace,
        input,
        geometry.needle,
        geometry.pivot,
        geometry.armLength,
        activePantograph.rig.scale,
      );
      activePantograph.accuracy = evaluateTraceAccuracy(
        activePantograph.trace,
        layout.wallBounds,
        geometry.armLength,
      ).accuracy;

      if (activePantograph.accuracy < LEVEL_THREE_ACCURACY_GOAL) {
        return false;
      }

      activePantograph.completed = true;
      activePantograph.trace.activeStroke = null;
      activePantograph.completionEffectSeconds = 0.72;
      state.completed = state.pantographs.every(
        (pantograph) => pantograph.completed,
      );
      if (!state.completed) {
        state.activePantographIndex = findNextIncompletePantograph(
          state,
          activeIndex,
        );
      }
      return true;
    }

    function drawCompletionEffect(context, pantograph, origin) {
      if (pantograph.completionEffectSeconds <= 0) {
        return;
      }

      const progress = 1 - pantograph.completionEffectSeconds / 0.72;
      const radius = 8 + progress * 34;
      context.save();
      context.globalAlpha = 1 - progress;
      context.shadowColor = "#f3d37e";
      context.shadowBlur = 12 * (1 - progress);
      context.strokeStyle = "#f0d48d";
      context.lineWidth = 2;
      context.beginPath();
      context.arc(origin.x, origin.y, radius, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    }

    function drawLevelThreeStatus(context, state, screen, width) {
      const compact = width < 520;
      const fontSize = Math.max(8, Math.min(11, width * 0.014));
      const panelWidth = Math.min(
        width - 24,
        compact ? Math.max(160, width * 0.58) : 360,
      );
      const panelHeight = fontSize * 4.1 + 12;
      const panelX = 12;
      const panelY = 54;
      const pantograph = state.pantographs[state.activePantographIndex];
      const contextLine = compact
        ? "1-3 / TAB SWITCH | V VENT | P PAUSE"
        : "1-3 OR CLICK SELECT | TAB NEXT | V VENT | P PAUSE";
      const statusTitle =
        screen === GAME_STATES.LEVEL_COMPLETE
          ? "ALL THREE PANTOGRAPHS - ROUTE CHARTED"
          : `LEVEL 3 - PANTOGRAPH ${state.activePantographIndex + 1} OF ${state.pantographs.length}`;
      const statusDetail =
        screen === GAME_STATES.LEVEL_COMPLETE
          ? "Press R to replay the multi-rig passage."
          : `Coverage ${pantograph.accuracy}% / ${LEVEL_THREE_ACCURACY_GOAL}%`;

      context.save();
      context.fillStyle = "rgba(244, 233, 204, 0.95)";
      context.fillRect(panelX, panelY, panelWidth, panelHeight);
      context.strokeStyle = "#836b45";
      context.lineWidth = 1.5;
      context.strokeRect(panelX, panelY, panelWidth, panelHeight);
      context.textAlign = "left";
      context.textBaseline = "middle";
      context.fillStyle = "#8f4338";
      context.font = `bold ${fontSize}px Georgia, serif`;
      context.fillText(
        statusTitle,
        panelX + 9,
        panelY + fontSize * 1.1,
        panelWidth - 18,
      );
      context.fillStyle = "#514733";
      context.font = `${fontSize}px Georgia, serif`;
      context.fillText(
        statusDetail,
        panelX + 9,
        panelY + fontSize * 2.35,
        panelWidth - 18,
      );
      if (screen === GAME_STATES.PLAYING) {
        context.fillText(
          contextLine,
          panelX + 9,
          panelY + fontSize * 3.6,
          panelWidth - 18,
        );
      }

      const markerY = panelY + panelHeight - 8;
      const markerGap = 5;
      const markerWidth = Math.min(
        18,
        (panelWidth - 28) / state.pantographs.length,
      );
      const markersWidth =
        markerWidth * state.pantographs.length +
        markerGap * (state.pantographs.length - 1);
      const markerStartX = panelX + panelWidth - markersWidth - 10;

      state.pantographs.forEach((entry, index) => {
        context.beginPath();
        context.arc(
          markerStartX + index * (markerWidth + markerGap) + markerWidth / 2,
          markerY,
          3,
          0,
          Math.PI * 2,
        );
        context.fillStyle = entry.completed
          ? "#557b62"
          : index === state.activePantographIndex
            ? "#8f4338"
            : "#b7a982";
        context.fill();
      });
      context.restore();
    }

    function renderLevelThree(
      context,
      state,
      screen,
      width,
      height,
      elapsedSeconds,
    ) {
      if (width <= 0 || height <= 0) {
        return;
      }

      const labelSize = Math.max(8, Math.min(11, width * 0.012));
      for (const [index, pantograph] of state.pantographs.entries()) {
        const layout = getLevelThreePantographLayout(index, width, height);
        const geometry = getPantographGeometry(
          pantograph.rig,
          width,
          height,
          layout,
        );
        renderGiantWall(
          context,
          layout.wallBounds,
          labelSize,
          `PANTOGRAPH ${index + 1} WALL`,
        );
        context.save();
        context.beginPath();
        context.arc(
          geometry.pivot.x,
          geometry.pivot.y,
          geometry.armLength + 5,
          0,
          Math.PI * 2,
        );
        context.setLineDash(index === state.activePantographIndex ? [4, 3] : [2, 5]);
        context.strokeStyle = pantograph.completed
          ? "rgba(85, 123, 98, 0.9)"
          : index === state.activePantographIndex
            ? "rgba(143, 67, 56, 0.9)"
            : "rgba(131, 107, 69, 0.6)";
        context.lineWidth = index === state.activePantographIndex ? 1.8 : 1;
        context.stroke();
        context.restore();
        renderWallTrace(
          context,
          pantograph.trace,
          layout.wallBounds,
          geometry.armLength,
          width,
          height,
        );
        renderBlueprintTrace(
          context,
          pantograph.trace,
          geometry.pivot,
          geometry.armLength,
          width,
          height,
          { showLabels: false },
        );
        renderPantographRig(
          context,
          pantograph.rig,
          width,
          height,
          elapsedSeconds,
          layout.wallBounds,
          layout,
        );
        drawCompletionEffect(context, pantograph, layout.wallBounds.origin);
      }

      drawLevelThreeStatus(context, state, screen, width);
    }
    return {
      renderLevelThree: renderLevelThree,
      updateLevelThree: updateLevelThree,
      updateLevelThreeRig: updateLevelThreeRig,
      getLevelThreePantographLayout: getLevelThreePantographLayout,
      createLevelThreeState: createLevelThreeState,
      LEVEL_THREE_ACCURACY_GOAL: LEVEL_THREE_ACCURACY_GOAL,
      LEVEL_THREE_PANTOGRAPH_COUNT: LEVEL_THREE_PANTOGRAPH_COUNT,
    };
  })();

  modules["level-four"] = (() => {
    const { createLevelTwoState } = modules["level-two"];
    const { consumeScarceVentReserve, SCARCE_VENT_RESERVE_SECONDS } = modules["vent-reserve"];

    const LEVEL_FOUR_STORM_SPEED_MULTIPLIER = 2;
    const LEVEL_FOUR_VENT_RESERVE_SECONDS =
      SCARCE_VENT_RESERVE_SECONDS;


    function createLevelFourState() {
      return {
        ...createLevelTwoState(LEVEL_FOUR_STORM_SPEED_MULTIPLIER),
        levelNumber: 4,
        ventReserveSeconds: LEVEL_FOUR_VENT_RESERVE_SECONDS,
      };
    }
    return {
      createLevelFourState: createLevelFourState,
      LEVEL_FOUR_VENT_RESERVE_SECONDS: LEVEL_FOUR_VENT_RESERVE_SECONDS,
      LEVEL_FOUR_STORM_SPEED_MULTIPLIER: LEVEL_FOUR_STORM_SPEED_MULTIPLIER,
      consumeLevelFourVentReserve: consumeScarceVentReserve,
    };
  })();

  modules["level-five"] = (() => {
    const { GAME_STATES } = modules["game-state"];
    const { createLevelThreeState, getLevelThreePantographLayout, LEVEL_THREE_ACCURACY_GOAL, updateLevelThreeRig } = modules["level-three"];
    const { evaluateTraceAccuracy, renderBlueprintTrace, renderWallTrace, updateBlueprintTrace } = modules["blueprint"];
    const { getPantographGeometry, mapMiniaturePoint, renderPantographRig } = modules["pantograph"];
    const { renderGiantWall } = modules["sea-chart"];
    const { createStormSystem, renderStormSystem, updateStormSystem } = modules["storms"];
    const { SCARCE_VENT_RESERVE_SECONDS } = modules["vent-reserve"];

    const LEVEL_FIVE_PANTOGRAPH_COUNT = 3;
    const LEVEL_FIVE_STORM_SPEED_MULTIPLIER = 2;
    const LEVEL_FIVE_VENT_RESERVE_SECONDS =
      SCARCE_VENT_RESERVE_SECONDS;

    function createLevelFiveState() {
      const state = createLevelThreeState();

      for (const pantograph of state.pantographs) {
        pantograph.stormSystem = createStormSystem(
          LEVEL_FIVE_STORM_SPEED_MULTIPLIER,
        );
      }

      return {
        ...state,
        levelNumber: 5,
        ventReserveSeconds: LEVEL_FIVE_VENT_RESERVE_SECONDS,
      };
    }

    function updateLevelFive(state, input, deltaSeconds, width, height) {
      if (state.completed) {
        return false;
      }

      for (const [index, pantograph] of state.pantographs.entries()) {
        pantograph.completionEffectSeconds = Math.max(
          0,
          pantograph.completionEffectSeconds - deltaSeconds,
        );

        const layout = getLevelThreePantographLayout(index, width, height);
        const geometry = getPantographGeometry(
          pantograph.rig,
          width,
          height,
          layout,
        );
        const outputPoint = mapMiniaturePoint(
          geometry.needle,
          geometry.pivot,
          layout.wallBounds.origin,
          pantograph.rig.scale,
        );

        updateStormSystem(
          pantograph.stormSystem,
          deltaSeconds,
          width,
          height,
          geometry.pivot,
          geometry.armLength,
          layout.wallBounds,
          geometry.needle,
          outputPoint,
          0.65,
        );
      }

      const activeIndex = state.activePantographIndex;
      const activePantograph = state.pantographs[activeIndex];
      if (activePantograph.completed) {
        return false;
      }

      const layout = getLevelThreePantographLayout(activeIndex, width, height);
      const geometry = getPantographGeometry(
        activePantograph.rig,
        width,
        height,
        layout,
      );
      updateBlueprintTrace(
        activePantograph.trace,
        input,
        geometry.needle,
        geometry.pivot,
        geometry.armLength,
        activePantograph.rig.scale,
        activePantograph.stormSystem.blocked,
      );
      activePantograph.accuracy = evaluateTraceAccuracy(
        activePantograph.trace,
        layout.wallBounds,
        geometry.armLength,
      ).accuracy;

      if (activePantograph.accuracy < LEVEL_THREE_ACCURACY_GOAL) {
        return false;
      }

      activePantograph.completed = true;
      activePantograph.trace.activeStroke = null;
      activePantograph.completionEffectSeconds = 0.72;
      state.completed = state.pantographs.every(
        (pantograph) => pantograph.completed,
      );
      if (!state.completed) {
        const nextIndex = state.pantographs.findIndex(
          (pantograph, index) => index > activeIndex && !pantograph.completed,
        );
        state.activePantographIndex =
          nextIndex >= 0
            ? nextIndex
            : state.pantographs.findIndex((pantograph) => !pantograph.completed);
      }
      return true;
    }

    function drawCompletionEffect(context, pantograph, origin) {
      if (pantograph.completionEffectSeconds <= 0) {
        return;
      }

      const progress = 1 - pantograph.completionEffectSeconds / 0.72;
      const radius = 8 + progress * 34;
      context.save();
      context.globalAlpha = 1 - progress;
      context.shadowColor = "#f3d37e";
      context.shadowBlur = 12 * (1 - progress);
      context.strokeStyle = "#f0d48d";
      context.lineWidth = 2;
      context.beginPath();
      context.arc(origin.x, origin.y, radius, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    }

    function drawLevelFiveStatus(context, state, screen, width) {
      const compact = width < 520;
      const fontSize = Math.max(8, Math.min(11, width * 0.014));
      const panelWidth = Math.min(
        width - 24,
        compact ? Math.max(160, width * 0.6) : 380,
      );
      const panelHeight = fontSize * 4.1 + 12;
      const panelX = 12;
      const panelY = 54;
      const pantograph = state.pantographs[state.activePantographIndex];
      const storm = pantograph.stormSystem;
      const isComplete = [
        GAME_STATES.LEVEL_COMPLETE,
        GAME_STATES.GAME_COMPLETE,
      ].includes(screen);
      const title =
        screen === GAME_STATES.GAME_COMPLETE
          ? "FIVE-LEVEL ATLAS COMPLETE"
          : isComplete
            ? "FINAL STORM ROUTE CHARTED"
            : `LEVEL 5 - RIG ${state.activePantographIndex + 1} OF ${state.pantographs.length}`;
      const detail =
        screen === GAME_STATES.GAME_COMPLETE
          ? "All five charts are complete."
          : isComplete
            ? "ENTER/SPACE: COMPLETE ATLAS | R: REPLAY"
            : `Coverage ${pantograph.accuracy}% / ${LEVEL_THREE_ACCURACY_GOAL}% | VENT ${state.ventReserveSeconds.toFixed(1)}s`;
      const controls = storm.blocked
        ? "ROUTE BLOCKED - TURN NEEDLE"
        : storm.warning
          ? "STORM NEAR - REPOSITION"
          : compact
            ? "1-3 / TAB | V VENT | P PAUSE"
            : "1-3 OR CLICK SELECT | TAB NEXT | V VENT | P PAUSE";

      context.save();
      context.fillStyle = "rgba(244, 233, 204, 0.95)";
      context.fillRect(panelX, panelY, panelWidth, panelHeight);
      context.strokeStyle = storm.blocked ? "#8f4338" : "#836b45";
      context.lineWidth = 1.5;
      context.strokeRect(panelX, panelY, panelWidth, panelHeight);
      context.textAlign = "left";
      context.textBaseline = "middle";
      context.fillStyle = "#8f4338";
      context.font = `bold ${fontSize}px Georgia, serif`;
      context.fillText(
        title,
        panelX + 9,
        panelY + fontSize * 1.1,
        panelWidth - 18,
      );
      context.fillStyle = "#514733";
      context.font = `${fontSize}px Georgia, serif`;
      context.fillText(
        detail,
        panelX + 9,
        panelY + fontSize * 2.35,
        panelWidth - 18,
      );
      if (screen === GAME_STATES.PLAYING) {
        context.fillText(
          controls,
          panelX + 9,
          panelY + fontSize * 3.6,
          panelWidth - 18,
        );
      }

      const markerY = panelY + panelHeight - 8;
      const markerGap = 5;
      const markerWidth = Math.min(
        18,
        (panelWidth - 28) / state.pantographs.length,
      );
      const markersWidth =
        markerWidth * state.pantographs.length +
        markerGap * (state.pantographs.length - 1);
      const markerStartX = panelX + panelWidth - markersWidth - 10;

      state.pantographs.forEach((entry, index) => {
        context.beginPath();
        context.arc(
          markerStartX + index * (markerWidth + markerGap) + markerWidth / 2,
          markerY,
          3,
          0,
          Math.PI * 2,
        );
        context.fillStyle = entry.completed
          ? "#557b62"
          : index === state.activePantographIndex
            ? "#8f4338"
            : "#b7a982";
        context.fill();
      });
      context.restore();
    }

    function renderLevelFive(
      context,
      state,
      screen,
      width,
      height,
      elapsedSeconds,
    ) {
      if (width <= 0 || height <= 0) {
        return;
      }

      const labelSize = Math.max(8, Math.min(11, width * 0.012));
      for (const [index, pantograph] of state.pantographs.entries()) {
        const layout = getLevelThreePantographLayout(index, width, height);
        const geometry = getPantographGeometry(
          pantograph.rig,
          width,
          height,
          layout,
        );
        renderGiantWall(
          context,
          layout.wallBounds,
          labelSize,
          `FINAL RIG ${index + 1}`,
        );
        context.save();
        context.beginPath();
        context.arc(
          geometry.pivot.x,
          geometry.pivot.y,
          geometry.armLength + 5,
          0,
          Math.PI * 2,
        );
        context.setLineDash(index === state.activePantographIndex ? [4, 3] : [2, 5]);
        context.strokeStyle = pantograph.completed
          ? "rgba(85, 123, 98, 0.9)"
          : index === state.activePantographIndex
            ? "rgba(143, 67, 56, 0.9)"
            : "rgba(131, 107, 69, 0.6)";
        context.lineWidth = index === state.activePantographIndex ? 1.8 : 1;
        context.stroke();
        context.restore();
        renderWallTrace(
          context,
          pantograph.trace,
          layout.wallBounds,
          geometry.armLength,
          width,
          height,
        );
        renderBlueprintTrace(
          context,
          pantograph.trace,
          geometry.pivot,
          geometry.armLength,
          width,
          height,
          { showLabels: false },
        );
        renderPantographRig(
          context,
          pantograph.rig,
          width,
          height,
          elapsedSeconds,
          layout.wallBounds,
          layout,
        );
        renderStormSystem(
          context,
          pantograph.stormSystem,
          width,
          height,
          false,
        );
        drawCompletionEffect(context, pantograph, layout.wallBounds.origin);
      }

      drawLevelFiveStatus(context, state, screen, width);
    }
    return {
      renderLevelFive: renderLevelFive,
      updateLevelFive: updateLevelFive,
      createLevelFiveState: createLevelFiveState,
      LEVEL_FIVE_VENT_RESERVE_SECONDS: LEVEL_FIVE_VENT_RESERVE_SECONDS,
      LEVEL_FIVE_STORM_SPEED_MULTIPLIER: LEVEL_FIVE_STORM_SPEED_MULTIPLIER,
      LEVEL_FIVE_PANTOGRAPH_COUNT: LEVEL_FIVE_PANTOGRAPH_COUNT,
      updateLevelFiveRig: updateLevelThreeRig,
    };
  })();

  modules["level-loader"] = (() => {
    const { createLevelOneProgress } = modules["level-one"];
    const { createLevelTwoState } = modules["level-two"];
    const { createLevelThreeState } = modules["level-three"];
    const { createLevelFourState } = modules["level-four"];
    const { createLevelFiveState } = modules["level-five"];

    const MAX_LEVELS = 5;

    const levelLoaders = new Map([
      [
        1,
        () => ({
          levelOneProgress: createLevelOneProgress(),
          levelTwoState: null,
          levelThreeState: null,
        }),
      ],
      [
        2,
        () => ({
          levelOneProgress: createLevelOneProgress(),
          levelTwoState: createLevelTwoState(),
          levelThreeState: null,
        }),
      ],
      [
        3,
        () => ({
          levelOneProgress: createLevelOneProgress(),
          levelTwoState: null,
          levelThreeState: createLevelThreeState(),
        }),
      ],
      [
        4,
        () => ({
          levelOneProgress: createLevelOneProgress(),
          levelTwoState: null,
          levelThreeState: null,
          levelFourState: createLevelFourState(),
        }),
      ],
      [
        5,
        () => ({
          levelOneProgress: createLevelOneProgress(),
          levelTwoState: null,
          levelThreeState: null,
          levelFiveState: createLevelFiveState(),
        }),
      ],
    ]);

    function createLevelState(level) {
      if (!Number.isInteger(level) || level < 1 || level > MAX_LEVELS) {
        throw new RangeError(`Level number must be between 1 and ${MAX_LEVELS}.`);
      }

      const loadLevel = levelLoaders.get(level);
      if (!loadLevel) {
        throw new Error(`Level ${level} has not been implemented yet.`);
      }

      return loadLevel();
    }
    return {
      createLevelState: createLevelState,
      MAX_LEVELS: MAX_LEVELS,
    };
  })();

  modules["game-ui"] = (() => {
    const { GAME_STATES } = modules["game-state"];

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

    function getLevelSelectButtons(width, height) {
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

    function getHoveredLevel(pointer, width, height) {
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

    function selectLevelFromInput(input, width, height) {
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

    function getOutcomeButtons(width, height, mode = "replay") {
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

    function getPauseButtons(width, height) {
      return getDialogButtons(width, height, [
        { action: "resume", label: "RESUME (P)" },
        { action: "menu", label: "LEVEL SELECT (M)" },
      ]);
    }

    function selectOutcomeAction(input, width, height, mode = "replay") {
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

    function selectPauseAction(input, width, height) {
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

    function renderLevelSelect(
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

    function renderGameHud(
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

    function renderOutcome(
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

    function renderPauseOverlay(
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
    return {
      renderPauseOverlay: renderPauseOverlay,
      renderOutcome: renderOutcome,
      renderGameHud: renderGameHud,
      renderLevelSelect: renderLevelSelect,
      selectPauseAction: selectPauseAction,
      selectOutcomeAction: selectOutcomeAction,
      getPauseButtons: getPauseButtons,
      getOutcomeButtons: getOutcomeButtons,
      selectLevelFromInput: selectLevelFromInput,
      getHoveredLevel: getHoveredLevel,
      getLevelSelectButtons: getLevelSelectButtons,
    };
  })();

  modules["audio"] = (() => {
    const MASTER_VOLUME = 0.22;
    const AMBIENT_VOLUME = 0.035;

    const EFFECTS = Object.freeze({
      start: Object.freeze([
        Object.freeze({ frequency: 440, duration: 0.14, volume: 0.12 }),
      ]),
      menuHover: Object.freeze([
        Object.freeze({ frequency: 660, duration: 0.06, volume: 0.045 }),
      ]),
      toggle: Object.freeze([
        Object.freeze({ frequency: 740, duration: 0.09, volume: 0.07 }),
      ]),
      trace: Object.freeze([
        Object.freeze({ frequency: 620, duration: 0.09, volume: 0.12 }),
      ]),
      node: Object.freeze([
        Object.freeze({ frequency: 523, duration: 0.16, volume: 0.15 }),
        Object.freeze({ frequency: 784, offset: 0.09, duration: 0.2, volume: 0.12 }),
      ]),
      complete: Object.freeze([
        Object.freeze({ frequency: 392, duration: 0.23, volume: 0.16 }),
        Object.freeze({ frequency: 523, offset: 0.13, duration: 0.23, volume: 0.16 }),
        Object.freeze({ frequency: 784, offset: 0.26, duration: 0.34, volume: 0.14 }),
      ]),
      gameComplete: Object.freeze([
        Object.freeze({ frequency: 523, duration: 0.28, volume: 0.14 }),
        Object.freeze({ frequency: 659, offset: 0.12, duration: 0.3, volume: 0.14 }),
        Object.freeze({ frequency: 784, offset: 0.24, duration: 0.34, volume: 0.15 }),
        Object.freeze({ frequency: 1046, offset: 0.42, duration: 0.52, volume: 0.15 }),
      ]),
      fail: Object.freeze([
        Object.freeze({ frequency: 220, duration: 0.25, volume: 0.16 }),
        Object.freeze({ frequency: 146, offset: 0.18, duration: 0.4, volume: 0.14 }),
      ]),
      restart: Object.freeze([
        Object.freeze({ frequency: 440, duration: 0.12, volume: 0.12 }),
      ]),
      pause: Object.freeze([
        Object.freeze({ frequency: 330, duration: 0.12, volume: 0.1 }),
      ]),
      resume: Object.freeze([
        Object.freeze({ frequency: 494, duration: 0.14, volume: 0.11 }),
      ]),
    });

    function createAudioManager(initiallyEnabled = true) {
      let context = null;
      let masterGain = null;
      let ambientGain = null;
      let enabled = Boolean(initiallyEnabled);
      let paused = false;
      let availabilityWarningShown = false;

      function getContextConstructor() {
        return window.AudioContext || window.webkitAudioContext || null;
      }

      function updateMix() {
        if (!context || !masterGain || !ambientGain) {
          return;
        }

        const now = context.currentTime;
        masterGain.gain.setTargetAtTime(
          enabled ? MASTER_VOLUME : 0,
          now,
          0.06,
        );
        ambientGain.gain.setTargetAtTime(
          enabled && !paused ? AMBIENT_VOLUME : 0,
          now,
          0.2,
        );
      }

      function initialize() {
        if (context) {
          return true;
        }

        const AudioContextConstructor = getContextConstructor();
        if (!AudioContextConstructor) {
          if (!availabilityWarningShown) {
            console.warn("Web Audio is unavailable; G1620 will remain silent.");
            availabilityWarningShown = true;
          }
          return false;
        }

        try {
          context = new AudioContextConstructor();
          masterGain = context.createGain();
          ambientGain = context.createGain();
          masterGain.gain.value = enabled ? MASTER_VOLUME : 0;
          ambientGain.gain.value = enabled && !paused ? AMBIENT_VOLUME : 0;
          masterGain.connect(context.destination);
          ambientGain.connect(masterGain);

          const sampleCount = Math.floor(context.sampleRate * 1.5);
          const noiseBuffer = context.createBuffer(
            1,
            sampleCount,
            context.sampleRate,
          );
          const samples = noiseBuffer.getChannelData(0);
          for (let index = 0; index < samples.length; index += 1) {
            samples[index] = Math.random() * 2 - 1;
          }

          const noise = context.createBufferSource();
          const lowPass = context.createBiquadFilter();
          noise.buffer = noiseBuffer;
          noise.loop = true;
          lowPass.type = "lowpass";
          lowPass.frequency.value = 230;
          lowPass.Q.value = 0.7;
          noise.connect(lowPass);
          lowPass.connect(ambientGain);
          noise.start();
          return true;
        } catch (error) {
          context = null;
          masterGain = null;
          ambientGain = null;
          console.error("G1620 audio could not be initialized.", error);
          return false;
        }
      }

      async function unlock() {
        if (!initialize()) {
          return false;
        }

        if (context.state === "suspended") {
          try {
            await context.resume();
          } catch (error) {
            console.error("G1620 audio could not be resumed.", error);
            return false;
          }
        }

        updateMix();
        return true;
      }

      function setEnabled(value) {
        enabled = Boolean(value);
        updateMix();
        if (enabled && context && context.state === "suspended") {
          void unlock();
        }
        return enabled;
      }

      function toggle() {
        return setEnabled(!enabled);
      }

      function setPaused(value) {
        paused = Boolean(value);
        updateMix();
      }

      function playEffect(name) {
        const notes = EFFECTS[name];
        if (
          !notes ||
          !enabled ||
          !context ||
          context.state !== "running" ||
          !masterGain
        ) {
          return;
        }

        const baseTime = context.currentTime;
        for (const note of notes) {
          const startTime = baseTime + (note.offset || 0);
          const oscillator = context.createOscillator();
          const envelope = context.createGain();
          oscillator.type = "triangle";
          oscillator.frequency.setValueAtTime(note.frequency, startTime);
          envelope.gain.setValueAtTime(0.0001, startTime);
          envelope.gain.exponentialRampToValueAtTime(
            note.volume,
            startTime + 0.015,
          );
          envelope.gain.exponentialRampToValueAtTime(
            0.0001,
            startTime + note.duration,
          );
          oscillator.connect(envelope);
          envelope.connect(masterGain);
          oscillator.start(startTime);
          oscillator.stop(startTime + note.duration + 0.02);
        }
      }

      return Object.freeze({
        unlock,
        setEnabled,
        toggle,
        setPaused,
        playEffect,
        isEnabled: () => enabled,
      });
    }
    return {
      createAudioManager: createAudioManager,
    };
  })();

  modules["save-data"] = (() => {
    const { MAX_LEVELS } = modules["level-loader"];

    const STORAGE_KEY = "g1620.progress.v1";
    const SAVE_VERSION = 1;
    const MAX_SAVED_SCORE = 10000000;

    function createBestScores() {
      return Object.fromEntries(
        Array.from({ length: MAX_LEVELS }, (_, index) => [index + 1, 0]),
      );
    }

    function isValidScore(score) {
      return (
        Number.isSafeInteger(score) && score >= 0 && score <= MAX_SAVED_SCORE
      );
    }

    function createDefaultSaveData(notice = "") {
      return {
        bestScores: createBestScores(),
        completedLevels: [],
        soundEnabled: true,
        notice,
      };
    }

    function isValidSaveData(data) {
      return (
        data &&
        typeof data === "object" &&
        data.version === SAVE_VERSION &&
        data.bestScores &&
        isValidScore(data.bestScores[1]) &&
        isValidScore(data.bestScores[2]) &&
        Array.from({ length: MAX_LEVELS - 2 }, (_, index) => index + 3).every(
          (level) =>
            !(level in data.bestScores) || isValidScore(data.bestScores[level]),
        ) &&
        Array.isArray(data.completedLevels) &&
        data.completedLevels.every(
          (level) => Number.isInteger(level) && level >= 1 && level <= MAX_LEVELS,
        ) &&
        typeof data.soundEnabled === "boolean"
      );
    }

    function loadSaveData() {
      let serialized;
      try {
        serialized = window.localStorage.getItem(STORAGE_KEY);
      } catch (error) {
        console.error("G1620 progress could not be read from local storage.", error);
        return createDefaultSaveData("SAVING UNAVAILABLE");
      }

      if (serialized === null) {
        return createDefaultSaveData();
      }

      try {
        const data = JSON.parse(serialized);
        if (!isValidSaveData(data)) {
          throw new TypeError("Saved G1620 progress has an invalid shape.");
        }

        return {
          bestScores: { ...createBestScores(), ...data.bestScores },
          completedLevels: [...new Set(data.completedLevels)],
          soundEnabled: data.soundEnabled,
          notice: "",
        };
      } catch (error) {
        console.error("G1620 progress is invalid and has been reset.", error);
        return createDefaultSaveData("SAVE DATA INVALID - PROGRESS RESET");
      }
    }

    function saveProgress({ bestScores, completedLevels, soundEnabled }) {
      const data = {
        version: SAVE_VERSION,
        bestScores: Object.fromEntries(
          Array.from(
            { length: MAX_LEVELS },
            (_, index) => [index + 1, bestScores[index + 1]],
          ),
        ),
        completedLevels: [...new Set(completedLevels)],
        soundEnabled,
      };

      if (!isValidSaveData(data)) {
        throw new TypeError("G1620 progress cannot be saved in an invalid format.");
      }

      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        return "";
      } catch (error) {
        console.error("G1620 progress could not be saved to local storage.", error);
        return "SAVING UNAVAILABLE - PROGRESS NOT STORED";
      }
    }
    return {
      saveProgress: saveProgress,
      loadSaveData: loadSaveData,
    };
  })();

  modules["main"] = (() => {
    const { createInitialGameState, GAME_STATES, transitionGameState } = modules["game-state"];
    const { createInputController } = modules["input"];
    const { clearBlueprintTrace, createBlueprintTrace, evaluateTraceAccuracy, renderBlueprintTrace, renderWallTrace, updateBlueprintTrace } = modules["blueprint"];
    const { createPantographRig, getPantographGeometry, renderPantographRig, updatePantographRig } = modules["pantograph"];
    const { getWallBounds, renderSeaChart } = modules["sea-chart"];
    const { createLevelOneProgress, renderLevelOne, updateLevelOneProgress } = modules["level-one"];
    const { renderLevelTwo, updateLevelTwo, updateLevelTwoRig } = modules["level-two"];
    const { renderLevelThree, updateLevelThree, updateLevelThreeRig } = modules["level-three"];
    const { renderLevelFive, updateLevelFive } = modules["level-five"];
    const { consumeScarceVentReserve, SCARCE_VENT_RESERVE_SECONDS } = modules["vent-reserve"];
    const { createLevelState } = modules["level-loader"];
    const { createPressureSystem, PRESSURE_REDLINE, renderPressureGauge, updatePressure } = modules["pressure"];
    const { renderGameHud, renderLevelSelect, renderOutcome, renderPauseOverlay, getHoveredLevel, selectLevelFromInput, selectOutcomeAction, selectPauseAction } = modules["game-ui"];
    const { createAudioManager } = modules["audio"];
    const { loadSaveData, saveProgress } = modules["save-data"];

    const MAX_DELTA_SECONDS = 0.1;
    const COVERAGE_SCORE_MULTIPLIER = 10;
    const COMPLETION_SCORE_BONUS = 250;
    const PRESSURE_RESERVE_SCORE_MULTIPLIER = 2;
    const canvas = document.getElementById("game-canvas");

    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error("The game canvas element is missing.");
    }

    const context = canvas.getContext("2d", { alpha: false });

    if (!context) {
      throw new Error("A 2D canvas rendering context is unavailable.");
    }

    let gameState = createInitialGameState();
    const savedProgress = loadSaveData();
    const bestScores = { ...savedProgress.bestScores };
    const completedLevels = new Set(savedProgress.completedLevels);
    let saveNotice = savedProgress.notice;
    const audioManager = createAudioManager(savedProgress.soundEnabled);
    const inputController = createInputController(canvas);
    const pantographRig = createPantographRig();
    const blueprintTrace = createBlueprintTrace();
    const pressureSystem = createPressureSystem();
    let levelOneProgress = createLevelOneProgress();
    let levelTwoState = null;
    let levelThreeState = null;
    let levelFourState = null;
    let levelFiveState = null;
    let activeLevel = 1;
    let canvasWidth = 0;
    let canvasHeight = 0;
    let elapsedSeconds = 0;
    let animationSeconds = 0;
    let screenEnteredAt = 0;
    let previousFrameTime = null;
    let hoveredLevel = null;

    function transitionTo(screen) {
      gameState = transitionGameState(gameState, screen);
      screenEnteredAt = animationSeconds;
    }

    function persistProgress() {
      saveNotice = saveProgress({
        bestScores,
        completedLevels: Array.from(completedLevels),
        soundEnabled: audioManager.isEnabled(),
      });
    }

    function resetLevel(level) {
      const levelState = createLevelState(level);
      activeLevel = level;
      audioManager.setPaused(false);
      pressureSystem.value = 0;
      pressureSystem.isVenting = false;
      pantographRig.azimuth = 0;
      pantographRig.scale = 1;
      clearBlueprintTrace(blueprintTrace);
      levelOneProgress = levelState.levelOneProgress;
      levelTwoState = levelState.levelTwoState;
      levelThreeState = levelState.levelThreeState;
      levelFourState = levelState.levelFourState || null;
      levelFiveState = levelState.levelFiveState || null;
    }

    function getRunScore() {
      const nodes =
        activeLevel === 2
          ? levelTwoState.nodes
          : activeLevel === 3
            ? levelThreeState.pantographs
            : activeLevel === 4
              ? levelFourState.nodes
              : activeLevel === 5
                ? levelFiveState.pantographs
                : null;
      const coverage = nodes
        ? nodes.reduce((total, node) => total + node.accuracy, 0)
        : levelOneProgress.accuracy;
      const completedCount = nodes
        ? nodes.filter((node) => node.completed).length
        : Number(levelOneProgress.completed);

      return (
        Math.round(coverage * COVERAGE_SCORE_MULTIPLIER) +
        completedCount * COMPLETION_SCORE_BONUS
      );
    }

    function getFinalScore() {
      return (
        getRunScore() +
        Math.round(
          Math.max(0, 100 - pressureSystem.value) *
            PRESSURE_RESERVE_SCORE_MULTIPLIER,
        )
      );
    }

    function finishRun(screen) {
      transitionTo(screen);
      bestScores[activeLevel] = Math.max(bestScores[activeLevel], getFinalScore());
      if (
        screen === GAME_STATES.LEVEL_COMPLETE ||
        screen === GAME_STATES.GAME_COMPLETE
      ) {
        completedLevels.add(activeLevel);
      }
      persistProgress();
      audioManager.playEffect(
        [GAME_STATES.LEVEL_COMPLETE, GAME_STATES.GAME_COMPLETE].includes(screen)
          ? "complete"
          : "fail",
      );
    }

    function restartGame() {
      resetLevel(activeLevel);
      if (gameState.screen === GAME_STATES.PLAYING) {
        screenEnteredAt = animationSeconds;
      } else {
        transitionTo(GAME_STATES.PLAYING);
      }
      audioManager.playEffect("restart");
    }

    function returnToLevelSelect() {
      transitionTo(GAME_STATES.MENU);
      audioManager.setPaused(false);
    }

    function unlockAudio() {
      void audioManager.unlock();
    }

    window.addEventListener("keydown", unlockAudio);
    window.addEventListener("pointerdown", unlockAudio, { passive: true });

    function updateLevelOneRig(input, deltaSeconds) {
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

      return {
        azimuthChange: Math.atan2(
          Math.sin(azimuthDifference),
          Math.cos(azimuthDifference),
        ),
        scaleChange: pantographRig.scale - previousScale,
      };
    }

    function update(deltaSeconds) {
      if (canvasWidth <= 0 || canvasHeight <= 0) {
        return;
      }

      animationSeconds += deltaSeconds;
      if (gameState.screen !== GAME_STATES.PAUSED) {
        elapsedSeconds += deltaSeconds;
      }
      const input = inputController.getSnapshot();
      if (gameState.screen !== GAME_STATES.MENU) {
        hoveredLevel = null;
      }

      if (input.actionsPressed.has("toggleAudio")) {
        const soundEnabled = audioManager.toggle();
        if (soundEnabled) {
          audioManager.playEffect("toggle");
        }
        persistProgress();
      }

      if (gameState.screen === GAME_STATES.PAUSED) {
        const pauseAction = selectPauseAction(
          input,
          canvasWidth,
          canvasHeight,
        );
        if (pauseAction === "resume") {
          transitionTo(GAME_STATES.PLAYING);
          audioManager.setPaused(false);
          audioManager.playEffect("resume");
        } else if (pauseAction === "restart") {
          restartGame();
        } else if (pauseAction === "menu") {
          returnToLevelSelect();
        }
        return;
      }

      if (
        gameState.screen === GAME_STATES.GAME_OVER ||
        gameState.screen === GAME_STATES.LEVEL_COMPLETE ||
        gameState.screen === GAME_STATES.GAME_COMPLETE
      ) {
        const outcomeMode =
          gameState.screen === GAME_STATES.LEVEL_COMPLETE && activeLevel === 5
            ? "continue"
            : "replay";
        const outcomeAction = selectOutcomeAction(
          input,
          canvasWidth,
          canvasHeight,
          outcomeMode,
        );
        if (outcomeAction === "restart") {
          restartGame();
        } else if (outcomeAction === "menu") {
          returnToLevelSelect();
        } else if (outcomeAction === "continue") {
          transitionTo(GAME_STATES.GAME_COMPLETE);
          audioManager.playEffect("gameComplete");
        }
        return;
      }

      if (gameState.screen === GAME_STATES.PLAYING) {
        if (input.actionsPressed.has("pause")) {
          transitionTo(GAME_STATES.PAUSED);
          audioManager.setPaused(true);
          audioManager.playEffect("pause");
          return;
        }
        if (input.actionsPressed.has("restart")) {
          restartGame();
          return;
        }
      }

      if (gameState.screen === GAME_STATES.MENU) {
        const nextHoveredLevel = getHoveredLevel(
          input.pointer,
          canvasWidth,
          canvasHeight,
        );
        if (nextHoveredLevel !== hoveredLevel) {
          hoveredLevel = nextHoveredLevel;
          if (hoveredLevel !== null) {
            audioManager.playEffect("menuHover");
          }
        }

        const selectedLevel = selectLevelFromInput(
          input,
          canvasWidth,
          canvasHeight,
        );
        if (selectedLevel === null) {
          return;
        }
        hoveredLevel = null;
        resetLevel(selectedLevel);
        transitionTo(GAME_STATES.PLAYING);
        audioManager.playEffect("start");
        return;
      }

      if (gameState.screen !== GAME_STATES.PLAYING) {
        return;
      }

      const stormRouteState =
        activeLevel === 2
          ? levelTwoState
          : activeLevel === 4
            ? levelFourState
            : null;
      const multiRigState =
        activeLevel === 3
          ? levelThreeState
          : activeLevel === 5
            ? levelFiveState
            : null;
      const movement = stormRouteState
        ? updateLevelTwoRig(
            stormRouteState,
            input,
            deltaSeconds,
            canvasWidth,
            canvasHeight,
          )
          : multiRigState
            ? updateLevelThreeRig(
                multiRigState,
                input,
                deltaSeconds,
                canvasWidth,
                canvasHeight,
              )
            : updateLevelOneRig(input, deltaSeconds);
      const traceStarted =
        input.buttonsPressed.has(0) || input.actionsPressed.has("confirm");
      const activeStormBlocked =
        stormRouteState &&
        stormRouteState.nodes[stormRouteState.activeNodeIndex].stormSystem.blocked;
      const activePantographStormBlocked =
        multiRigState &&
        activeLevel === 5 &&
        multiRigState.pantographs[
          multiRigState.activePantographIndex
        ].stormSystem.blocked;
      if (traceStarted && !activeStormBlocked && !activePantographStormBlocked) {
        audioManager.playEffect("trace");
      }
      const ventRequested = input.actionsDown.has("vent");
      const scarceVentLevel = activeLevel === 4 || activeLevel === 5;
      const isVenting =
        scarceVentLevel
          ? ventRequested && pressureSystem.value > 0
          : ventRequested;
      const requestedVentingSeconds =
        scarceVentLevel
          ? consumeScarceVentReserve(
              activeLevel === 4 ? levelFourState : levelFiveState,
              isVenting,
              deltaSeconds,
            )
          : isVenting
            ? deltaSeconds
            : 0;
      const effectiveVentingSeconds = updatePressure(pressureSystem, {
        azimuthChange: movement.azimuthChange,
        scaleChange: movement.scaleChange,
        isTracing:
          input.buttonsDown.has(0) ||
          input.buttonsPressed.has(0) ||
          input.actionsDown.has("confirm") ||
          input.actionsPressed.has("confirm"),
        isVenting: requestedVentingSeconds > 0,
        ventingSeconds: requestedVentingSeconds,
        deltaSeconds,
      });
      if (scarceVentLevel) {
        const ventState = activeLevel === 4 ? levelFourState : levelFiveState;
        ventState.ventReserveSeconds = Math.max(
          0,
          Math.min(
            SCARCE_VENT_RESERVE_SECONDS,
            ventState.ventReserveSeconds +
              requestedVentingSeconds -
              effectiveVentingSeconds,
          ),
        );
      }
      if (pressureSystem.value >= PRESSURE_REDLINE) {
        pressureSystem.isVenting = false;
        finishRun(GAME_STATES.GAME_OVER);
        return;
      }

      if (stormRouteState) {
        const completedBefore = stormRouteState.nodes.filter(
          (node) => node.completed,
        ).length;
        updateLevelTwo(
          stormRouteState,
          input,
          deltaSeconds,
          canvasWidth,
          canvasHeight,
        );
        const completedAfter = stormRouteState.nodes.filter(
          (node) => node.completed,
        ).length;
        if (completedAfter > completedBefore) {
          audioManager.playEffect("node");
        }
        if (stormRouteState.completed) {
          finishRun(GAME_STATES.LEVEL_COMPLETE);
        }
        return;
      }

      if (activeLevel === 3) {
        const pantographCompleted = updateLevelThree(
          levelThreeState,
          input,
          deltaSeconds,
          canvasWidth,
          canvasHeight,
        );
        if (pantographCompleted) {
          audioManager.playEffect("node");
        }
        if (levelThreeState.completed) {
          finishRun(GAME_STATES.LEVEL_COMPLETE);
        }
        return;
      }

      if (activeLevel === 5) {
        const pantographCompleted = updateLevelFive(
          levelFiveState,
          input,
          deltaSeconds,
          canvasWidth,
          canvasHeight,
        );
        if (pantographCompleted) {
          audioManager.playEffect("node");
        }
        if (levelFiveState.completed) {
          finishRun(GAME_STATES.LEVEL_COMPLETE);
        }
        return;
      }

      const geometry = getPantographGeometry(
        pantographRig,
        canvasWidth,
        canvasHeight,
      );
      const wallBounds = getWallBounds(canvasWidth, canvasHeight);
      updateBlueprintTrace(
        blueprintTrace,
        input,
        geometry.needle,
        geometry.pivot,
        geometry.armLength,
        pantographRig.scale,
      );
      const { accuracy } = evaluateTraceAccuracy(
        blueprintTrace,
        wallBounds,
        geometry.armLength,
      );
      updateLevelOneProgress(levelOneProgress, {
        azimuthChange: movement.azimuthChange,
        scaleChange: movement.scaleChange,
        accuracy,
      });
      if (levelOneProgress.completed) {
        finishRun(GAME_STATES.LEVEL_COMPLETE);
      }
    }

    function render() {
      const isMenu = gameState.screen === GAME_STATES.MENU;
      const isLevelTwo = !isMenu && activeLevel === 2 && levelTwoState;
      const isLevelThree = !isMenu && activeLevel === 3 && levelThreeState;
      const isLevelFour = !isMenu && activeLevel === 4 && levelFourState;
      const isLevelFive = !isMenu && activeLevel === 5 && levelFiveState;
      const hasCustomWalls =
        isLevelTwo || isLevelThree || isLevelFour || isLevelFive;
      renderSeaChart(context, canvasWidth, canvasHeight, elapsedSeconds, {
        drawWall: !hasCustomWalls,
        sectorLabel: isLevelTwo
          ? "DECLINATION STORMS - SECTOR 02"
          : isLevelThree
            ? "MULTI-RIG PASSAGE - SECTOR 03"
            : isLevelFour
              ? "SCARCE SUPPLY - SECTOR 04"
              : isLevelFive
                ? "FINAL STORM PASSAGE - SECTOR 05"
                : "CALM TIDE - SECTOR 01",
      });

      if (isMenu) {
        renderLevelSelect(
          context,
          canvasWidth,
          canvasHeight,
          completedLevels,
          bestScores,
          audioManager.isEnabled(),
          saveNotice,
          hoveredLevel,
          animationSeconds,
        );
        canvas.dataset.screen = gameState.screen;
        return;
      }

      renderPressureGauge(context, pressureSystem, canvasWidth, canvasHeight);
      if (isLevelTwo || isLevelFour) {
        renderLevelTwo(
          context,
          isLevelTwo ? levelTwoState : levelFourState,
          gameState.screen,
          canvasWidth,
          canvasHeight,
          elapsedSeconds,
        );
      } else if (isLevelThree) {
        renderLevelThree(
          context,
          levelThreeState,
          gameState.screen,
          canvasWidth,
          canvasHeight,
          elapsedSeconds,
        );
      } else if (isLevelFive) {
        renderLevelFive(
          context,
          levelFiveState,
          gameState.screen,
          canvasWidth,
          canvasHeight,
          elapsedSeconds,
        );
      } else {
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
        if (gameState.screen === GAME_STATES.PLAYING) {
          renderLevelOne(
            context,
            levelOneProgress,
            gameState.screen,
            canvasWidth,
            canvasHeight,
          );
        }
      }
      const completedNodes =
        activeLevel === 2
          ? levelTwoState.nodes.filter((node) => node.completed).length
          : activeLevel === 3
            ? levelThreeState.pantographs.filter((pantograph) => pantograph.completed)
                .length
            : activeLevel === 4
              ? levelFourState.nodes.filter((node) => node.completed).length
              : activeLevel === 5
                ? levelFiveState.pantographs.filter((pantograph) => pantograph.completed)
                    .length
                : Number(levelOneProgress.completed);
      const coverage =
        activeLevel === 2
          ? levelTwoState.nodes[levelTwoState.activeNodeIndex].accuracy
          : activeLevel === 3
            ? levelThreeState.pantographs[
                levelThreeState.activePantographIndex
              ].accuracy
            : activeLevel === 4
              ? levelFourState.nodes[levelFourState.activeNodeIndex].accuracy
              : activeLevel === 5
                ? levelFiveState.pantographs[
                    levelFiveState.activePantographIndex
                  ].accuracy
                : levelOneProgress.accuracy;
      const nodeCount =
        activeLevel === 2
          ? levelTwoState.nodes.length
          : activeLevel === 3
            ? levelThreeState.pantographs.length
            : activeLevel === 4
              ? levelFourState.nodes.length
              : activeLevel === 5
                ? levelFiveState.pantographs.length
                : 1;
      renderGameHud(
        context,
        canvasWidth,
        getRunScore(),
        activeLevel,
        coverage,
        completedNodes,
        nodeCount,
      );
      renderOutcome(context, gameState.screen, canvasWidth, canvasHeight, {
        level: activeLevel,
        score: getFinalScore(),
        pressure: pressureSystem.value,
        coverage,
        completedNodes,
        nodeCount,
      }, animationSeconds - screenEnteredAt);
      if (gameState.screen === GAME_STATES.PAUSED) {
        renderPauseOverlay(
          context,
          canvasWidth,
          canvasHeight,
          animationSeconds - screenEnteredAt,
        );
      }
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
    return {
      get activeLevel() { return activeLevel; },
      get levelFiveState() { return levelFiveState; },
      get levelFourState() { return levelFourState; },
      get levelThreeState() { return levelThreeState; },
      get levelTwoState() { return levelTwoState; },
      get levelOneProgress() { return levelOneProgress; },
      pressureSystem: pressureSystem,
      blueprintTrace: blueprintTrace,
      pantographRig: pantographRig,
      inputController: inputController,
      audioManager: audioManager,
    };
  })();

  global.G1620 = modules["main"];
})(window);
