import { EVENTS } from '../constants.js';
import { BODIES, formatLatLon } from '../util/geo.js';
import { molaDem } from '../util/mola-dem.js';
import { jmarsState } from '../jmars-state.js';
import { PlanetaryScaleBar } from './PlanetaryScaleBar.js';

/**
 * @module StatusBar
 * @description Displays prominent coordinates, elevation, zoom level, and scale in the bottom bar
 * and provides a floating on-map Live Coordinate HUD for instant visibility.
 * Supports multiple coordinate formats matching JMARS desktop:
 * - East 180 (-180 to 180)
 * - East 360 (0 to 360)
 * - DMS (degrees, minutes, seconds)
 */
export class StatusBar {
  /**
   * Create a new StatusBar.
   * @param {L.Map} map - Leaflet map instance
   * @param {string} containerId - DOM id of the status bar container
   */
  constructor(map, containerId) {
    this.map = map;
    this.container = document.getElementById(containerId);

    // Bail out early if container is missing
    if (!this.container) return;

    /** @type {number} Index into this.formats for the active format */
    this.formatIndex = 0;

    /**
     * Available coordinate display formats.
     * @type {Array<{label: string, lonFormat: string, notation: string, precision: number}>}
     */
    this.formats = [
      { label: 'E180', lonFormat: 'east180', notation: 'decimal', precision: 4 },
      { label: 'E360', lonFormat: 'east360', notation: 'decimal', precision: 4 },
      { label: 'W360', lonFormat: 'west360', notation: 'decimal', precision: 4 },
      { label: 'DMS', lonFormat: 'east180', notation: 'dms', precision: 4 }
    ];

    /** @type {'latlon' | 'lonlat'} Desktop coordinate order. */
    this.coordOrder = 'latlon';

    /** @type {'centric' | 'graphic'} Desktop latitude system. Map coordinates stay planetocentric. */
    this.latFormat = 'centric';

    /** @type {string} Current planetary body key */
    this.currentBody = (jmarsState.get('body') || 'mars').toLowerCase();

    /** @type {boolean} Whether the 3D globe is currently active */
    this.is3D = false;

    /** @type {{lat:number, lng:number, zoom?:number}|null} Last 3D telemetry point */
    this._last3DState = null;

    /** @type {boolean} Tracks pending rAF frame for mousemove throttling */
    this._pendingFrame = false;

    /** @type {number|null} Current elevation debounce timer */
    this._elevTimer = null;

    this.initUI();
    this.initTileTracker();
    this.bindEvents();
    this.update();
  }

  /**
   * Build the status bar DOM elements, attach the on-map HUD, and draw a body-scaled bar.
   * @private
   */
  initUI() {
    // 1. Bottom Status Bar
    this.container.innerHTML = `
      <div class="status-item status-coords-pill" id="status-coords" title="Live Cursor Coordinates (Click to copy)" style="cursor: pointer;">
        <span id="status-lat-group"><span id="status-lat-kind" style="color: #38bdf8; font-weight: 600;">Ocentric</span> <span id="status-lat-val" style="color: #e2e8f0; font-family: monospace; font-weight: 600;">0.0000°</span></span>
        <span id="status-lon-group" style="margin-left: 8px;"><span style="color: #fbbf24; font-weight: 600;">Lon:</span> <span id="status-lon-val" style="color: #e2e8f0; font-family: monospace; font-weight: 600;">0.0000°</span></span>
      </div>
      <div class="status-item status-elev-pill" id="status-elev" style="font-family: monospace; font-size: 11px; color: #4ade80;">
        <span style="color: #94a3b8;">Elev:</span> <span id="status-elev-val">0 m</span>
      </div>
      <button class="coord-format-btn" id="status-coord-format" title="Click to cycle longitude (E180 / E360 / W360 / DMS)">E180</button>
      <div class="status-item" id="status-zoom" style="font-family: monospace; color: #cbd5e1;">Zoom: 0</div>
      <div class="status-item status-load-pill ready" id="status-load" role="status" aria-live="polite" title="Map Data Load Status">
        <span class="status-load-icon" id="status-load-icon">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </span>
        <span class="status-load-text" id="status-load-text">Loaded</span>
      </div>
      <div class="status-item" id="status-scale"></div>
    `;

    this.coordsEl = this.container.querySelector('#status-coords');
    this.latValEl = this.container.querySelector('#status-lat-val');
    this.lonValEl = this.container.querySelector('#status-lon-val');
    this.latGroupEl = this.container.querySelector('#status-lat-group');
    this.lonGroupEl = this.container.querySelector('#status-lon-group');
    this.elevValEl = this.container.querySelector('#status-elev-val');
    this.formatBtn = this.container.querySelector('#status-coord-format');
    this.latKindEl = this.container.querySelector('#status-lat-kind');
    this.zoomEl = this.container.querySelector('#status-zoom');
    this.scaleEl = this.container.querySelector('#status-scale');
    this.loadPillEl = this.container.querySelector('#status-load');
    this.loadIconEl = this.container.querySelector('#status-load-icon');
    this.loadTextEl = this.container.querySelector('#status-load-text');

    // Remove any existing floating HUD badge if present
    const mapContainer = this.map.getContainer();
    const existingHud = mapContainer ? mapContainer.querySelector('#map-coord-hud') : null;
    if (existingHud) {
      existingHud.remove();
    }

    // Body-scaled readout. Leaflet's own scale uses an Earth radius, so on the
    // Moon it reported 3000 km beside the 1000 km lunar bar.
    this.scaleEl.innerHTML = `
      <div style="display:flex; align-items:center; gap:6px; font-family:monospace; font-size:11px; color:#e2e8f0;">
        <div id="status-scale-bar" style="height:4px; background:#e2e8f0; border-radius:1px;"></div>
        <span id="status-scale-label"></span>
      </div>`;
    this.scaleBarEl = this.scaleEl.querySelector('#status-scale-bar');
    this.scaleLabelEl = this.scaleEl.querySelector('#status-scale-label');
    this.updateScale();
  }

