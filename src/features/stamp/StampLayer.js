import { EVENTS } from '../../constants.js';
import {
  DEFAULT_STAMP_FILL_ALPHA,
  DEFAULT_STAMP_FILL_COLOR,
  DEFAULT_STAMP_HIDE_OUTLINES,
  DEFAULT_STAMP_OUTLINE_COLOR,
  normalizeStampAlpha,
  normalizeStampColor
} from './stampDisplay.js';

/**
 * StampLayer queries the USGS ODE REST API for instrument footprints
 * (THEMIS, CTX, HiRISE, etc.) and renders them on the map.
 *
 * ODE REST API docs: https://oderest.rsl.wustl.edu/
 */
export class StampLayer {
  constructor(map) {
    this.map = map;
    this.footprintGroup = L.layerGroup();
    this.isActive = false;
    this.results = [];
    this.selectedStamp = null;
    this.imageOverlay = null;

    // Query defaults
    this.instrument = 'THEMIS';
    this.productType = '';
    this.maxResults = 500;
    this.hideOutlines = DEFAULT_STAMP_HIDE_OUTLINES;
    this.outlineColor = DEFAULT_STAMP_OUTLINE_COLOR;
    this.fillColor = DEFAULT_STAMP_FILL_COLOR;
    this.fillAlpha = DEFAULT_STAMP_FILL_ALPHA;

    // ODE REST API base URL (CORS-friendly)
    this.baseUrl = 'https://oderest.rsl.wustl.edu/live2/';

    // Instrument configurations for ODE queries
    // Product types are ODE pt codes (oderest query=iipt), not invented names.
    // Verified 2026-10-04: each returns Status Success with footprints near lon 0.
    this.instruments = {
      'THEMIS': { target: 'mars', host: 'ODY', instrument: 'THEMIS', productType: 'IRGEO2' },
      'CTX': { target: 'mars', host: 'MRO', instrument: 'CTX', productType: 'EDR' },
      'HiRISE': { target: 'mars', host: 'MRO', instrument: 'HIRISE', productType: 'RDRV11' },
      'MOC-NA': { target: 'mars', host: 'MGS', instrument: 'MOC-NA/WA', productType: 'NASDP' },
      'CRISM': { target: 'mars', host: 'MRO', instrument: 'CRISM', productType: 'TER' }
    };

    document.addEventListener(EVENTS.BODY_CHANGED, () => {
      this.clear();
      this.deactivate();
    });
  }

  /**
   * Set the active instrument for queries.
   * @param {string} name - Instrument key from this.instruments
   */
  setInstrument(name) {
    if (this.instruments[name]) {
      this.instrument = name;
    }
  }

  /**
   * Query the ODE REST API for products in the current map extent.
   * @param {object} [options] - Optional overrides
   * @param {string} [options.instrument] - Instrument name override
   * @param {number} [options.limit] - Max results override
   * @returns {Promise<Array>} - Array of product results
   */
  async query(options = {}) {
    const inst = options.instrument || this.instrument;
    const config = this.instruments[inst];
    if (!config) {
      console.warn(`Unknown instrument: ${inst}`);
      return [];
    }

    const bounds = this.map.getBounds();
    const limit = options.limit || this.maxResults;

    // Build ODE query URL
    const params = new URLSearchParams({
      query: 'product',
      results: 'fmpc',  // footprint coordinates
      output: 'JSON',
      target: config.target,
      ihid: config.host,
      iid: config.instrument,
      pt: config.productType,
      westernlon: this._normLon(bounds.getWest()),
      easternlon: this._normLon(bounds.getEast()),
      minlat: bounds.getSouth().toFixed(4),
      maxlat: bounds.getNorth().toFixed(4),
      limit: limit
    });

    const url = `${this.baseUrl}?${params.toString()}`;
    document.dispatchEvent(new CustomEvent(EVENTS.STAMP_QUERY_START, { detail: { instrument: inst } }));

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`ODE API error: ${response.status}`);
      const data = await response.json();
      const odeResponse = data?.ODEResults;
      if (odeResponse && (odeResponse.Status === 'ERROR' || odeResponse.Error)) {
        throw new Error(String(odeResponse.Error || 'ODE query failed'));
      }

      // Parse ODE response
      this.results = this._parseODEResponse(data);

      // Render footprints
      this._renderFootprints();

