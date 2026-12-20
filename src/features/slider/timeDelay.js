/**
 * Desktop map-slider movie delay from SliderFocusPanel.
 * The spinner runs from 0.5 to 5.0 seconds in steps of 0.5.
 * The initial delay is 1 second (movieSpeed = 1000 ms).
 * A blank or any other value keeps the previous delay.
 */

export const TIME_DELAY_SECONDS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
export const DEFAULT_TIME_DELAY_SECONDS = 1;

export function normalizeTimeDelay(value, fallback = DEFAULT_TIME_DELAY_SECONDS) {
  if (typeof value === 'string' && value.trim() === '') return fallback;
  const n = Number(typeof value === 'string' ? value.trim() : value);
  if (!Number.isFinite(n)) return fallback;
  const match = TIME_DELAY_SECONDS.find((step) => Math.abs(step - n) < 1e-6);
  return match == null ? fallback : match;
}

export function timeDelayMs(seconds) {
  return Math.round(normalizeTimeDelay(seconds) * 1000);
}
