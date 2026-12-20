/**
 * Desktop ground-track colors from GroundTrackLView.
 * The start color and the end color both begin as Color.yellow (#ffff00).
 * The centerline is 3 pixels wide. A blend follows Util.mixColor:
 * shortest-path HSB, with mix 0 equal to the start color and mix 1 equal
 * to the end color. A blank or non-hex entry keeps the previous color.
 */

export const DEFAULT_GROUND_TRACK_COLOR = '#ffff00';
export const DEFAULT_GROUND_TRACK_WEIGHT = 3;

export function normalizeGroundTrackColor(value, fallback = DEFAULT_GROUND_TRACK_COLOR) {
  const s = String(value ?? '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toLowerCase();
  return fallback;
}

export function mixGroundTrackColor(start, end, mix1) {
  const c0 = normalizeGroundTrackColor(start);
  const c1 = normalizeGroundTrackColor(end);
  const t = Number(mix1);
  if (!Number.isFinite(t)) return c0;
  if (c0 === c1) return c0;
  const hsb0 = rgbToHsb(c0);
  const hsb1 = rgbToHsb(c1);
  let h0 = hsb0.h;
  let h1 = hsb1.h;
  if (hsb0.s === 0) h0 = h1;
  else if (hsb1.s === 0) h1 = h0;
  const mix0 = 1 - t;
  let h = mix0 * h0 + t * h1;
  if (Math.abs(h0 - h1) > 0.5) {
    h = 1 - (Math.max(h0, h1) - Math.min(h0, h1));
    h *= (h1 > h0 ? mix0 : t);
    h += Math.max(h0, h1);
    if (h > 1) h -= 1;
  }
  const s = mix0 * hsb0.s + t * hsb1.s;
  const b = mix0 * hsb0.b + t * hsb1.b;
  return hsbToHex(h, s, b);
}

function rgbToHsb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const cmax = Math.max(r, g, b);
  const cmin = Math.min(r, g, b);
  const brightness = cmax / 255;
  const saturation = cmax === 0 ? 0 : (cmax - cmin) / cmax;
  let hue = 0;
  if (saturation !== 0) {
    const redc = (cmax - r) / (cmax - cmin);
    const greenc = (cmax - g) / (cmax - cmin);
    const bluec = (cmax - b) / (cmax - cmin);
    if (r === cmax) hue = bluec - greenc;
    else if (g === cmax) hue = 2 + redc - bluec;
    else hue = 4 + greenc - redc;
    hue /= 6;
    if (hue < 0) hue += 1;
  }
  return { h: hue, s: saturation, b: brightness };
}

function hsbToHex(h, s, b) {
  const hue = ((h % 1) + 1) % 1;
  const sat = Math.min(1, Math.max(0, s));
  const bri = Math.min(1, Math.max(0, b));
  const i = Math.floor(hue * 6);
  const f = hue * 6 - i;
  const p = bri * (1 - sat);
  const q = bri * (1 - f * sat);
  const t = bri * (1 - (1 - f) * sat);
  let r = 0;
  let g = 0;
  let bl = 0;
  switch (i % 6) {
    case 0: r = bri; g = t; bl = p; break;
    case 1: r = q; g = bri; bl = p; break;
    case 2: r = p; g = bri; bl = t; break;
    case 3: r = p; g = q; bl = bri; break;
    case 4: r = t; g = p; bl = bri; break;
    default: r = bri; g = p; bl = q; break;
  }
  const hex = (n) => Math.round(Math.min(1, Math.max(0, n)) * 255).toString(16).padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(bl)}`;
}
