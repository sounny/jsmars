import { BODIES } from '../util/geo.js';
import { jmarsState } from '../jmars-state.js';
import { EVENTS } from '../constants.js';

/**
 * Desktop JMARS scale-bar conversions from kilometers.
 * ScaleLView: mi = km * 0.621371192, ft = km * 3280.83989376.
 */
const KM_TO_MI = 0.621371192;
const KM_TO_FT = 3280.83989376;
const METERS_PER_FT = 1000 / KM_TO_FT;
const METERS_PER_MI = 1000 / KM_TO_MI;

/**
 * @class PlanetaryScaleBar
 * @description Accurate, planet-aware cartographic graphic scale bar control for Leaflet.
 * Uses exact planetary radii (Mars, Moon, Earth) and latitude cosine distortion
 * rather than hardcoded terrestrial WGS84 metrics.
 * Units follow the desktop scale layer: SI (km/m) or Imperial (mi/ft).
 */
export class PlanetaryScaleBar {
  /**
   * @param {L.Map} map - Leaflet map instance
   * @param {object} [options]
   * @param {string} [options.position='bottomleft'] - Position on map
   * @param {number} [options.maxWidth=150] - Maximum width of scale bar in pixels
   */
  constructor(map, options = {}) {
    this.map = map;
    this.options = Object.assign({
      position: 'bottomleft',
      maxWidth: 160
    }, options);

    this.control = null;
    this.container = null;
    this.barEl = null;
    this.labelEl = null;
    this.currentBody = (jmarsState.get('body') || 'mars').toLowerCase();

    this._onMove = this._onMove.bind(this);
    this._onBodyChanged = this._onBodyChanged.bind(this);
  }

  /**
   * Add scale bar control to map.
   */
  add() {
    if (!this.map || this.control) return;

    const self = this;
    const ControlClass = L.Control.extend({
      onAdd: function() {
        const div = L.DomUtil.create('div', 'planetary-scale-control');
        div.style.background = 'rgba(15, 23, 42, 0.85)';
        div.style.border = '1px solid #334155';
        div.style.borderRadius = '4px';
        div.style.padding = '4px 8px';
        div.style.boxShadow = '0 2px 6px rgba(0,0,0,0.5)';
        div.style.fontFamily = 'monospace, sans-serif';
        div.style.pointerEvents = 'none';

        const label = document.createElement('div');
        label.id = 'planetary-scale-label';
        label.style.fontSize = '10px';
        label.style.fontWeight = 'bold';
        label.style.color = '#38bdf8';
        label.style.textAlign = 'center';
        label.style.marginBottom = '2px';

        const bar = document.createElement('div');
        bar.style.height = '4px';
        bar.style.background = 'linear-gradient(to right, #38bdf8 0%, #38bdf8 50%, #f8fafc 50%, #f8fafc 100%)';
        bar.style.border = '1px solid #0f172a';
        bar.style.borderRadius = '2px';

        div.appendChild(label);
        div.appendChild(bar);

        self.container = div;
        self.labelEl = label;
        self.barEl = bar;

        return div;
      }
    });

    this.control = new ControlClass({ position: this.options.position });
    this.control.addTo(this.map);

    this.currentBody = (jmarsState.get('body') || 'mars').toLowerCase();
    this.map.on('moveend', this._onMove);
    this.map.on('zoomend', this._onMove);
    document.addEventListener(EVENTS.BODY_CHANGED, this._onBodyChanged);
    this._onUnitsChanged = () => this.update();
    jmarsState.on(EVENTS.OVERLAYS_CHANGED, this._onUnitsChanged);

    this.update();
  }

  /**
   * Remove scale bar control from map.
   */
  remove() {
    if (this.control) {
      this.map.removeControl(this.control);
      this.control = null;
      this.map.off('moveend', this._onMove);
      this.map.off('zoomend', this._onMove);
      document.removeEventListener(EVENTS.BODY_CHANGED, this._onBodyChanged);
      if (this._onUnitsChanged) {
        jmarsState.off?.(EVENTS.OVERLAYS_CHANGED, this._onUnitsChanged);
      }
    }
  }