  /**
   * Draw the status-bar scale for the active body, using the same radius
   * as the on-map planetary scale.
   * @param {number} [explicitLat]
   * @param {number} [explicitZoom]
   */
  updateScale(explicitLat, explicitZoom) {
    if (!this.map || !this.scaleBarEl || !this.scaleLabelEl) return;
    const body = (this.currentBody || 'mars').toLowerCase();
    const maxWidth = 160;
    const lat = Number.isFinite(explicitLat) ? explicitLat : this.map.getCenter().lat;
    const zoom = Number.isFinite(explicitZoom) ? explicitZoom : this.map.getZoom();
    const metersPerPx = PlanetaryScaleBar.getMetersPerPixel(lat, zoom, body);
    if (!Number.isFinite(metersPerPx) || metersPerPx <= 0) return;
    const friendly = PlanetaryScaleBar.getFriendlyDistance(metersPerPx * maxWidth, PlanetaryScaleBar.currentUnits());
    const pixelWidth = Math.max(Math.round(friendly.meters / metersPerPx), 20);
    const bodyDisplay = BODIES[body]?.name || (body.charAt(0).toUpperCase() + body.slice(1));
    this.scaleLabelEl.textContent = `${friendly.text} (${bodyDisplay})`;
    this.scaleBarEl.style.width = `${pixelWidth}px`;
  }

