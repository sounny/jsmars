/**
 * @module NorthArrow
 * @description Desktop JMARS north arrow (NorthArrow.java / NorthSettings).
 * Size 1–5 maps to scale = 1 + (size − 1) * 0.2. The outline is a 36×50
 * arrow (before scale) with a notch at 30px. The right half is filled by
 * default; the left half is open. An optional bold "N" sits under the tip.
 */

export const NORTH_ARROW_DEFAULTS = Object.freeze({
  fillLeft: false,
  fillRight: true,
  arrowSize: 1,
  outlineSize: 2,
  arrowColor: '#000000',
  textColor: '#000000',
  fontSize: 16,
  showText: true
});

const OUTLINE_SIZES = [2, 3, 4, 5];
const FONT_SIZES = [16, 20, 24, 28, 32];
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/**
 * Desktop size-to-scale: scale = 1 + (size - 1) * 0.2
 * @param {number} size
 * @returns {number}
 */
export function sizeToScale(size) {
  const n = clampInt(size, 1, 5, 1);
  return 1 + (n - 1) * 0.2;
}

/**
 * @param {object} [raw]
 * @returns {typeof NORTH_ARROW_DEFAULTS}
 */
export function normalizeNorthArrowSettings(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    fillLeft: src.fillLeft === true,
    fillRight: src.fillRight !== false,
    arrowSize: clampInt(src.arrowSize, 1, 5, 1),
    outlineSize: OUTLINE_SIZES.includes(Number(src.outlineSize)) ? Number(src.outlineSize) : 2,
    arrowColor: HEX_COLOR.test(src.arrowColor || '') ? src.arrowColor : '#000000',
    textColor: HEX_COLOR.test(src.textColor || '') ? src.textColor : '#000000',
    fontSize: FONT_SIZES.includes(Number(src.fontSize)) ? Number(src.fontSize) : 16,
    showText: src.showText !== false
  };
}

/**
 * Arrow vertices in the desktop coordinate system (y down, origin at center).
 * @param {number} size
 * @returns {{scale:number, tip:number[], botLeft:number[], botCenter:number[], botRight:number[], outline:string, left:string, right:string}}
 */
export function northArrowGeometry(size) {
  const scale = sizeToScale(size);
  const height = 50;
  const width = 36;
  const midHeight = 30;
  const startX = 0;
  const startY = -height * scale / 2;
  const tip = [startX, startY];
  const botLeft = [startX - scale * width / 2, startY + scale * height];
  const botCenter = [startX, startY + scale * midHeight];
  const botRight = [startX + scale * width / 2, startY + scale * height];
  return {
    scale,
    tip,
    botLeft,
    botCenter,
    botRight,
    outline: polygonPath([botLeft, tip, botRight, botCenter]),
    left: polygonPath([botLeft, tip, botCenter]),
    right: polygonPath([tip, botRight, botCenter])
  };
}

/**
 * Build the arrow SVG with DOM APIs. Colors and the "N" are never interpolated into HTML.
 * @param {object} [rawSettings]
 * @returns {SVGSVGElement}
 */
export function buildNorthArrowSvg(rawSettings) {
  const settings = normalizeNorthArrowSettings(rawSettings);
  const geo = northArrowGeometry(settings.arrowSize);
  const pad = settings.outlineSize + 6;
  const top = geo.tip[1] - pad;
  const bottom = geo.botLeft[1] + (settings.showText ? settings.fontSize * 1.15 : pad);
  const left = geo.botLeft[0] - pad;
  const right = geo.botRight[0] + pad;

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `${num(left)} ${num(top)} ${num(right - left)} ${num(bottom - top)}`);
  svg.setAttribute('width', String(Math.ceil(right - left)));
  svg.setAttribute('height', String(Math.ceil(bottom - top)));
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'North arrow');

  const outline = pathEl(geo.outline);
  outline.setAttribute('fill', 'none');
  outline.setAttribute('stroke', settings.arrowColor);
  outline.setAttribute('stroke-width', String(settings.outlineSize));
  outline.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(outline);

  if (settings.fillLeft) {
    const leftPath = pathEl(geo.left);
    leftPath.setAttribute('fill', settings.arrowColor);
    leftPath.setAttribute('stroke', 'none');
    leftPath.dataset.half = 'left';
    svg.appendChild(leftPath);
  }
  if (settings.fillRight) {
    const rightPath = pathEl(geo.right);
    rightPath.setAttribute('fill', settings.arrowColor);
    rightPath.setAttribute('stroke', 'none');
    rightPath.dataset.half = 'right';
    svg.appendChild(rightPath);
  }

  if (settings.showText) {
    const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    label.setAttribute('x', '0');
    label.setAttribute('y', num(geo.botLeft[1] + settings.fontSize * 0.85));
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('fill', settings.textColor);
    label.setAttribute('font-size', String(settings.fontSize));
    label.setAttribute('font-weight', '700');
    label.setAttribute('font-family', 'Dialog, sans-serif');
    label.textContent = 'N';
    svg.appendChild(label);
  }

  return svg;
}

export class NorthArrow {
  /**
   * @param {L.Map} map
   * @param {object} [options]
   * @param {string} [options.position='bottomright']
   */
  constructor(map, options = {}) {
    this.map = map;
    this.options = Object.assign({ position: 'bottomright' }, options);
    this.control = null;
    this.container = null;
    this.settings = normalizeNorthArrowSettings(NORTH_ARROW_DEFAULTS);
  }

  /**
   * Show the arrow. Safe to call again when settings change.
   * @param {object} [settings]
   */
  add(settings) {
    if (!this.map) return;
    if (settings) this.settings = normalizeNorthArrowSettings(settings);
    if (!this.control) {
      const self = this;
      const ControlClass = L.Control.extend({
        onAdd: function () {
          const div = L.DomUtil.create('div', 'north-arrow-desktop');
          div.style.pointerEvents = 'none';
          div.style.marginBottom = '28px';
          div.setAttribute('aria-hidden', 'false');
          self.container = div;
          return div;
        }
      });
      this.control = new ControlClass({ position: this.options.position });
      this.control.addTo(this.map);
    }
    this.render();
  }

  /**
   * @param {object} [settings]
   */
  applySettings(settings) {
    this.settings = normalizeNorthArrowSettings(settings);
    if (this.control) this.render();
  }

  remove() {
    if (this.control) {
      this.control.remove();
      this.control = null;
      this.container = null;
    }
  }

  /**
   * @param {boolean} isActive
   * @param {object} [settings]
   */
  toggle(isActive, settings) {
    if (isActive) this.add(settings);
    else this.remove();
  }

  render() {
    if (!this.container) return;
    this.container.replaceChildren(buildNorthArrowSvg(this.settings));
  }
}

function pathEl(d) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  el.setAttribute('d', d);
  return el;
}

function polygonPath(points) {
  const [first, ...rest] = points;
  return `M ${num(first[0])},${num(first[1])} ${rest.map((p) => `L ${num(p[0])},${num(p[1])}`).join(' ')} Z`;
}

function num(value) {
  const rounded = Math.round(value * 1e6) / 1e6;
  return String(rounded);
}

function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isInteger(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}
