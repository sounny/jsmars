import { EVENTS } from '../../constants.js';
import {
  DEFAULT_HILLSHADE_AZIMUTH,
  DEFAULT_HILLSHADE_ELEVATION,
  normalizeHillshadeAzimuth,
  normalizeHillshadeElevation
} from './hillshadeSun.js';

/**
 * HillshadeLayer generates real-time hillshade relief from DEM tiles.
 * Based on the JMARS ReliefShadeOp algorithm (Zhou 1992).
 *
 * Uses MOLA DEM WMS tiles, draws to an offscreen canvas,
 * computes shading per pixel, and renders as a Leaflet tile overlay.
 */
export class HillshadeLayer {
  /**
   * @param {L.Map} map
   */
  constructor(map) {
    this.map = map;
    this.isActive = false;
    this.canvasLayer = null;

    // Shading parameters (degrees). Desktop shade stage: azimuth 45, elevation 25.
    this.azimuth = DEFAULT_HILLSHADE_AZIMUTH;
    this.altitude = DEFAULT_HILLSHADE_ELEVATION;
    this.zFactor = 1.5;     // Vertical exaggeration
    this.opacity = 0.5;

    // DEM source URL (MOLA 128ppd grayscale)
    this.demWmsUrl = 'https://planetarymaps.usgs.gov/cgi-bin/mapserv?map=/maps/mars/mars_simp_cyl.map';
    this.demLayer = 'MOLA_elevation';

    document.addEventListener(EVENTS.BODY_CHANGED, () => {
      if (this.isActive) this.deactivate();
    });
  }

  /**
   * Activate the hillshade layer.
   */
  activate() {
    if (this.isActive) return;
    this.isActive = true;

    // Use L.GridLayer with custom createTile
    this.canvasLayer = L.gridLayer({
      tileSize: 256,
      opacity: this.opacity,
      updateWhenZooming: false,
      updateWhenIdle: true,
      keepBuffer: 2,
      className: 'hillshade-tile',
      createTile: (coords, done) => this._createTile(coords, done)
    });

    this.canvasLayer.addTo(this.map);
    this._syncCanvasOptions();
  }

  /**
   * Deactivate the hillshade layer.
   */
  deactivate() {
    if (!this.isActive) return;
    this.isActive = false;
    if (this.canvasLayer) {
      this.map.removeLayer(this.canvasLayer);
      this.canvasLayer = null;
    }
  }

  /**
   * Toggle the hillshade layer.
   * @returns {boolean} New active state
   */
  toggle() {
    if (this.isActive) {
      this.deactivate();
    } else {
      this.activate();
    }
    return this.isActive;
  }

  /**
   * Update shading parameters and refresh.
   * @param {object} params - { azimuth, altitude, zFactor, opacity }
   */
  setParams(params) {
    if (params.azimuth != null) this.azimuth = normalizeHillshadeAzimuth(params.azimuth, this.azimuth);
    if (params.altitude != null) this.altitude = normalizeHillshadeElevation(params.altitude, this.altitude);
    if (params.zFactor != null) this.zFactor = params.zFactor;
    if (params.opacity != null) {
      this.opacity = params.opacity;
      if (this.canvasLayer) {
        this.canvasLayer.setOpacity(this.opacity);
      }
    }
    this._syncCanvasOptions();
    if (this.canvasLayer) {
      this.canvasLayer.redraw();
    }
  }

  _syncCanvasOptions() {
    if (!this.canvasLayer) return;
    this.canvasLayer.options.hillshadeAzimuth = this.azimuth;
    this.canvasLayer.options.hillshadeElevation = this.altitude;
  }

