/**
 * Desktop cursor status line.
 * While the pointer is over the map, the status bar shows
 * `OCENTRIC  <lat>°N, <lon>°E ` (south uses S).
 * Latitude is rounded to the nearest thousandth of a degree.
 * Both numbers keep at most three fraction digits, with ties
 * rounded to the even digit, matching the desktop cursor formatter.
 * Longitude is east-positive and wrapped into 0–360.
 */

/**
 * @param {number} value
 * @returns {string}
 */
export function formatDesktopNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  const sign = n < 0 ? '-' : '';
  const scaled = Math.abs(n) * 1000;
  const base = Math.floor(scaled + 1e-8);
  const frac = scaled - base;
  let digits = base;
  if (frac > 0.5 + 1e-8) digits = base + 1;
  else if (Math.abs(frac - 0.5) <= 1e-8) digits = (base % 2 === 0) ? base : base + 1;
  const whole = Math.floor(digits / 1000);
  const fraction = digits % 1000;
  if (fraction === 0) return sign + String(whole);
  const fractionText = String(fraction).padStart(3, '0').replace(/0+$/, '');
  return `${sign}${whole}.${fractionText}`;
}

/**
 * @param {number} latitude
 * @returns {number}
 */
export function roundLatitudeThousandth(latitude) {
  const n = Number(latitude);
  if (!Number.isFinite(n)) return NaN;
  return Math.round(n / 0.001) * 0.001;
}

/**
 * @param {number} longitude East-positive degrees
 * @returns {number}
 */
export function eastLongitude360(longitude) {
  const n = Number(longitude);
  if (!Number.isFinite(n)) return NaN;
  return ((n % 360) + 360) % 360;
}

/**
 * @param {number} latitude
 * @param {number} longitude
 * @returns {string}
 */
export function formatDesktopCursor(latitude, longitude) {
  const lat = roundLatitudeThousandth(latitude);
  const lon = eastLongitude360(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return '';
  const hemisphere = lat < 0 ? 'S' : 'N';
  return `OCENTRIC  ${formatDesktopNumber(Math.abs(lat))}\u00B0${hemisphere}, ${formatDesktopNumber(lon)}\u00B0E `;
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installCursorStatus(map) {
  if (!map || typeof map.on !== 'function' || map._jsmarsCursorStatus) return null;
  if (typeof document === 'undefined') return null;
  const bar = document.getElementById('status-bar');
  if (!bar || bar.querySelector('#cursor-status-readout')) return null;

  const readout = document.createElement('span');
  readout.id = 'cursor-status-readout';
  readout.setAttribute('role', 'status');
  readout.style.cssText = 'margin-left:8px; font:12px/1.4 monospace; color:#f8fafc; white-space:pre;';
  bar.appendChild(readout);

  function onMove(event) {
    const latlng = event?.latlng;
    readout.textContent = formatDesktopCursor(latlng?.lat, latlng?.lng);
  }

  map.on('mousemove', onMove);
  map._jsmarsCursorStatus = true;

  return {
    detach() {
      map.off('mousemove', onMove);
      delete map._jsmarsCursorStatus;
      readout.remove();
    }
  };
}
