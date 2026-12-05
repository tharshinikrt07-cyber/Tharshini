export const CONTROL_BINDINGS = Object.freeze({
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

export function createInputController(canvas) {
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
