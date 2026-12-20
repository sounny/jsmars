/**
 * Desktop shape points from Styles.
 * A point is a 3px square with a red fill and a white outline.
 */

import { EVENTS } from '../../constants.js';

export const SHAPE_POINT_SIZE = 3;
export const SHAPE_POINT_FILL = '#ff0000';
export const SHAPE_POINT_OUTLINE = '#ffffff';

let installed = false;

export function desktopPointMarkup() {
  return `<span style="display:block;width:${SHAPE_POINT_SIZE}px;height:${SHAPE_POINT_SIZE}px;background:${SHAPE_POINT_FILL};border:1px solid ${SHAPE_POINT_OUTLINE};box-sizing:border-box;"></span>`;
}

export function desktopPointIcon(divIcon) {
  return divIcon({
    className: 'jmars-shape-point',
    html: desktopPointMarkup(),
    iconSize: [SHAPE_POINT_SIZE, SHAPE_POINT_SIZE],
    iconAnchor: [SHAPE_POINT_SIZE / 2, SHAPE_POINT_SIZE / 2]
  });
}

/**
 * Replace a Leaflet marker icon with the desktop point.
 * Path layers are left unchanged.
 * @param {object} layer
 * @returns {boolean}
 */
export function applyDesktopPoint(layer) {
  if (!layer || typeof layer.setIcon !== 'function' || typeof layer.setStyle === 'function') return false;
  const divIcon = typeof L !== 'undefined' && L.divIcon ? L.divIcon.bind(L) : null;
  if (!divIcon) return false;
  layer.setIcon(desktopPointIcon(divIcon));
  return true;
}

export function installShapePoints() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  document.addEventListener(EVENTS.SHAPE_CREATED, (event) => {
    const shape = event.detail;
    if (shape?.type === 'marker') applyDesktopPoint(shape.layer);
  });
}
