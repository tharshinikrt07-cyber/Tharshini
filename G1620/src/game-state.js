export const GAME_STATES = Object.freeze({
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

export function createInitialGameState() {
  return Object.freeze({ screen: GAME_STATES.MENU });
}

export function transitionGameState(currentState, nextScreen) {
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
