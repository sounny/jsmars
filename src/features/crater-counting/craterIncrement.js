/**
 * Desktop crater size step from CraterSettings / CraterLView.
 *
 * The panel is titled "Increment Step Size". Presets are 10 km, 1 km,
 * 100 m, 10 m, and 1 m, plus a custom positive length in metres. Planets
 * default to 1 km. A scroll notch changes the next crater's diameter by
 * ten steps, or one step when Shift is held. The diameter does not go
 * below zero.
 */

export const CRATER_INCREMENT_PRESETS = Object.freeze([
  { meters: 10000, label: '10 km' },
  { meters: 1000, label: '1 km' },
  { meters: 100, label: '100 m' },
  { meters: 10, label: '10 m' },
  { meters: 1, label: '1 m' }
]);

/**
 * Default step for a body, using the desktop radius thresholds in kilometres.
 * @param {number} radiusKm
 * @returns {number} Step in metres.
 */
export function defaultCraterIncrementMeters(radiusKm) {
  const radius = Number(radiusKm);
  if (!Number.isFinite(radius)) return 1000;
  if (radius < 1) return 1;
  if (radius < 100) return 10;
  if (radius < 300) return 100;
  return 1000;
}

/**
 * Accept a positive metre step. Anything else is rejected.
 * @param {unknown} value
 * @returns {number|null}
 */
export function normalizeCraterIncrement(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

/**
 * Move a diameter by a number of increment steps. The result is never negative.
 * @param {number} diameterMeters
 * @param {number} steps
 * @param {number} incrementMeters
 * @returns {number}
 */
export function nextCraterDiameter(diameterMeters, steps, incrementMeters) {
  const diameter = Number(diameterMeters);
  const increment = Number(incrementMeters);
  const count = Number(steps);
  if (!Number.isFinite(diameter) || !Number.isFinite(increment) || !Number.isFinite(count)) {
    return Number.isFinite(diameter) && diameter > 0 ? diameter : 0;
  }
  const next = diameter + (count * increment);
  if (!Number.isFinite(next) || next < 0) return 0;
  return next;
}

/**
 * How many steps one wheel notch or key press applies.
 * Shift or Ctrl is the single-step modifier. The plain gesture is ten steps.
 * @param {{ shiftKey?: boolean, ctrlKey?: boolean, metaKey?: boolean }} event
 * @returns {number}
 */
export function craterIncrementSteps(event = {}) {
  if (event.shiftKey || event.ctrlKey || event.metaKey) return 1;
  return 10;
}

/**
 * Short diameter label for the step-size readout.
 * @param {number} meters
 * @returns {string}
 */
export function formatIncrementDiameter(meters) {
  const value = Number(meters);
  if (!Number.isFinite(value) || value < 0) return '';
  const amount = value >= 1000 ? value / 1000 : value;
  const text = String(Math.round(amount * 100) / 100);
  return `${text} ${value >= 1000 ? 'km' : 'm'}`;
}
