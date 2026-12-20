/**
 * Desktop shape labels from Styles.
 * Labels are bold white with a black outline. The size is the 14px menu
 * font plus 2.
 */

export const SHAPE_LABEL_COLOR = '#ffffff';
export const SHAPE_LABEL_BORDER = '#000000';
export const SHAPE_LABEL_STYLE = 'bold';
export const SHAPE_LABEL_SIZE_PX = 16;

const STYLE_ID = 'jmars-shape-label-style';

export function shapeLabelText(shape) {
  const name = shape?.attributes?.name;
  return typeof name === 'string' ? name.trim() : '';
}

function ensureLabelCss() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = [
    '.leaflet-tooltip.jmars-shape-label {',
    '  background: transparent;',
    '  border: none;',
    '  box-shadow: none;',
    `  color: ${SHAPE_LABEL_COLOR};`,
    `  font: ${SHAPE_LABEL_STYLE} ${SHAPE_LABEL_SIZE_PX}px sans-serif;`,
    `  text-shadow: -1px 0 ${SHAPE_LABEL_BORDER}, 1px 0 ${SHAPE_LABEL_BORDER}, 0 -1px ${SHAPE_LABEL_BORDER}, 0 1px ${SHAPE_LABEL_BORDER};`,
    '  padding: 0;',
    '}',
    '.leaflet-tooltip.jmars-shape-label::before { display: none; }'
  ].join('\n');
  document.head.appendChild(style);
}

/**
 * Show the shape name on the map. The name is assigned with textContent.
 * @param {object} layer
 * @param {string} text
 * @returns {HTMLElement|null}
 */
export function applyShapeLabel(layer, text) {
  if (!layer || typeof layer.bindTooltip !== 'function') return null;
  if (typeof layer.unbindTooltip === 'function') layer.unbindTooltip();
  const label = typeof text === 'string' ? text.trim() : '';
  if (!label) return null;
  ensureLabelCss();
  const el = document.createElement('span');
  el.textContent = label;
  layer.bindTooltip(el, {
    permanent: true,
    direction: 'center',
    offset: [8, 0],
    opacity: 1,
    className: 'jmars-shape-label',
    interactive: false
  });
  return el;
}

/**
 * Refresh map labels for every shape on the layer.
 * @param {{shapes?: Array<object>}} shapeLayer
 */
export function syncShapeLabels(shapeLayer) {
  const shapes = shapeLayer?.shapes || [];
  shapes.forEach(shape => {
    applyShapeLabel(shape.layer, shapeLabelText(shape));
  });
}
