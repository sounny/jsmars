import { EVENTS } from '../../constants.js';
import { BODIES, to180 } from '../../util/geo.js';
import { jmarsState } from '../../jmars-state.js';
import {
  DEFAULT_NOMENCLATURE_LABEL_COLOR,
  DEFAULT_NOMENCLATURE_POINT_COLOR,
  formatNomenclatureTip,
  normalizeNomenclatureColor
} from './nomenclatureDisplay.js';

/**
 * @class NomenclatureLayer
 * @description Renders IAU named surface features (craters, mountains, canyons, plains, etc.)
 * with category styling, search filter, and interactive detail popups.
 */
export class NomenclatureLayer {
  /**
   * @param {L.Map} map - The Leaflet map instance.
   */
  constructor(map) {
    this.map = map;
    this.layerGroup = L.layerGroup();
    this.landmarks = [];
    this.currentBody = (jmarsState.get('body') || 'mars').toLowerCase();
    this.searchQuery = '';

    /** @type {Object<string, boolean>} Visibility state for each feature type. */
    this.visibleTypes = {
      'Crater': true,
      'Mons': true,
      'Valles': true,
      'Planitia': true,
      'Chaos': true,
      'Chasma': true,
      'Planum': true,
      'Fossa': true,
      'Linea': true,
      'Macula': true,
      'Corona': true,
      'Other': true
    };
    this.isActive = false;
    this.showPoints = true;
    this.showLabels = true;
    this.enableTips = true;
    this.pointColor = DEFAULT_NOMENCLATURE_POINT_COLOR;
    this.labelColor = DEFAULT_NOMENCLATURE_LABEL_COLOR;

    // Color theme per IAU category
    this.typeColors = {
      'Mons': '#fbbf24',       // Amber gold
      'Crater': '#38bdf8',     // Sky blue
      'Valles': '#2dd4bf',     // Teal
      'Chasma': '#34d399',     // Emerald
      'Planitia': '#a3e635',   // Lime
      'Planum': '#c084fc',     // Purple
      'Chaos': '#f43f5e',      // Rose
      'Fossa': '#fb923c',      // Orange
      'Linea': '#06b6d4',      // Cyan
      'Macula': '#f59e0b',     // Warm Amber
      'Corona': '#ec4899',     // Pink
      'Other': '#e2e8f0'       // Slate white
    };

    document.addEventListener(EVENTS.BODY_CHANGED, (e) => {
      const body = e?.detail?.body?.toLowerCase();
      if (body) {
        this.currentBody = body;
        if (this.isActive) this.render();
      }
    });
  }

  /**
   * Load landmark data from the local JSON file.
   * @returns {Promise<void>}
   */
  async load() {
    try {
      const response = await fetch(new URL('../../data/landmarks.json', import.meta.url));
      if (!response.ok) {
        throw new Error(`Failed to fetch landmarks: ${response.statusText}`);
      }
      this.landmarks = await response.json();
      if (this.isActive) this.render();
    } catch (e) {
      console.error('Failed to load landmarks', e);
    }
  }

  /**
   * Apply the desktop point, label, color, and hover-tip settings.
   * @param {{ showPoints?: boolean, showLabels?: boolean, enableTips?: boolean, pointColor?: string, labelColor?: string }} settings
   */
  setDisplay(settings = {}) {
    if (typeof settings.showPoints === 'boolean') this.showPoints = settings.showPoints;
    if (typeof settings.showLabels === 'boolean') this.showLabels = settings.showLabels;
    if (typeof settings.enableTips === 'boolean') this.enableTips = settings.enableTips;
    if (settings.pointColor != null) {
      this.pointColor = normalizeNomenclatureColor(settings.pointColor, this.pointColor);
    }
    if (settings.labelColor != null) {
      this.labelColor = normalizeNomenclatureColor(settings.labelColor, this.labelColor);
    }
    if (this.isActive) this.render();
  }

  toggleType(type, isVisible) {
    this.visibleTypes[type] = isVisible;
    this.render();
  }

  setSearchQuery(query) {
    this.searchQuery = (query || '').trim().toLowerCase();
    if (!this.searchQuery) this._lastFlyKey = '';
    this.render();
  }

  /**
   * A feature matches when the query is a substring of its name, type, or origin,
   * or when every word of at least 3 letters appears somewhere in those fields.
   * @param {object} feature
   * @param {string} query
   * @returns {boolean}
   */
  featureMatchesQuery(feature, query) {
    const name = (feature.name || '').toLowerCase();
    const type = (feature.type || '').toLowerCase();
    const origin = (feature.origin || '').toLowerCase();
    const blob = `${name} ${type} ${origin}`;
    if (blob.includes(query)) return true;
    const tokens = query.split(/\s+/).filter(token => token.length >= 3);
    return tokens.length > 1 && tokens.every(token => blob.includes(token));
  }

  /**
   * Fly only for an exact name, or when a query of 3+ characters leaves one feature.
   * A broad query such as "Mons" keeps filtering and does not move the map.
   * @param {Array<object>} filtered
   * @returns {object|null}
   */
  pickFlyTarget(filtered) {
    const query = this.searchQuery;
    if (!query || query.length < 3 || !filtered.length) return null;
    const exact = filtered.filter(feature => (feature.name || '').toLowerCase() === query);
    if (exact.length === 1) return exact[0];
    if (filtered.length === 1) return filtered[0];
    return null;
  }

  /**
   * Zoom so the feature spans roughly 220 px, staying between 3 and 7.
   * @param {object} feature
   * @returns {number}
   */
  zoomForFeature(feature) {
    const body = (feature.body || this.currentBody || 'mars').toLowerCase();
    const radius = BODIES[body]?.meanRadius || BODIES.mars.meanRadius;
    const diameterKm = Math.max(feature.diameterKm || 20, 5);
    const degrees = diameterKm / (Math.PI * radius / 180);
    const zoom = Math.log2((220 / degrees) * (360 / 256));
    return Math.max(3, Math.min(7, Math.round(zoom)));
  }