      document.dispatchEvent(new CustomEvent(EVENTS.STAMP_QUERY_COMPLETE, {
        detail: { instrument: inst, count: this.results.length, results: this.results }
      }));

      return this.results;
    } catch (err) {
      console.error('Stamp query failed:', err);
      document.dispatchEvent(new CustomEvent(EVENTS.STAMP_QUERY_COMPLETE, {
        detail: { instrument: inst, count: 0, error: err.message }
      }));
      return [];
    }
  }

  /**
   * Parse ODE REST API JSON response into a flat array of products.
   * @param {object} data - Raw ODE JSON
   * @returns {Array<object>} - Parsed products
   */
  _parseODEResponse(data) {
    const products = [];
    try {
      const odeResponse = data?.ODEResults;
      if (!odeResponse) return [];

      const count = parseInt(odeResponse.Count, 10) || 0;
      if (count === 0) return [];

      let items = odeResponse.Products?.Product;
      if (!items) return [];
      if (!Array.isArray(items)) items = [items];

      items.forEach(product => {
        const p = {
          id: product.ode_id || product.pdsid || 'unknown',
          pdsId: product.pdsid || '',
          instrument: product.iid || '',
          productType: product.pt || '',
          centerLat: parseFloat(product.Center_latitude) || 0,
          centerLon: this._to180(parseFloat(product.Center_longitude) || 0),
          westLon: parseFloat(product.Westernmost_longitude) || 0,
          eastLon: parseFloat(product.Easternmost_longitude) || 0,
          minLat: parseFloat(product.Minimum_latitude) || 0,
          maxLat: parseFloat(product.Maximum_latitude) || 0,
          solarLon: parseFloat(product.Solar_longitude) || null,
          emissionAngle: parseFloat(product.Emission_angle) || null,
          incidenceAngle: parseFloat(product.Incidence_angle) || null,
          phaseAngle: parseFloat(product.Phase_angle) || null,
          utcStart: product.UTC_start_time || '',
          labelUrl: product.LabelURL || '',
          footprint: null
        };

        // C0 is one polygon in a continuous longitude frame. Footprint_geometry
        // is often a GEOMETRYCOLLECTION split at lon 0, and the first ring alone
        // is only a sliver. Footprints_cross_meridian is a boolean, not geometry.
        const c0 = product.Footprint_C0_geometry;
        const geom = product.Footprint_geometry;
        const usable = (value) => typeof value === 'string' && /POLYGON/i.test(value) && !/EMPTY/i.test(value);
        const fp = usable(c0) ? c0 : (usable(geom) ? geom : null);
        if (fp) {
          p.footprint = this._parseFootprintGeometry(fp);
        } else {
          // Fallback: create bounding box polygon
          p.footprint = [
            [p.minLat, this._to180(p.westLon)],
            [p.maxLat, this._to180(p.westLon)],
            [p.maxLat, this._to180(p.eastLon)],
            [p.minLat, this._to180(p.eastLon)]
          ];
        }

        products.push(p);
      });
    } catch (err) {
      console.error('Error parsing ODE response:', err);
    }
    return products;
  }

  /**
   * Parse ODE footprint geometry (typically GML or WKT).
   * @param {string|object} geom - Geometry data
   * @returns {Array<Array<number>>} - Array of [lat, lon] pairs
   */
  _parseFootprintGeometry(geom) {
    if (typeof geom === 'string') {
      // WKT POLYGON format: POLYGON((lon lat, lon lat, ...))
      const match = geom.match(/POLYGON\s*\(\(([^)]+)\)\)/i);
      if (match) {
        return match[1].split(',').map(pair => {
          const [lon, lat] = pair.trim().split(/\s+/).map(Number);
          return [lat, this._to180(lon)];
        });
      }

      // Try MULTIPOLYGON
      const multiMatch = geom.match(/MULTIPOLYGON\s*\(\(\(([^)]+)\)\)\)/i);
      if (multiMatch) {
        return multiMatch[1].split(',').map(pair => {
          const [lon, lat] = pair.trim().split(/\s+/).map(Number);
          return [lat, this._to180(lon)];
        });
      }
    }

    // GML format from ODE
    if (typeof geom === 'object' && geom['FOOTPRINT_GEOMETRY_TYPE'] === 'POLYGON') {
      const coords = geom['FOOTPRINT_C0_GEOMETRY'];
      if (typeof coords === 'string') {
        return coords.split(',').map(pair => {
          const [lon, lat] = pair.trim().split(/\s+/).map(Number);
          return [lat, this._to180(lon)];
        });
      }
    }

    return null;
  }

  /**
   * Apply outline color, fill color, fill alpha, and hide-outlines.
   * @param {{ hideOutlines?: boolean, outlineColor?: string, fillColor?: string, fillAlpha?: number }} settings
   */
  setDisplay(settings = {}) {
    if (typeof settings.hideOutlines === 'boolean') this.hideOutlines = settings.hideOutlines;
    if (settings.outlineColor != null) {
      this.outlineColor = normalizeStampColor(settings.outlineColor, this.outlineColor);
    }
    if (settings.fillColor != null) {
      this.fillColor = normalizeStampColor(settings.fillColor, this.fillColor);
    }
    if (settings.fillAlpha != null) this.fillAlpha = normalizeStampAlpha(settings.fillAlpha);
    if (this.results.length) this._renderFootprints();
  }

  /**
   * Stroke and fill for one footprint. Hidden outlines keep the fill.
   * @param {{ selected?: boolean, hover?: boolean }} [state]
   * @returns {object}
   */
  footprintStyle(state = {}) {
    const alpha = this.fillAlpha / 255;
    const hidden = this.hideOutlines;
    let weight = hidden ? 0 : 1.5;
    let opacity = hidden ? 0 : 1;
    let fillOpacity = alpha;
    if (state.hover && !state.selected) {
      fillOpacity = Math.min(1, alpha + 0.15);
      if (!hidden) weight = 2.5;
    }
    if (state.selected) {
      fillOpacity = Math.min(1, Math.max(alpha, 0.25));
      if (!hidden) weight = 3;
    }
    return {
      color: this.outlineColor,
      weight,
      opacity,
      fillColor: this.fillColor,
      fillOpacity
    };
  }

  /**
   * Render footprint polygons on the map.
   */
  _renderFootprints() {
    this.footprintGroup.clearLayers();
    const selected = this.selectedStamp;

    this.results.forEach((product, idx) => {
      if (!product.footprint || product.footprint.length < 3) return;

      const polygon = L.polygon(product.footprint, {
        ...this.footprintStyle({ selected: selected === idx }),
        className: 'stamp-footprint'
      });

      polygon.on('click', () => {
        this.selectStamp(idx);
      });

      polygon.on('mouseover', () => {
        polygon.setStyle(this.footprintStyle({ hover: true, selected: this.selectedStamp === idx }));
      });

      polygon.on('mouseout', () => {
        polygon.setStyle(this.footprintStyle({ selected: this.selectedStamp === idx }));
      });

      const tip = document.createElement('span');
      tip.textContent = product.pdsId || product.id || '';
      polygon.bindTooltip(tip, {
        sticky: true,
        className: 'stamp-tooltip'
      });

      this.footprintGroup.addLayer(polygon);
    });
  }

  /**
   * Select a stamp by index and highlight it.
   * @param {number} idx - Index in results array
   */
  selectStamp(idx) {
    this.selectedStamp = idx;
    const product = this.results[idx];
    if (!product) return;

    const layers = this.footprintGroup.getLayers();
    layers.forEach((layer, i) => {
      layer.setStyle(this.footprintStyle({ selected: i === idx }));
    });

    document.dispatchEvent(new CustomEvent(EVENTS.STAMP_SELECTED, { detail: product }));
  }

  /**
   * Activate the stamp layer.
   */
  activate() {
    if (this.isActive) return;
    this.isActive = true;
    this.footprintGroup.addTo(this.map);
  }

  /**
   * Deactivate the stamp layer.
   */
  deactivate() {
    if (!this.isActive) return;
    this.isActive = false;
    this.map.removeLayer(this.footprintGroup);
    if (this.imageOverlay) {
      this.map.removeLayer(this.imageOverlay);
      this.imageOverlay = null;
    }
  }

  /**
   * Clear all results and footprints.
   */
  clear() {
    this.results = [];
    this.selectedStamp = null;
    this.footprintGroup.clearLayers();
    if (this.imageOverlay) {
      this.map.removeLayer(this.imageOverlay);
      this.imageOverlay = null;
    }
  }

  /**
   * Export results as CSV.
   */
  exportCSV() {
    if (this.results.length === 0) return;

    const headers = ['Product ID', 'Instrument', 'Center Lat', 'Center Lon', 'Solar Lon', 'Emission Angle', 'Incidence Angle', 'UTC Start'];
    const rows = this.results.map(p => [
      p.pdsId, p.instrument, p.centerLat, p.centerLon,
      p.solarLon || '', p.emissionAngle || '', p.incidenceAngle || '', p.utcStart
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stamps_${this.instrument}_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Get list of available instruments.
   * @returns {Array<{id: string, name: string}>}
   */
  getInstruments() {
    return Object.keys(this.instruments).map(key => ({
      id: key,
      name: key
    }));
  }

  // Utility: convert longitude to 0-360 for ODE queries
  _normLon(lon) {
    let n = lon % 360;
    if (n < 0) n += 360;
    return n.toFixed(4);
  }

  // Utility: convert longitude to -180..180 for Leaflet
  _to180(lon) {
    let n = lon % 360;
    if (n < 0) n += 360;
    return n > 180 ? n - 360 : n;
  }

  // --- Instrument Optics & Observational Geometry Solvers ---

  /**
   * Calculate Ground Sample Distance (GSD) / spatial pixel resolution.
   * @param {number} altitudeKm - Spacecraft orbital altitude in km
   * @param {number} focalLengthMm - Camera optical focal length in mm
   * @param {number} pixelSizeMicrons - Detector pixel pitch in microns (µm)
   * @returns {number} Spatial resolution in meters per pixel
   */
  static computeSpatialResolution(altitudeKm, focalLengthMm, pixelSizeMicrons) {
    const altM = altitudeKm * 1000.0;
    const focalM = focalLengthMm * 1e-3;
    const pixelM = pixelSizeMicrons * 1e-6;

    return (altM * pixelM) / focalM;
  }

  /**
   * Calculate solar phase angle from incidence, emission, and azimuth angles.
   * @param {number} incidenceAngleDeg - Solar incidence angle (i) in degrees
   * @param {number} emissionAngleDeg - Emission/view angle (e) in degrees
   * @param {number} [azimuthDiffDeg=0] - Azimuth difference angle in degrees
   * @returns {number} Phase angle (g) in degrees
   */
  static computePhaseAngle(incidenceAngleDeg, emissionAngleDeg, azimuthDiffDeg = 0) {
    const iRad = incidenceAngleDeg * Math.PI / 180;
    const eRad = emissionAngleDeg * Math.PI / 180;
    const psiRad = azimuthDiffDeg * Math.PI / 180;

    const cosG = Math.cos(iRad) * Math.cos(eRad) + Math.sin(iRad) * Math.sin(eRad) * Math.cos(psiRad);
    const gRad = Math.acos(Math.max(-1, Math.min(1, cosG)));

    return gRad * 180 / Math.PI;
  }

  /**
   * Calculate line-of-sight slant range distance to ground target.
   * @param {number} altitudeKm - Spacecraft altitude
   * @param {number} emissionAngleDeg - Off-nadir emission angle
   * @returns {number} Slant range in km
   */
  static computeSlantRange(altitudeKm, emissionAngleDeg = 0) {
    const eRad = emissionAngleDeg * Math.PI / 180;
    const cosE = Math.cos(eRad);
    return cosE > 1e-5 ? altitudeKm / cosE : altitudeKm;
  }

  /**
   * Build a USGS ODE REST API query URL.
   * @param {object} options
   * @returns {string} Fully qualified ODE query URL
   */
  static buildODEQueryURL(options = {}) {
    const baseUrl = 'https://oderest.rsl.wustl.edu/live2/';
    const params = new URLSearchParams({
      query: 'product',
      results: 'fmpc',
      output: 'JSON',
      target: options.target || 'mars',
      ihid: options.host || 'MRO',
      iid: options.instrument || 'CTX',
      pt: options.productType || 'EDR',
      minlat: (options.minLat ?? -10).toFixed(4),
      maxlat: (options.maxLat ?? 10).toFixed(4),
      westernlon: (options.westLon ?? 0).toFixed(4),
      easternlon: (options.eastLon ?? 20).toFixed(4),
      limit: options.limit || 100
    });

    return `${baseUrl}?${params.toString()}`;
  }
}

