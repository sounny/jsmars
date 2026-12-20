/**
 * Desktop shape-layer defaults from ShapeLayerStyles and Styles.
 * Outlines are white, fills are solid red, and the line width is 1.
 */

export const SHAPE_LINE_COLOR = '#ffffff';
export const SHAPE_FILL_COLOR = '#ff0000';
export const SHAPE_LINE_WIDTH = 1;
export const SHAPE_POINT_SIZE = 3;
export const SHAPE_FILL_OPACITY = 1;

export function defaultShapeStyle() {
  return {
    color: SHAPE_LINE_COLOR,
    fillColor: SHAPE_FILL_COLOR,
    weight: SHAPE_LINE_WIDTH,
    opacity: 1,
    fillOpacity: SHAPE_FILL_OPACITY,
    pointSize: SHAPE_POINT_SIZE
  };
}

/**
 * Apply the desktop shape style to a drawn Leaflet layer.
 * Markers without setStyle are left unchanged.
 * @param {object} layer
 * @returns {boolean}
 */
export function applyDesktopShapeStyle(layer) {
  if (!layer || typeof layer.setStyle !== 'function') return false;
  const style = defaultShapeStyle();
  layer.setStyle({
    color: style.color,
    fillColor: style.fillColor,
    weight: style.weight,
    opacity: style.opacity,
    fillOpacity: style.fillOpacity
  });
  return true;
}