  /**
   * Bind map and UI event listeners.
   * @private
   */
  bindEvents() {
    jmarsState.on(EVENTS.OVERLAYS_CHANGED, () => this.updateScale());

    // Throttle mousemove with requestAnimationFrame
    this.map.on('mousemove', (e) => {
      if (this.is3D || this._pendingFrame) return;
      this._pendingFrame = true;
      requestAnimationFrame(() => {
        this.updateCoords(e.latlng);
        this._pendingFrame = false;
      });
    });

    this.map.on('move', () => {
      // If mouse is not moving, show center coordinates
      if (!this.is3D && !this._pendingFrame) {
        this.updateCoords(this.map.getCenter(), true);
      }
    });

    this.map.on('zoomend', () => {
      if (this.is3D) return;
      this.updateZoom();
      this.updateScale();
    });
    this.map.on('moveend', () => {
      if (!this.is3D) this.updateScale();
    });

    // Click on status coordinates to copy
    this.coordsEl.addEventListener('click', () => {
      const latText = this.latValEl.textContent;
      const lonText = this.lonValEl.textContent;
      const separator = latText.includes('°') && latText.includes("'") ? ' ' : ', ';
      const text = !lonText
        ? latText
        : (this.coordOrder === 'lonlat' ? `${lonText}${separator}${latText}` : `${latText}${separator}${lonText}`);
      navigator.clipboard.writeText(text).then(() => {
        const origLat = this.latValEl.textContent;
        this.latValEl.textContent = 'Copied!';
        setTimeout(() => {
          this.latValEl.textContent = origLat;
        }, 1200);
      }).catch(() => {});
    });

    // Format cycle button
    this.formatBtn.addEventListener('click', () => {
      this.formatIndex = (this.formatIndex + 1) % this.formats.length;
      const fmt = this.formats[this.formatIndex];
      this.formatBtn.textContent = fmt.label;

      document.dispatchEvent(new CustomEvent(EVENTS.COORD_FORMAT_CHANGED, {
        detail: fmt
      }));

      this.updateCoords(this.is3D && this._last3DState ? this._last3DState : this.map.getCenter());
    });

    // Listen for body changes
    document.addEventListener(EVENTS.BODY_CHANGED, (e) => {
      this.currentBody = (e?.detail?.body || 'mars').toLowerCase();
      if (this.is3D && this._last3DState) {
        this.updateCoords(this._last3DState);
        this.updateScale(this._last3DState.lat, this._last3DState.zoom);
      } else {
        this.updateCoords(this.map.getCenter());
        this.updateScale();
      }
    });

    // Listen for coordinate format changes from ProjectionManager
    document.addEventListener(EVENTS.COORD_FORMAT_CHANGED, (e) => {
      if (e.detail?.order === 'lonlat' || e.detail?.order === 'latlon') {
        this.coordOrder = e.detail.order;
        this.applyCoordOrder();
      }
      if (e.detail?.latFormat === 'graphic' || e.detail?.latFormat === 'centric') {
        this.latFormat = e.detail.latFormat;
      }
      if (e.detail?.notation === 'dms') {
        const found = this.formats.findIndex((f) => f.notation === 'dms');
        if (found !== -1) {
          this.formatIndex = found;
          this.formatBtn.textContent = this.formats[found].label;
        }
      } else if (e.detail?.lonFormat) {
        const found = this.formats.findIndex((f) => f.lonFormat === e.detail.lonFormat && f.notation === 'decimal');
        if (found !== -1) {
          this.formatIndex = found;
          this.formatBtn.textContent = this.formats[found].label;
        }
      }
      this.updateCoords(this.is3D && this._last3DState ? this._last3DState : this.map.getCenter());
    });

    // Sync with 2D | 3D globe mode and live 3D globe cursor/camera telemetry
    document.addEventListener(EVENTS.VIEW_MODE_CHANGED, (e) => {
      this.is3D = e?.detail?.mode === '3d';
      if (!this.is3D) {
        this._last3DState = null;
        this.update();
      }
    });

    document.addEventListener(EVENTS.GLOBE_HOVER, (e) => {
      const detail = e?.detail;
      if (!detail || !Number.isFinite(detail.lat) || !Number.isFinite(detail.lng)) return;
      this._last3DState = detail;
      this.updateCoords({ lat: detail.lat, lng: detail.lng });
      if (Number.isFinite(detail.zoom)) {
        this.updateZoom(detail.zoom);
        this.updateScale(detail.lat, detail.zoom);
      }
    });
  }

  /**
   * Put longitude before latitude when the desktop order is Lon, Lat.
   */
  applyCoordOrder() {
    if (!this.coordsEl || !this.latGroupEl || !this.lonGroupEl) return;
    const lonFirst = this.coordOrder === 'lonlat';
    const first = lonFirst ? this.lonGroupEl : this.latGroupEl;
    const second = lonFirst ? this.latGroupEl : this.lonGroupEl;
    if (this.coordsEl.firstElementChild !== first) {
      this.coordsEl.insertBefore(first, second);
    }
    this.latGroupEl.style.marginLeft = lonFirst ? '8px' : '0';
    this.lonGroupEl.style.marginLeft = lonFirst ? '0' : '8px';
  }

