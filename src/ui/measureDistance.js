/**
 * Desktop measure status line.
 * While a line is measured, the status bar shows
 * `DISTANCE   |   <degrees>° = <kilometers> KM  `.
 * Fraction digits follow the desktop rule: just finer than one pixel
 * at the current pixels-per-degree, using the body's equatorial radius
 * for the kilometer places.
 */

import { EVENTS } from '../constants.js';
import { BODIES } from '../util/geo.js';
import { jmarsState } from '../jmars-state.js';

export function pixelsPerDegree(zoom) {
  const z = Number(zoom);
  if (!Number.isFinite(z)) return 0;
  return (256 * Math.pow(2, z)) / 180;
}

/**
 * @param {number} ppd
 * @param {number} unitsPerDegree
 * @returns {number}
 */
export function fractionDigitsForUnits(ppd, unitsPerDegree) {
  const pix = Number(ppd);
  const per = Number(unitsPerDegree);
  if (!Number.isFinite(pix) || pix <= 0 || !Number.isFinite(per) || per <= 0) return 0;
  const pixPerUnit = pix / per;
  if (pixPerUnit <= 0) return 0;
  return Math.max(0, Math.round(Math.log(pixPerUnit) / Math.log(10) + 0.5));
}

function formatFixed(value, digits) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  return n.toFixed(digits);
}

/**
 * @param {number} degrees
 * @param {number} kilometers
 * @param {number} ppd
 * @param {number} equatorialRadiusKm
 * @returns {string}
 */
export function formatDesktopDistance(degrees, kilometers, ppd, equatorialRadiusKm) {
  const radius = Number(equatorialRadiusKm);
  const kmPerDeg = Number.isFinite(radius) && radius > 0 ? (2 * Math.PI * radius) / 360 : 1;
  const degDigits = fractionDigitsForUnits(ppd, 1);
  const kmDigits = fractionDigitsForUnits(ppd, kmPerDeg);
  return `DISTANCE   |   ${formatFixed(degrees, degDigits)}\u00B0 = ${formatFixed(kilometers, kmDigits)} KM  `;
}

function angularSeparationDegrees(a, b) {
  const lat1 = Number(a?.lat) * Math.PI / 180;
  const lat2 = Number(b?.lat) * Math.PI / 180;
  const dLat = lat2 - lat1;
  const dLng = (Number(b?.lng) - Number(a?.lng)) * Math.PI / 180;
  if (![lat1, lat2, dLat, dLng].every(Number.isFinite)) return 0;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h))) * 180 / Math.PI;
}

/**
 * @param {Array<{lat:number, lng:number}>} points
 * @returns {number}
 */
export function pathAngularDegrees(points) {
  if (!Array.isArray(points) || points.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += angularSeparationDegrees(points[i - 1], points[i]);
  }
  return total;
}

function pointsOf(measurement) {
  if (Array.isArray(measurement?.latlngs)) {
    return measurement.latlngs.map(point => ({
      lat: Number(point.lat),
      lng: Number(point.lng ?? point.lon)
    }));
  }
  const layer = measurement?.layer;
  if (layer && typeof layer.getLatLngs === 'function') {
    let raw = layer.getLatLngs();
    if (Array.isArray(raw) && Array.isArray(raw[0])) raw = raw[0];
    if (!Array.isArray(raw)) return [];
    return raw.map(point => ({
      lat: Number(point.lat),
      lng: Number(point.lng ?? point.lon)
    }));
  }
  return [];
}

function equatorialRadiusKm() {
  const key = String(jmarsState.get('body') || 'mars').toLowerCase();
  const body = BODIES[key] || BODIES.mars;
  const radius = Number(body?.equatorialRadius ?? body?.meanRadius);
  return Number.isFinite(radius) ? radius : 3396.2;
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installMeasureDistance(map) {
  if (!map || typeof document === 'undefined') return null;
  const bar = document.getElementById('status-bar');
  if (!bar || bar.querySelector('#measure-distance-readout')) return null;

  const readout = document.createElement('span');
  readout.id = 'measure-distance-readout';
  readout.setAttribute('role', 'status');
  readout.style.cssText = 'margin-left:8px; font:12px/1.4 monospace; color:#f8fafc;';
  bar.appendChild(readout);

  let last = null;

  function render() {
    if (!last) {
      readout.textContent = '';
      return;
    }
    readout.textContent = formatDesktopDistance(
      last.degrees,
      last.kilometers,
      pixelsPerDegree(map.getZoom()),
      equatorialRadiusKm()
    );
  }

  function onMeasurements(event) {
    const list = Array.isArray(event.detail) ? event.detail : [];
    const line = [...list].reverse().find(item => item && item.type === 'Line');
    if (!line || !Number.isFinite(Number(line.value))) {
      last = null;
      render();
      return;
    }
    last = {
      degrees: pathAngularDegrees(pointsOf(line)),
      kilometers: Number(line.value) / 1000
    };
    render();
  }

  function onZoom() {
    render();
  }

  document.addEventListener(EVENTS.MEASURE_UPDATED, onMeasurements);
  map.on('zoomend', onZoom);

  return {
    detach() {
      document.removeEventListener(EVENTS.MEASURE_UPDATED, onMeasurements);
      map.off('zoomend', onZoom);
      readout.remove();
    }
  };
}
