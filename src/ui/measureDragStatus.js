/**
 * Desktop distance line while a line measurement is being drawn.
 * From the first vertex until the draw stops, the status bar shows
 * `DISTANCE   |   <degrees>° = <kilometers> KM  `.
 * Degrees are the great-circle length of the vertices plus the pointer.
 * Kilometers use the body's equatorial radius. Fraction digits follow
 * the current pixels per degree. The line clears when the draw stops.
 */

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

/**
 * @param {number} degrees
 * @param {number} kilometers
 * @param {number} ppd
 * @param {number} equatorialRadiusKm
 * @returns {string}
 */
export function formatDragDistance(degrees, kilometers, ppd, equatorialRadiusKm) {
  const km = Number(kilometers);
  const deg = Number(degrees);
  if (!Number.isFinite(km) || km <= 0 || !Number.isFinite(deg)) return '';
  const radius = Number(equatorialRadiusKm);
  const kmPerDeg = Number.isFinite(radius) && radius > 0 ? (2 * Math.PI * radius) / 360 : 1;
  const degDigits = fractionDigitsForUnits(ppd, 1);
  const kmDigits = fractionDigitsForUnits(ppd, kmPerDeg);
  return `DISTANCE   |   ${deg.toFixed(degDigits)}\u00B0 = ${km.toFixed(kmDigits)} KM  `;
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

function equatorialRadiusKm() {
  const key = String(jmarsState.get('body') || 'mars').toLowerCase();
  const body = BODIES[key] || BODIES.mars;
  const radius = Number(body?.equatorialRadius ?? body?.meanRadius);
  return Number.isFinite(radius) ? radius : 3396.2;
}

function pointsFromLayers(layers) {
  const points = [];
  const push = (layer) => {
    const latlng = typeof layer?.getLatLng === 'function' ? layer.getLatLng() : layer;
    const lat = Number(latlng?.lat);
    const lng = Number(latlng?.lng ?? latlng?.lon);
    if (Number.isFinite(lat) && Number.isFinite(lng)) points.push({ lat, lng });
  };
  if (layers && typeof layers.eachLayer === 'function') layers.eachLayer(push);
  else if (Array.isArray(layers)) layers.forEach(push);
  return points;
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installMeasureDragStatus(map) {
  if (!map || typeof map.on !== 'function' || map._jsmarsMeasureDrag) return null;
  if (typeof document === 'undefined') return null;
  const bar = document.getElementById('status-bar');
  if (!bar || bar.querySelector('#measure-drag-readout')) return null;

  const readout = document.createElement('span');
  readout.id = 'measure-drag-readout';
  readout.setAttribute('role', 'status');
  readout.style.cssText = 'margin-left:8px; font:12px/1.4 monospace; color:#f8fafc; white-space:pre;';
  bar.appendChild(readout);

  let drawing = false;
  let vertices = [];

  function render(cursor) {
    if (!drawing) {
      readout.textContent = '';
      return;
    }
    const path = cursor ? vertices.concat([cursor]) : vertices.slice();
    const degrees = pathAngularDegrees(path);
    const kilometers = degrees * (2 * Math.PI * equatorialRadiusKm()) / 360;
    readout.textContent = formatDragDistance(
      degrees,
      kilometers,
      pixelsPerDegree(map.getZoom()),
      equatorialRadiusKm()
    );
  }

  function onStart(event) {
    drawing = event?.layerType === 'polyline';
    vertices = [];
    render(null);
  }

  function onVertex(event) {
    if (!drawing) return;
    vertices = pointsFromLayers(event?.layers);
    render(null);
  }

  function onMove(event) {
    if (!drawing) return;
    const latlng = event?.latlng;
    if (!latlng) return;
    render({ lat: Number(latlng.lat), lng: Number(latlng.lng) });
  }

  function onStop() {
    drawing = false;
    vertices = [];
    render(null);
  }

  map.on('draw:drawstart', onStart);
  map.on('draw:drawvertex', onVertex);
  map.on('mousemove', onMove);
  map.on('draw:drawstop', onStop);
  map._jsmarsMeasureDrag = true;

  return {
    detach() {
      map.off('draw:drawstart', onStart);
      map.off('draw:drawvertex', onVertex);
      map.off('mousemove', onMove);
      map.off('draw:drawstop', onStop);
      delete map._jsmarsMeasureDrag;
      readout.remove();
    }
  };
}