  /**
   * Update the coordinate display for the given latlng.
   * Clamps latitude to [-90, 90] so EPSG:4326 overscroll never displays >90°.
   * @param {{lat:number, lng:number}} latlng - Position
   * @param {boolean} [isCenter=false] - Whether this is the map center
   */
  updateCoords(latlng, isCenter = false) {
    if (!latlng) return;
    const rawLat = Number(latlng.lat);
    const rawLng = Number(latlng.lng);
    if (!Number.isFinite(rawLat) || !Number.isFinite(rawLng)) return;
    const clampedLat = Math.max(-90, Math.min(90, rawLat));

    const fmt = this.formats[this.formatIndex];
    const formatted = formatLatLon(clampedLat, rawLng, {
      ...fmt,
      latFormat: this.latFormat,
      body: this.currentBody
    });
    if (this.latKindEl) {
      this.latKindEl.textContent = this.latFormat === 'graphic' ? 'Ographic' : 'Ocentric';
    }

    // Add prefix labels for decimal formats
    if (fmt.notation === 'decimal') {
      const parts = formatted.split(', ');
      const lonSuffix = fmt.lonFormat === 'west360' ? ' W' : (fmt.lonFormat === 'east360' ? ' E' : '');
      this.latValEl.textContent = `${parts[0]}°`;
      this.lonValEl.textContent = `${parts[1]}°${lonSuffix}`;
    } else {
      const latFirst = formatted.match(/^(.*?[NS])\s+(.*?[EW])$/);
      const lonFirst = formatted.match(/^(.*?[EW])\s+(.*?[NS])$/);
      if (latFirst) {
        this.latValEl.textContent = latFirst[1];
        this.lonValEl.textContent = latFirst[2];
      } else if (lonFirst) {
        this.lonValEl.textContent = lonFirst[1];
        this.latValEl.textContent = lonFirst[2];
      } else {
        this.latValEl.textContent = formatted;
        this.lonValEl.textContent = '';
      }
    }

    // Debounced Elevation Sampling (Mars only)
    if (this.currentBody === 'mars') {
      clearTimeout(this._elevTimer);
      this._elevTimer = setTimeout(() => {
        if (this.currentBody !== 'mars') return;
        molaDem.getElevation(clampedLat, rawLng).then(elev => {
          if (this.currentBody !== 'mars') return;
          if (Number.isFinite(elev)) {
            const elevStr = `${Math.round(elev)} m (${(elev / 1000).toFixed(2)} km)`;
            if (this.elevValEl) this.elevValEl.textContent = elevStr;
          } else {
            if (this.elevValEl) this.elevValEl.textContent = '--';
          }
        }).catch(() => {});
      }, 150);
    } else {
      clearTimeout(this._elevTimer);
      if (this.elevValEl) this.elevValEl.textContent = 'N/A';
    }
  }

  /**
   * Update the zoom level display.
   * @param {number} [explicitZoom]
   */
  updateZoom(explicitZoom) {
    const z = Number.isFinite(explicitZoom) ? Math.round(explicitZoom) : this.map.getZoom();
    this.zoomEl.textContent = `Zoom: ${z}`;
  }

  /**
   * Perform a full UI update (zoom, etc.).
   */
  update() {
    this.updateZoom();
    this.updateCoords(this.map.getCenter(), true);
    this.updateScale();
  }

