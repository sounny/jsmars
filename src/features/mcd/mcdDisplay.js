/**
 * Desktop MCD data-point display from MCDDataPoint and MCDLView.
 * Points are shown, labels are shown, the fill is white, the outline
 * is black, and the label is white at 12px. Label sizes are 10–18.
 * The first name is "MCD Point 1". A blank name or a name already in
 * use is rejected. The marker is an 8px circle.
 */

export const MCD_LABEL_SIZES = [10, 11, 12, 13, 14, 15, 16, 17, 18];
export const DEFAULT_MCD_FILL = '#ffffff';
export const DEFAULT_MCD_OUTLINE = '#000000';
export const DEFAULT_MCD_LABEL_COLOR = '#ffffff';
export const DEFAULT_MCD_LABEL_SIZE = 12;
export const DEFAULT_MCD_SHOW_POINT = true;
export const DEFAULT_MCD_SHOW_LABEL = true;

export function defaultMcdDisplay() {
  return {
    showPoint: DEFAULT_MCD_SHOW_POINT,
    showLabel: DEFAULT_MCD_SHOW_LABEL,
    fill: DEFAULT_MCD_FILL,
    outline: DEFAULT_MCD_OUTLINE,
    labelColor: DEFAULT_MCD_LABEL_COLOR,
    labelSize: DEFAULT_MCD_LABEL_SIZE
  };
}

export function defaultMcdPointName(count) {
  const n = Number.isFinite(count) && count >= 0 ? Math.floor(count) + 1 : 1;
  return `MCD Point ${n}`;
}

export function normalizeMcdLabelSize(value, fallback = DEFAULT_MCD_LABEL_SIZE) {
  const n = typeof value === 'string' ? Number(value.trim()) : Number(value);
  if (!Number.isInteger(n) || !MCD_LABEL_SIZES.includes(n)) return fallback;
  return n;
}

export function normalizeMcdColor(value, fallback) {
  const s = String(value ?? '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toLowerCase();
  return fallback;
}

export function uniqueMcdName(name, existingNames) {
  const trimmed = String(name ?? '').trim();
  if (!trimmed) return { ok: false, reason: 'blank' };
  const names = Array.isArray(existingNames) ? existingNames : [];
  if (names.some((existing) => existing === trimmed)) return { ok: false, reason: 'duplicate' };
  return { ok: true, name: trimmed };
}