  /**
   * Center the map on a search hit and open its popup. Repeated renders of the
   * same hit do not fly again.
   * @param {object|null} feature
   * @param {L.Marker|null} marker
   */
  flyToFeature(feature, marker) {
    if (!feature || !this.map) return;
    const key = `${feature.body || this.currentBody}|${feature.name}|${feature.lat}|${feature.lon}`;
    if (this._lastFlyKey === key) return;
    this._lastFlyKey = key;
    const lon = to180(feature.lon);
    const zoom = this.zoomForFeature(feature);
    this.map.flyTo([feature.lat, lon], zoom, { duration: 0.6 });
    if (marker) {
      const open = () => marker.openPopup();
      this.map.once('moveend', open);
      window.setTimeout(() => {
        if (!marker.isPopupOpen()) marker.openPopup();
      }, 800);
    }
  }

  toggle(isActive) {
    this.isActive = isActive;
    if (isActive) {
      this.map.addLayer(this.layerGroup);
      if (this.landmarks.length === 0) {
        this.load();
      } else {
        this.render();
      }
    } else {
      this.map.removeLayer(this.layerGroup);
    }
  }

  render() {
    this.layerGroup.clearLayers();
    if (!this.isActive) return;

    const filtered = this.landmarks.filter(l => {
      // Body filter
      const b = (l.body || 'mars').toLowerCase();
      if (b !== this.currentBody) return false;

      // Type filter
      const type = this.visibleTypes[l.type] !== undefined ? l.type : 'Other';
      if (!this.visibleTypes[type]) return false;

      if (this.searchQuery && !this.featureMatchesQuery(l, this.searchQuery)) return false;

      return true;
    });

    const flyTarget = this.pickFlyTarget(filtered);
    let flyMarker = null;

    filtered.forEach(l => {
      const lon = to180(l.lon);
      const iconElement = this.buildMarkerContents(l);
      if (!iconElement) return;

      const icon = L.divIcon({
        className: 'nomenclature-label-container',
        html: iconElement,
        iconSize: [1, 1],
        iconAnchor: [0, 0]
      });

      const marker = L.marker([l.lat, lon], { icon: icon });
      marker.bindPopup(this.buildPopup(l, lon), {
        className: 'nomenclature-popup',
        maxWidth: 260
      });
      if (this.enableTips) {
        const tip = document.createElement('span');
        tip.textContent = formatNomenclatureTip(l);
        marker.bindTooltip(tip, { direction: 'top', opacity: 1 });
      }

      this.layerGroup.addLayer(marker);
      if (flyTarget && l === flyTarget) flyMarker = marker;
    });

    this.flyToFeature(flyTarget, flyMarker);
  }

  /**
   * Point and label for one feature. Returns null when both are hidden.
   * @param {object} feature
   * @returns {HTMLElement|null}
   */
  buildMarkerContents(feature) {
    if (!this.showPoints && !this.showLabels) return null;
    const wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex; align-items:center; gap:4px; transform:translate(-50%, -50%); cursor:pointer;';
    if (this.showPoints) {
      const dot = document.createElement('div');
      dot.className = 'nomenclature-point';
      dot.style.cssText = `width:6px; height:6px; border-radius:50%; background:${this.pointColor}; box-shadow:0 0 4px ${this.pointColor};`;
      wrap.appendChild(dot);
    }
    if (this.showLabels) {
      const label = document.createElement('span');
      label.className = 'nomenclature-name';
      label.textContent = feature.name || '';
      label.style.cssText = `font-size:11px; font-weight:bold; color:${this.labelColor}; text-shadow:0 1px 3px rgba(0,0,0,0.9); white-space:nowrap;`;
      wrap.appendChild(label);
    }
    return wrap;
  }

  /**
   * Click popup built without interpolating names into HTML.
   * @param {object} feature
   * @param {number} lon
   * @returns {HTMLElement}
   */
  buildPopup(feature, lon) {
    const root = document.createElement('div');
    root.style.cssText = 'padding:4px; font-family:sans-serif; color:#f8fafc;';
    const title = document.createElement('h3');
    title.style.cssText = `margin:0 0 4px; font-size:14px; color:${this.labelColor};`;
    title.textContent = feature.name || '';
    const typeRow = document.createElement('div');
    typeRow.style.cssText = 'font-size:11px; color:#cbd5e1; margin-bottom:4px;';
    typeRow.textContent = `Type: ${feature.type || 'Feature'}`;
    const coords = document.createElement('div');
    coords.style.cssText = 'font-size:11px; color:#94a3b8; margin-top:2px;';
    coords.textContent = `Coordinates: ${Number(feature.lat).toFixed(2)}°, ${Number(lon).toFixed(2)}°`;
    root.append(title, typeRow);
    const diameter = Number(feature.diameterKm != null ? feature.diameterKm : feature.diameter);
    if (Number.isFinite(diameter) && diameter > 0) {
      const diamRow = document.createElement('div');
      diamRow.style.cssText = 'font-size:11px; color:#cbd5e1;';
      diamRow.textContent = `Diameter: ${diameter} km`;
      root.appendChild(diamRow);
    }
    root.appendChild(coords);
    if (feature.origin) {
      const origin = document.createElement('div');
      origin.style.cssText = 'margin-top:4px; font-size:11px; color:#94a3b8; font-style:italic;';
      origin.textContent = feature.origin;
      root.appendChild(origin);
    }
    return root;
  }
}