  /**
   * Attach tile lifecycle listeners to map layers to track active tile requests.
   * @private
   */
  initTileTracker() {
    this.pendingTiles = 0;
    this.failedTiles = 0;
    this._statusDebounce = null;
    this._trackedLayers = new Set();
    // Tiles Leaflet drops before they finish (zoom settle, pan) never fire
    // tileload or tileerror. Count only tiles still in flight.
    this._inflightTiles = new Set();

    const tileKey = (layer, ev) => {
      const id = layer && layer._leaflet_id != null ? layer._leaflet_id : 'layer';
      const c = ev && ev.coords;
      if (!c || !Number.isFinite(c.z) || !Number.isFinite(c.x) || !Number.isFinite(c.y)) return null;
      return `${id}:${c.z}:${c.x}:${c.y}`;
    };

    const syncPending = () => {
      this.pendingTiles = this._inflightTiles.size;
      this.renderLoadStatus();
    };

    const noteStart = (layer, ev) => {
      const key = tileKey(layer, ev);
      if (!key || this._inflightTiles.has(key)) return;
      this._inflightTiles.add(key);
      syncPending();
    };

    const noteDone = (layer, ev, failed) => {
      const key = tileKey(layer, ev);
      if (!key || !this._inflightTiles.has(key)) return;
      this._inflightTiles.delete(key);
      if (failed) this.failedTiles++;
      syncPending();
    };

    const dropLayer = (layer) => {
      const id = layer && layer._leaflet_id;
      if (id == null) return;
      const prefix = `${id}:`;
      for (const key of Array.from(this._inflightTiles)) {
        if (key.startsWith(prefix)) this._inflightTiles.delete(key);
      }
    };

    const trackLayer = (layer) => {
      if (!layer || typeof layer.on !== 'function' || this._trackedLayers.has(layer)) return;
      // Identify tile layers (standard XYZ and WMS tile layers)
      const isTileLayer = (window.L?.TileLayer && layer instanceof L.TileLayer) ||
                          typeof layer.getTileUrl === 'function' ||
                          layer._url;
      if (!isTileLayer) return;

      this._trackedLayers.add(layer);

      layer.on('tileloadstart', (ev) => noteStart(layer, ev));
      layer.on('tileload', (ev) => noteDone(layer, ev, false));
      layer.on('tileerror', (ev) => noteDone(layer, ev, true));
      // Vendored Leaflet fires these when a tile is aborted mid-request or removed.
      layer.on('tileabort', (ev) => noteDone(layer, ev, false));
      layer.on('tileunload', (ev) => noteDone(layer, ev, false));

      layer.on('load', () => {
        this.renderLoadStatus();
      });
    };

    // Track layers already present on map
    if (typeof this.map.eachLayer === 'function') {
      this.map.eachLayer((layer) => trackLayer(layer));
    }

    // Track layers dynamically added to map
    this.map.on('layeradd', (e) => trackLayer(e.layer));

    // Clean up when layer removed
    this.map.on('layerremove', (e) => {
      if (this._trackedLayers.has(e.layer)) {
        this._trackedLayers.delete(e.layer);
      }
      dropLayer(e.layer);
      this.pendingTiles = this._inflightTiles.size;
      this.renderLoadStatus();
    });

    // When body changes, reset failed tiles and show body transition
    document.addEventListener(EVENTS.BODY_CHANGED, (e) => {
      this.failedTiles = 0;
      const bName = e?.detail?.body || this.currentBody;
      this.renderLoadStatus(`Loading ${bName}...`);
      clearTimeout(this._bodySettleTimer);
      this._bodySettleTimer = setTimeout(() => {
        if (this.pendingTiles === 0) {
          this.renderLoadStatus();
        }
      }, 1200);
    });

    // Reset error count if user clicks status pill
    if (this.loadPillEl) {
      this.loadPillEl.addEventListener('click', () => {
        if (this.failedTiles > 0) {
          this.failedTiles = 0;
          this.renderLoadStatus();
        }
      });
    }

    // Initial render
    this.renderLoadStatus();
  }

  /**
   * Render load status indicator (Loading / Ready / Warning) with smooth debouncing.
   * @param {string|null} [customMessage=null] - Optional temporary status text
   */
  renderLoadStatus(customMessage = null) {
    clearTimeout(this._statusDebounce);
    this._statusDebounce = setTimeout(() => {
      if (!this.loadPillEl || !this.loadIconEl || !this.loadTextEl) return;

      if (this.pendingTiles > 0 || customMessage) {
        this.loadPillEl.className = 'status-item status-load-pill loading';
        this.loadPillEl.title = `Loading planetary map tiles (${this.pendingTiles} in flight)...`;
        this.loadIconEl.innerHTML = `
          <svg class="status-spin" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="12" y1="2" x2="12" y2="6"></line>
            <line x1="12" y1="18" x2="12" y2="22"></line>
            <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"></line>
            <line x1="16.24" y1="16.24" x2="19.07" y2="19.07"></line>
            <line x1="2" y1="12" x2="6" y2="12"></line>
            <line x1="18" y1="12" x2="22" y2="12"></line>
            <line x1="4.93" y1="19.07" x2="7.76" y2="16.24"></line>
            <line x1="16.24" y1="7.76" x2="19.07" y2="4.93"></line>
          </svg>
        `;
        this.loadTextEl.textContent = customMessage || (this.pendingTiles > 1 ? `Loading (${this.pendingTiles})` : 'Loading...');
      } else if (this.failedTiles > 0) {
        this.loadPillEl.className = 'status-item status-load-pill error';
        this.loadPillEl.title = `${this.failedTiles} tile(s) failed or timed out. Click to dismiss.`;
        this.loadIconEl.innerHTML = `
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
            <line x1="12" y1="9" x2="12" y2="13"></line>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
          </svg>
        `;
        this.loadTextEl.textContent = 'Tile warning';
      } else {
        this.loadPillEl.className = 'status-item status-load-pill ready';
        this.loadPillEl.title = 'All planetary map layers loaded and ready.';
        this.loadIconEl.innerHTML = `
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        `;
        this.loadTextEl.textContent = 'Loaded';
      }
    }, 40);
  }
}
