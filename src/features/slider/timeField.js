/**
 * Desktop time entry from TimeField.
 * ET is kept as entered. UTC calendar strings become an instant.
 * SCLK and orbit are recognized, and their ephemeris conversion is left
 * for a spacecraft clock kernel.
 */

export const TIME_CRAFTS = ['MGS', 'ODY', 'MRO', 'MEX'];

const MONTHS = {
  JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5,
  JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11
};

const CLOCK = '(\\d{2}):(\\d{2}):(\\d{2})(?:\\.(\\d{1,3}))?';

function fail(kind, raw) {
  return { error: `Could not parse time (${kind}:${raw})` };
}

function isLeap(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function clockParts(match, start) {
  const hour = Number(match[start]);
  const minute = Number(match[start + 1]);
  const second = Number(match[start + 2]);
  const fraction = match[start + 3];
  if (hour > 23 || minute > 59 || second > 59) return null;
  const ms = fraction ? Number(fraction.padEnd(3, '0')) : 0;
  return { hour, minute, second, ms };
}

function dayOfYearToIso(year, doy, clock) {
  const max = isLeap(year) ? 366 : 365;
  if (doy < 1 || doy > max) return null;
  return new Date(Date.UTC(year, 0, doy, clock.hour, clock.minute, clock.second, clock.ms)).toISOString();
}

function parseUtc(raw) {
  let text = raw.trim();
  if (!text || text.endsWith('.')) text = text.replace(/\.$/, '');
  if (!text) return fail('utc', raw);

  const clockRe = new RegExp(CLOCK);
  let match = text.match(new RegExp(`^(\\d{4})-(\\d{3})T${CLOCK}$`, 'i'));
  if (match) {
    const clock = clockParts(match, 3);
    const iso = clock && dayOfYearToIso(Number(match[1]), Number(match[2]), clock);
    return iso ? { kind: 'utc', utc: iso } : fail('utc', raw);
  }

  match = text.match(new RegExp(`^(\\d{4})-(\\d{3})\\s*//\\s*${CLOCK}$`, 'i'));
  if (match) {
    const clock = clockParts(match, 3);
    const iso = clock && dayOfYearToIso(Number(match[1]), Number(match[2]), clock);
    return iso ? { kind: 'utc', utc: iso } : fail('utc', raw);
  }

  match = text.match(new RegExp(`^(\\d{4})/(\\d{2})/(\\d{2})-${CLOCK}$`));
  if (match) {
    const clock = clockParts(match, 4);
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (!clock || month < 1 || month > 12 || day < 1 || day > 31) return fail('utc', raw);
    const utc = new Date(Date.UTC(year, month - 1, day, clock.hour, clock.minute, clock.second, clock.ms));
    if (utc.getUTCMonth() !== month - 1 || utc.getUTCDate() !== day) return fail('utc', raw);
    return { kind: 'utc', utc: utc.toISOString() };
  }

  match = text.match(new RegExp(`^(\\d{4})\\s+([A-Za-z]{3})\\s+(\\d{1,2})\\s+${CLOCK}$`, 'i'));
  if (match) {
    const month = MONTHS[match[2].toUpperCase()];
    const clock = clockParts(match, 4);
    const year = Number(match[1]);
    const day = Number(match[3]);
    if (month == null || !clock || day < 1 || day > 31) return fail('utc', raw);
    const utc = new Date(Date.UTC(year, month, day, clock.hour, clock.minute, clock.second, clock.ms));
    if (utc.getUTCMonth() !== month || utc.getUTCDate() !== day) return fail('utc', raw);
    return { kind: 'utc', utc: utc.toISOString() };
  }

  return fail('utc', raw);
}

function parseEt(raw) {
  const text = raw.trim();
  if (!text || !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)) return fail('et', raw);
  const et = Number(text);
  if (!Number.isFinite(et)) return fail('et', raw);
  return { kind: 'et', et };
}

function parseSclk(raw) {
  let text = raw.trim();
  if (text.endsWith('/')) text = text.slice(0, -1);
  const slash = text.indexOf('/');
  if (slash !== -1) text = text.slice(slash + 1);
  if (!text) return fail('sclk', raw);
  const sclk = Number(text);
  if (!Number.isFinite(sclk)) return fail('sclk', raw);
  return {
    kind: 'sclk',
    sclk,
    note: 'Spacecraft clock. Ephemeris conversion needs a clock kernel.'
  };
}