  /**
   * Create a hillshade tile from WMS DEM data.
   * @param {object} coords - Tile coordinates {x, y, z}
   * @param {Function} done - Callback when tile is ready
   * @returns {HTMLCanvasElement}
   */
  _createTile(coords, done) {
    const canvas = document.createElement('canvas');
    const size = 256;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Calculate bbox for this tile (need padding for 3x3 kernel)
    const bounds = this._tileBounds(coords);

    // Fetch DEM data as WMS GetMap
    const demUrl = this._buildDEMUrl(bounds, size + 2, size + 2);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        // Draw to offscreen canvas (slightly larger for edge pixels)
        const offCanvas = document.createElement('canvas');
        offCanvas.width = size + 2;
        offCanvas.height = size + 2;
        const offCtx = offCanvas.getContext('2d');
        offCtx.drawImage(img, 0, 0, size + 2, size + 2);

        // Get pixel data
        const imageData = offCtx.getImageData(0, 0, size + 2, size + 2);
        const dem = this._extractElevation(imageData);

        // Compute hillshade
        const shade = this._computeHillshade(dem, size + 2, size + 2);

        // Draw shaded result (offset by 1 to trim padding)
        const output = ctx.createImageData(size, size);
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const srcIdx = (y + 1) * (size + 2) + (x + 1);
            const dstIdx = (y * size + x) * 4;
            const val = shade[srcIdx];
            output.data[dstIdx] = val;     // R
            output.data[dstIdx + 1] = val; // G
            output.data[dstIdx + 2] = val; // B
            output.data[dstIdx + 3] = 255; // A
          }
        }
        ctx.putImageData(output, 0, 0);
      } catch (err) {
        console.warn('Hillshade tile error:', err);
      }
      done(null, canvas);
    };
    img.onerror = () => {
      // Return empty transparent tile on error
      done(null, canvas);
    };
    img.src = demUrl;

    return canvas;
  }

  /**
   * Compute hillshade from elevation array using Horn's method.
   * @param {Float32Array} dem - Elevation values
   * @param {number} width
   * @param {number} height
   * @returns {Uint8Array} - Shade values (0-255)
   */
  _computeHillshade(dem, width, height) {
    const shade = new Uint8Array(width * height);

    // Convert angles to radians
    const azRad = (360 - this.azimuth + 90) * Math.PI / 180;
    const altRad = this.altitude * Math.PI / 180;

    // Cell size approximation (degrees to meters at equator of Mars)
    // Mars circumference ~21344 km, so 1 degree ~59.3 km
    const cellSize = 59.3 * 1000 / Math.pow(2, 8); // Approximate based on zoom

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        // 3x3 kernel (Horn's method)
        const a = dem[(y - 1) * width + (x - 1)];
        const b = dem[(y - 1) * width + x];
        const c = dem[(y - 1) * width + (x + 1)];
        const d = dem[y * width + (x - 1)];
        // e is center pixel (not used directly)
        const f = dem[y * width + (x + 1)];
        const g = dem[(y + 1) * width + (x - 1)];
        const h = dem[(y + 1) * width + x];
        const i = dem[(y + 1) * width + (x + 1)];

        // Partial derivatives
        const dzdx = ((c + 2 * f + i) - (a + 2 * d + g)) / (8 * cellSize) * this.zFactor;
        const dzdy = ((g + 2 * h + i) - (a + 2 * b + c)) / (8 * cellSize) * this.zFactor;

        // Slope and aspect
        const slope = Math.atan(Math.sqrt(dzdx * dzdx + dzdy * dzdy));
        const aspect = Math.atan2(dzdy, -dzdx);

        // Hillshade calculation
        let hillshade = Math.cos(altRad) * Math.sin(slope) * Math.cos(azRad - aspect) +
                        Math.sin(altRad) * Math.cos(slope);

        // Clamp to 0-255
        hillshade = Math.max(0, Math.min(255, Math.round(hillshade * 255)));

        shade[y * width + x] = hillshade;
      }
    }

    return shade;
  }

  /**
   * Extract elevation from RGBA pixel data.
   * Interprets grayscale value as relative elevation.
   * For true DEM tiles, RGB encodes elevation differently.
   * @param {ImageData} imageData
   * @returns {Float32Array}
   */
  _extractElevation(imageData) {
    const data = imageData.data;
    const count = imageData.width * imageData.height;
    const elev = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const pixIdx = i * 4;
      // Use luminance as elevation proxy from RGB-encoded DEM
      // Real MOLA DEM tiles encode elevation in the pixel value
      const r = data[pixIdx];
      const g = data[pixIdx + 1];
      const b = data[pixIdx + 2];

      // Simple grayscale interpretation (works for many USGS DEM styles)
      // Scale to approximate meters: 0=low, 255=high, mapped to Mars range
      elev[i] = (r * 256 + g + b / 256) * 0.1 - 8000;
    }

    return elev;
  }

  /**
   * Calculate the geographic bounds for a tile.
   * @param {object} coords - {x, y, z}
   * @returns {L.LatLngBounds}
   */
  _tileBounds(coords) {
    const tileSize = 256;
    const nw = this.map.unproject([coords.x * tileSize, coords.y * tileSize], coords.z);
    const se = this.map.unproject([(coords.x + 1) * tileSize, (coords.y + 1) * tileSize], coords.z);
    return L.latLngBounds(nw, se);
  }

  /**
   * Build WMS GetMap URL for DEM data.
   * @param {L.LatLngBounds} bounds
   * @param {number} width
   * @param {number} height
   * @returns {string}
   */
  _buildDEMUrl(bounds, width, height) {
    const params = new URLSearchParams({
      SERVICE: 'WMS',
      VERSION: '1.1.1',
      REQUEST: 'GetMap',
      LAYERS: this.demLayer,
      STYLES: '',
      SRS: 'EPSG:4326',
      BBOX: `${bounds.getSouth()},${bounds.getWest()},${bounds.getNorth()},${bounds.getEast()}`,
      WIDTH: width,
      HEIGHT: height,
      FORMAT: 'image/png',
      TRANSPARENT: 'true'
    });
    return `${this.demWmsUrl}&${params.toString()}`;
  }

  // --- Hillshade Photometry & Multidirectional Shading Solvers ---

  /**
   * Compute single-cell Horn hillshade illumination (0-255).
   * @param {number} dzdx - Partial x-derivative (rate of elevation change)
   * @param {number} dzdy - Partial y-derivative
   * @param {number} [azimuthDeg=315] - Light source compass direction in degrees
   * @param {number} [altitudeDeg=45] - Light source elevation angle above horizon
   * @param {number} [zFactor=1.0] - Vertical exaggeration
   * @returns {number} Shading value (0-255)
   */
  static computeSinglePixelHillshade(dzdx, dzdy, azimuthDeg = 315, altitudeDeg = 45, zFactor = 1.0) {
    const azRad = (360 - azimuthDeg + 90) * Math.PI / 180;
    const altRad = Math.max(0, Math.min(90, altitudeDeg)) * Math.PI / 180;

    const zx = dzdx * zFactor;
    const zy = dzdy * zFactor;

    const slope = Math.atan(Math.sqrt(zx * zx + zy * zy));
    const aspect = Math.atan2(zy, -zx);

    let val = Math.cos(altRad) * Math.sin(slope) * Math.cos(azRad - aspect) +
              Math.sin(altRad) * Math.cos(slope);

    return Math.max(0, Math.min(255, Math.round(val * 255)));
  }

  /**
   * Compute multidirectional Swiss hillshade combining 4 illumination azimuths (225°, 270°, 315°, 360°).
   * Eliminates shadowing bias in craters and canyon walls.
   * @param {number} dzdx - Partial x-derivative
   * @param {number} dzdy - Partial y-derivative
   * @param {number} [altitudeDeg=45] - Light source elevation
   * @param {number} [zFactor=1.0] - Vertical exaggeration
   * @returns {number} Multidirectional shaded relief (0-255)
   */
  static computeMultidirectionalHillshade(dzdx, dzdy, altitudeDeg = 45, zFactor = 1.0) {
    const azimuths = [225, 270, 315, 360];
    const weights = [0.25, 0.25, 0.25, 0.25];

    let combined = 0;
    for (let i = 0; i < azimuths.length; i++) {
      const shade = this.computeSinglePixelHillshade(dzdx, dzdy, azimuths[i], altitudeDeg, zFactor);
      combined += shade * weights[i];
    }

    return Math.max(0, Math.min(255, Math.round(combined)));
  }

  /**
   * Calculate topographic surface slope angle in degrees.
   * @param {number} dzdx - Partial x-derivative
   * @param {number} dzdy - Partial y-derivative
   * @param {number} [zFactor=1.0] - Vertical exaggeration
   * @returns {number} Slope in degrees (0 to 90)
   */
  static computeSlopeDegrees(dzdx, dzdy, zFactor = 1.0) {
    const zx = dzdx * zFactor;
    const zy = dzdy * zFactor;
    const slopeRad = Math.atan(Math.sqrt(zx * zx + zy * zy));
    return parseFloat((slopeRad * 180 / Math.PI).toFixed(2));
  }

  /**
   * Calculate topographic slope aspect (compass direction of steepest downslope slope in degrees, 0 = North, 90 = East, 180 = South, 270 = West).
   * @param {number} dzdx - Partial x-derivative
   * @param {number} dzdy - Partial y-derivative
   * @returns {{aspectDeg: number, cardinalDirection: string, isFlat: boolean}}
   */
  static computeTopographicAspectDegrees(dzdx, dzdy) {
    const mag = Math.sqrt(dzdx * dzdx + dzdy * dzdy);
    if (mag < 1e-7) {
      return { aspectDeg: 0.0, cardinalDirection: 'Flat', isFlat: true };
    }

    let aspectRad = Math.atan2(-dzdy, -dzdx);
    let aspectDeg = (aspectRad * 180.0) / Math.PI;

    // Convert from math angle to compass azimuth (0 = N, 90 = E, 180 = S, 270 = W)
    let compassDeg = 90.0 - aspectDeg;
    if (compassDeg < 0.0) compassDeg += 360.0;
    if (compassDeg >= 360.0) compassDeg -= 360.0;

    let dir = 'N';
    if (compassDeg >= 22.5 && compassDeg < 67.5) dir = 'NE';
    else if (compassDeg >= 67.5 && compassDeg < 112.5) dir = 'E';
    else if (compassDeg >= 112.5 && compassDeg < 157.5) dir = 'SE';
    else if (compassDeg >= 157.5 && compassDeg < 202.5) dir = 'S';
    else if (compassDeg >= 202.5 && compassDeg < 247.5) dir = 'SW';
    else if (compassDeg >= 247.5 && compassDeg < 292.5) dir = 'W';
    else if (compassDeg >= 292.5 && compassDeg < 337.5) dir = 'NW';

    return {
      aspectDeg: parseFloat(compassDeg.toFixed(2)),
      cardinalDirection: dir,
      isFlat: false
    };
  }

  /**
   * Calculate direct solar beam illumination flux (W/m^2) incident on sloping terrain.
   * cos(i_slope) = cos(theta_z) * cos(S) + sin(theta_z) * sin(S) * cos(psi_sun - Aspect)
   * F_slope = F_solar_TOA * max(0, cos(i_slope))
   * @param {number} slopeDeg - Slope angle in degrees (0 to 90)
   * @param {number} aspectDeg - Slope aspect compass azimuth in degrees (0 to 360)
   * @param {number} solarZenithDeg - Solar zenith angle theta_z in degrees
   * @param {number} solarAzimuthDeg - Solar azimuth psi_sun in degrees
   * @param {number} [solarFluxTOA=590.0] - Top-of-atmosphere solar irradiance in W/m^2 (590 W/m^2 Mars mean, 1361 W/m^2 Earth)
   * @returns {{incidentFluxWm2: number, cosIncidence: number, isSelfShadowed: boolean}}
   */
  static computeDirectSolarInsolationOnSlope(slopeDeg, aspectDeg, solarZenithDeg, solarAzimuthDeg, solarFluxTOA = 590.0) {
    const sRad = (Math.min(90.0, Math.max(0.0, slopeDeg)) * Math.PI) / 180.0;
    const aRad = (aspectDeg * Math.PI) / 180.0;
    const zRad = (Math.min(90.0, Math.max(0.0, solarZenithDeg)) * Math.PI) / 180.0;
    const sunAzRad = (solarAzimuthDeg * Math.PI) / 180.0;

    const cosZ = Math.cos(zRad);
    const sinZ = Math.sin(zRad);
    const cosS = Math.cos(sRad);
    const sinS = Math.sin(sRad);
    const cosAzDiff = Math.cos(sunAzRad - aRad);

    const cosI = cosZ * cosS + sinZ * sinS * cosAzDiff;
    const isSelfShadowed = cosI <= 0.0;
    const flux = isSelfShadowed ? 0.0 : solarFluxTOA * cosI;

    return {
      incidentFluxWm2: parseFloat(flux.toFixed(2)),
      cosIncidence: parseFloat(cosI.toFixed(4)),
      isSelfShadowed
    };
  }
}

// Loaded with the map app. The dynamic import keeps this append clear of
// the other open edits earlier in this file.
if (typeof document !== 'undefined' && document.getElementById('map')) {
  import('../../ui/gridMinorSpacing.js').then((mod) => mod.scheduleGridMinorSpacing());
}