  _onMove() {
    this.update();
  }

  _onBodyChanged(e) {
    const body = e?.detail?.body?.toLowerCase();
    if (body) {
      this.currentBody = body;
      this.update();
    }
  }

  /**
   * Compute exact physical ground distance per pixel on the current planetary body.
   * @param {number} centerLat - Latitude in degrees
   * @param {number} zoom - Current Leaflet zoom level
   * @param {string} bodyName - Planetary body key
   * @returns {number} - Meters per pixel
   */
  static getMetersPerPixel(centerLat, zoom, bodyName = 'mars') {
    const radiusMeters = ((BODIES[bodyName] || BODIES.mars).meanRadius) * 1000;
    const numericLat = Number(centerLat);
    const clampedLat = Number.isFinite(numericLat)
      ? Math.max(-89.9, Math.min(89.9, numericLat))
      : 0;
    const cosLat = Math.max(Math.cos(clampedLat * Math.PI / 180), 0.001);
    const circumference = 2 * Math.PI * radiusMeters * cosLat;
    return circumference / (256 * Math.pow(2, zoom));
  }

  /**
   * Pick a human-friendly rounded distance.
   * Metric keeps the existing meter steps. Imperial uses the desktop
   * mile and foot factors and the largest step that fits.
   * @param {number} rawMeters
   * @param {'metric' | 'imperial'} [system='metric']
   * @returns {{meters: number, text: string}}
   */
  static getFriendlyDistance(rawMeters, system = 'metric') {
    if (system === 'imperial') {
      const steps = [];
      [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].forEach((feet) => {
        steps.push({ meters: feet * METERS_PER_FT, text: `${feet} ft` });
      });
      [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000].forEach((miles) => {
        steps.push({ meters: miles * METERS_PER_MI, text: `${miles} mi` });
      });
      let chosen = steps[0];
      for (let i = 0; i < steps.length; i++) {
        if (steps[i].meters <= rawMeters) chosen = steps[i];
        else break;
      }
      return { meters: chosen.meters, text: chosen.text };
    }

    const steps = [
      0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500,
      1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000,
      1000000, 2000000, 5000000, 10000000, 20000000, 50000000
    ];

    let chosen = steps[0];
    for (let i = 0; i < steps.length; i++) {
      if (steps[i] <= rawMeters) {
        chosen = steps[i];
      } else {
        break;
      }
    }

    if (chosen >= 1000) {
      return { meters: chosen, text: `${chosen / 1000} km` };
    }
    return { meters: chosen, text: `${chosen} m` };
  }

  /**
   * @returns {'metric' | 'imperial'}
   */
  static currentUnits() {
    return jmarsState.get('overlays')?.scaleUnits === 'imperial' ? 'imperial' : 'metric';
  }

  /**
   * Update scale bar width and label.
   */
  update() {
    if (!this.map || !this.labelEl || !this.barEl) return;

    const centerLat = this.map.getCenter().lat;
    const zoom = this.map.getZoom();
    const metersPerPx = PlanetaryScaleBar.getMetersPerPixel(centerLat, zoom, this.currentBody);

    const maxMeters = metersPerPx * this.options.maxWidth;
    const friendly = PlanetaryScaleBar.getFriendlyDistance(maxMeters, PlanetaryScaleBar.currentUnits());

    const pixelWidth = Math.max(Math.round(friendly.meters / metersPerPx), 20);

    const bodyDisplay = BODIES[this.currentBody]?.name || (this.currentBody.charAt(0).toUpperCase() + this.currentBody.slice(1));
    this.labelEl.textContent = `${friendly.text} (${bodyDisplay})`;
    this.barEl.style.width = `${pixelWidth}px`;
  }
}

// Loaded with the map app. The dynamic import keeps this append clear of
// the other open edits earlier in this file.
if (typeof document !== 'undefined' && document.getElementById('map')) {
  import('./bookmarkDefaultName.js').then((mod) => mod.scheduleBookmarkDefaultName());
}