function parseOrbit(raw) {
  const text = raw.trim();
  if (!text) return fail('orbit', raw);
  const plus = text.indexOf('+');
  const orbitText = plus === -1 ? text : text.slice(0, plus);
  if (!/^\d+$/.test(orbitText)) return fail('orbit', raw);
  let offsetSeconds = 0;
  if (plus !== -1 && plus + 1 < text.length) {
    const tokens = text.slice(plus + 1).trim().split(/[: ]+/).filter(Boolean);
    if (tokens.length > 3) return fail('orbit', raw);
    for (const token of tokens) {
      if (!/^\d+(?:\.\d+)?$/.test(token)) return fail('orbit', raw);
      offsetSeconds = offsetSeconds * 60 + Number(token);
    }
  }
  return {
    kind: 'orbit',
    orbit: Number(orbitText),
    offsetSeconds,
    note: 'Orbit and offset. Ephemeris conversion needs a clock kernel.'
  };
}

/**
 * Parse a desktop time string.
 * @param {string} text
 * @returns {object|null}
 */
export function parseDesktopTime(text) {
  const original = String(text ?? '').trim();
  if (!original) return null;
  let txt = original.toUpperCase();
  let craft = null;
  for (const tag of TIME_CRAFTS) {
    if (txt.startsWith(`${tag}:`)) {
      craft = tag;
      txt = txt.slice(tag.length + 1);
      break;
    }
  }

  let parsed;
  if (txt.startsWith('ET:')) parsed = parseEt(txt.slice(3));
  else if (txt.startsWith('SCLK:')) parsed = parseSclk(txt.slice(5));
  else if (txt.startsWith('ORBIT:')) parsed = parseOrbit(txt.slice(6));
  else if (txt.startsWith('UTC:')) parsed = parseUtc(txt.slice(4));
  else if (txt.includes('+')) parsed = parseOrbit(txt);
  else if (txt.includes(':')) parsed = parseUtc(txt);
  else if (txt.includes('/')) parsed = parseSclk(txt);
  else parsed = parseEt(txt);

  if (parsed && !parsed.error) parsed.craft = craft;
  return parsed;
}

/**
 * One-line readout for a parsed time.
 * @param {object|null} parsed
 * @returns {string}
 */
export function formatDesktopTime(parsed) {
  if (!parsed) return 'Enter ET, UTC, SCLK, or orbit.';
  if (parsed.error) return parsed.error;
  const craft = parsed.craft ? ` (${parsed.craft})` : '';
  if (parsed.kind === 'et') return `ET ${parsed.et}${craft}`;
  if (parsed.kind === 'utc') return `UTC ${parsed.utc}${craft}`;
  if (parsed.kind === 'sclk') return `SCLK ${parsed.sclk}${craft}. ${parsed.note}`;
  return `Orbit ${parsed.orbit} + ${parsed.offsetSeconds} s${craft}. ${parsed.note}`;
}

/**
 * Add the time field under the Mars time panel.
 * @param {ParentNode} [root]
 * @returns {HTMLElement|null}
 */
export function installDesktopTimeField(root = document) {
  const host = root.querySelector?.('#time-slider-container') || root.getElementById?.('time-slider-container');
  if (!host || host.querySelector('#jmars-time-field')) return host?.querySelector('#jmars-time-field') || null;

  const wrap = document.createElement('div');
  wrap.style.cssText = 'margin-top:8px;';

  const label = document.createElement('label');
  label.htmlFor = 'jmars-time-field';
  label.textContent = 'Time';
  label.style.cssText = 'display:block; font-size:11px; color:#cbd5e1; margin-bottom:3px;';

  const input = document.createElement('input');
  input.id = 'jmars-time-field';
  input.type = 'text';
  input.autocomplete = 'off';
  input.placeholder = 'ET, UTC, SCLK, or orbit';
  input.setAttribute('aria-label', 'Desktop time field');
  input.style.cssText = 'width:100%; box-sizing:border-box; padding:4px; font-size:11px; background:#0f172a; color:#f8fafc; border:1px solid #334155; border-radius:3px;';

  const result = document.createElement('div');
  result.id = 'jmars-time-field-result';
  result.style.cssText = 'font-size:11px; color:#94a3b8; margin-top:4px; line-height:1.4;';
  result.textContent = formatDesktopTime(null);

  input.addEventListener('input', () => {
    result.textContent = formatDesktopTime(parseDesktopTime(input.value));
  });

  wrap.appendChild(label);
  wrap.appendChild(input);
  wrap.appendChild(result);
  host.appendChild(wrap);
  return input;
}
