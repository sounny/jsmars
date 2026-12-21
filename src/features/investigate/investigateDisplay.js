/**
 * Desktop DataSpike display defaults from Investigate DataSpike.
 * The first spike is named "Spike 0". Markers are shown as an 8px
 * circle with a green fill and a black outline. Labels are on,
 * white, and 15px. Style is Circle or Square. Label sizes are 10–20.
 * A blank name is rejected, and a name already in use is rejected.
 */

export const SPIKE_SHAPES = ['Circle', 'Square'];
export const SPIKE_LABEL_SIZES = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

export const DEFAULT_SPIKE_SHAPE = 'Circle';
export const DEFAULT_SPIKE_FILL = '#00ff00';
export const DEFAULT_SPIKE_OUTLINE = '#000000';
export const DEFAULT_SPIKE_LABEL_COLOR = '#ffffff';
export const DEFAULT_SPIKE_SHOW_MARKER = true;
export const DEFAULT_SPIKE_SHOW_LABEL = true;
export const DEFAULT_SPIKE_LABEL_SIZE = 15;

export function defaultInvestigateDisplay() {
  return {
    shape: DEFAULT_SPIKE_SHAPE,
    fill: DEFAULT_SPIKE_FILL,
    outline: DEFAULT_SPIKE_OUTLINE,
    labelColor: DEFAULT_SPIKE_LABEL_COLOR,
    showMarker: DEFAULT_SPIKE_SHOW_MARKER,
    showLabel: DEFAULT_SPIKE_SHOW_LABEL,
    labelSize: DEFAULT_SPIKE_LABEL_SIZE
  };
}

export function defaultSpikeName(count) {
  const n = Number.isFinite(count) && count >= 0 ? Math.floor(count) : 0;
  return `Spike ${n}`;
}

export function normalizeSpikeShape(value, fallback = DEFAULT_SPIKE_SHAPE) {
  const key = String(value ?? '').trim().toLowerCase();
  if (key === 'circle') return 'Circle';
  if (key === 'square') return 'Square';
  return fallback;
}

export function normalizeSpikeLabelSize(value, fallback = DEFAULT_SPIKE_LABEL_SIZE) {
  const n = typeof value === 'string' ? Number(value.trim()) : Number(value);
  if (!Number.isInteger(n) || !SPIKE_LABEL_SIZES.includes(n)) return fallback;
  return n;
}

export function normalizeSpikeColor(value, fallback) {
  const s = String(value ?? '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toLowerCase();
  return fallback;
}

export function uniqueSpikeName(name, existingNames) {
  const trimmed = String(name ?? '').trim();
  if (!trimmed) return { ok: false, reason: 'blank' };
  const names = Array.isArray(existingNames) ? existingNames : [];
  if (names.some((existing) => existing === trimmed)) return { ok: false, reason: 'duplicate' };
  return { ok: true, name: trimmed };
}
