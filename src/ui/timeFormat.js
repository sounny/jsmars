/**
 * Desktop View → Default time format.
 * ET is seconds past J2000, using the same TT−UTC offset as the rest of
 * JSMARS. Orbit+Offset and Sclk need a spacecraft clock, so they stay labeled
 * instead of showing a made-up number.
 */

export const TIME_FORMAT_LABEL = 'Default time format';
export const TIME_FORMAT_STORAGE_KEY = 'jsmars.timeFormat';
export const TT_MINUS_UTC_SECONDS = 69.184;
export const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0);
export const TIME_FORMATS = [
  { id: 'et', label: 'ET' },
  { id: 'utc', label: 'UTC' },
  { id: 'orbit', label: 'Orbit+Offset' },
  { id: 'sclk', label: 'Sclk' }
];
export const ORBIT_UNAVAILABLE = 'Orbit+Offset needs a spacecraft clock.';
export const SCLK_UNAVAILABLE = 'Sclk needs a spacecraft clock.';

/**
 * @param {string} formatId
 * @returns {string}
 */
export function normalizeTimeFormat(formatId) {
  return TIME_FORMATS.some((item) => item.id === formatId) ? formatId : 'et';
}

/**
 * @param {Date|number|string} date
 * @param {string} formatId
 * @returns {string}
 */
export function formatDefaultTime(date, formatId) {
  const when = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(when.getTime())) return '';
  if (formatId === 'utc') {
    return `utc:${when.toISOString().slice(0, 19).replace('T', ' ')}`;
  }
  if (formatId === 'et') {
    const et = (when.getTime() - J2000_MS) / 1000 + TT_MINUS_UTC_SECONDS;
    return `et:${Math.trunc(et)}`;
  }
  if (formatId === 'orbit') return ORBIT_UNAVAILABLE;
  if (formatId === 'sclk') return SCLK_UNAVAILABLE;
  return '';
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installTimeFormat(map) {
  if (!map || map._jsmarsTimeFormat || typeof document === 'undefined') return null;
  const host = document.querySelector('.map-options-container');
  if (!host || document.getElementById('time-format')) return null;

  const wrap = document.createElement('div');
  wrap.id = 'time-format';
  wrap.style.cssText = 'display:flex;flex-direction:column;gap:6px;padding:8px;';

  const label = document.createElement('label');
  label.htmlFor = 'time-format-select';
  label.textContent = TIME_FORMAT_LABEL;
  label.style.cssText = 'font:600 13px/1.3 system-ui,sans-serif;color:#e2e8f0;';

  const select = document.createElement('select');
  select.id = 'time-format-select';
  select.title = TIME_FORMAT_LABEL;
  select.setAttribute('aria-label', TIME_FORMAT_LABEL);
  select.style.cssText = 'min-width:44px;min-height:44px;padding:0 8px;border:1px solid #334155;border-radius:4px;background:#0f172a;color:#e2e8f0;font:13px/1 system-ui,sans-serif;';

  for (const format of TIME_FORMATS) {
    const option = document.createElement('option');
    option.value = format.id;
    option.textContent = format.label;
    select.appendChild(option);
  }

  let stored = 'et';
  try {
    stored = normalizeTimeFormat(localStorage.getItem(TIME_FORMAT_STORAGE_KEY));
  } catch {
    stored = 'et';
  }
  select.value = stored;

  const readout = document.createElement('div');
  readout.id = 'time-format-readout';
  readout.setAttribute('role', 'status');
  readout.setAttribute('aria-live', 'polite');
  readout.style.cssText = 'min-height:1.2em;font:600 13px/1.4 ui-monospace,monospace;color:#f8fafc;';

  function update() {
    readout.textContent = formatDefaultTime(new Date(), select.value);
  }

  select.addEventListener('change', () => {
    try {
      localStorage.setItem(TIME_FORMAT_STORAGE_KEY, select.value);
    } catch {
      /* private mode can reject storage; the readout still updates */
    }
    update();
  });

  wrap.append(label, select, readout);
  host.insertBefore(wrap, host.firstChild);
  update();
  const timer = setInterval(update, 1000);
  map._jsmarsTimeFormat = true;

  return {
    detach() {
      clearInterval(timer);
      wrap.remove();
      delete map._jsmarsTimeFormat;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleTimeFormat() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installTimeFormat(map);
  }, 0);
}
