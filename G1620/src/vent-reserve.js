export const SCARCE_VENT_RESERVE_SECONDS = 6;

export function consumeScarceVentReserve(state, isVenting, deltaSeconds) {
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
