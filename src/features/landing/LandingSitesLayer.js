import { EVENTS } from '../../constants.js';
import { computeEllipsePolygon, getPlanetaryRadius } from '../../util/geo.js';
import { jmarsState } from '../../jmars-state.js';
import {
  DEFAULT_LANDING_ALPHA,
  DEFAULT_LANDING_FILL,
  DEFAULT_LANDING_SHOW_AXES,
  DEFAULT_LANDING_STYLE,
  DEFAULT_LANDING_THICKNESS,
  formatLandingAxes,
  normalizeLandingAlpha,
  normalizeLandingStyle,
  normalizeLandingThickness
} from './landingDisplay.js';

/**
 * LandingSitesLayer displays markers and landing dispersion ellipses for
 * spacecraft landing sites on the current planetary body (Mars, Moon).
 */
export class LandingSitesLayer {
  constructor(map) {
    this.map = map;
    this.markerGroup = L.layerGroup();
    this.isActive = false;
    this.currentBody = (jmarsState.get('body') || 'mars').toLowerCase();
    this.showEllipses = true;
    this.fillSites = DEFAULT_LANDING_FILL;
    this.fillAlpha = DEFAULT_LANDING_ALPHA;
    this.outlineThickness = DEFAULT_LANDING_THICKNESS;
    this.outlineStyle = DEFAULT_LANDING_STYLE;
    this.showAxes = DEFAULT_LANDING_SHOW_AXES;
    this.sites = [];
    this._onBodyChanged = this._onBodyChanged.bind(this);
    document.addEventListener(EVENTS.BODY_CHANGED, this._onBodyChanged);
    this._loadData();
    this.mountDisplayControls();
  }

  /**
   * Apply the desktop fill, alpha, outline, and axis-label settings.
   * @param {{ fillSites?: boolean, fillAlpha?: number, outlineThickness?: number, outlineStyle?: string, showAxes?: boolean }} settings
   */
  setDisplay(settings = {}) {
    if (typeof settings.fillSites === 'boolean') this.fillSites = settings.fillSites;
    if (settings.fillAlpha != null) this.fillAlpha = normalizeLandingAlpha(settings.fillAlpha);
    if (settings.outlineThickness != null) this.outlineThickness = normalizeLandingThickness(settings.outlineThickness);
    if (settings.outlineStyle != null) this.outlineStyle = normalizeLandingStyle(settings.outlineStyle);
    if (typeof settings.showAxes === 'boolean') this.showAxes = settings.showAxes;
    if (this.isActive) this._render();
  }

  /**
   * Load landing site data from JSON.
   */
  async _loadData() {
    try {
      const response = await fetch(new URL('../../data/landing-sites.json', import.meta.url));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      this.sites = await response.json();
      if (this.isActive) this._render();
    } catch (err) {
      console.error('Failed to load landing sites:', err);
    }
  }

  /**
   * Activate the landing sites layer and show markers.
   */
  activate() {
    if (this.isActive) return;
    this.isActive = true;
    this.currentBody = (jmarsState.get('body') || this.currentBody || 'mars').toLowerCase();
    this.markerGroup.addTo(this.map);
    this._render();
    document.dispatchEvent(new CustomEvent(EVENTS.LANDING_SITES_TOGGLED, { detail: { active: true, body: this.currentBody } }));
  }

  /**
   * Deactivate the landing sites layer and remove markers.
   */
  deactivate() {
    if (!this.isActive) return;
    this.isActive = false;
    this.map.removeLayer(this.markerGroup);
    document.dispatchEvent(new CustomEvent(EVENTS.LANDING_SITES_TOGGLED, { detail: { active: false, body: this.currentBody } }));
  }

  /**
   * Toggle layer visibility.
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
   * Handle body change events.
   * @param {CustomEvent} e
   */
  _onBodyChanged(e) {
    const body = e?.detail?.body?.toLowerCase();
    if (body) {
      this.currentBody = body;
      if (this.isActive) {
        this._render();
      }
    }
  }

  /**
   * Render markers and landing ellipses for the current body.
   */
  _render() {
    this.markerGroup.clearLayers();

    const targetBody = (this.currentBody || jmarsState.get('body') || 'mars').toLowerCase();
    const filtered = this.sites.filter(s => (s.body || '').toLowerCase() === targetBody);
    if (filtered.length === 0) return;

    // Agency colors
    const agencyColors = {
      'NASA': '#4dabf7',
      'ESA': '#ffd43b',
      'ESA/UK': '#ffd43b',
      'CNSA': '#ff6b6b',
      'ISRO': '#ff922b',
      'JAXA': '#a9e34b',
      'Roscosmos': '#da77f2'
    };

    filtered.forEach(site => {
      const color = agencyColors[site.agency] || '#aaa';

      // 1. Landing Error / Dispersion Ellipse
      if (this.showEllipses && site.ellipse) {
        const coords = computeEllipsePolygon(
          site.lat,
          site.lon,
          site.ellipse.aKm,
          site.ellipse.bKm,
          site.ellipse.azimuthDeg || 0,
          site.body || this.currentBody
        );

        const alpha = this.fillAlpha / 255;
        const ellipsePolygon = L.polygon(coords, {
          color: color,
          weight: this.outlineThickness,
          opacity: alpha,
          fillColor: color,
          fillOpacity: this.fillSites ? alpha : 0,
          dashArray: this.outlineStyle === 'dashed' ? '5,5' : null,
          className: 'landing-ellipse'
        });

        const tip = document.createElement('span');
        tip.textContent = `${site.name || ''} Landing Ellipse (${formatLandingAxes(site.ellipse.aKm, site.ellipse.bKm)})`;
        ellipsePolygon.bindTooltip(tip, { sticky: true });

        this.markerGroup.addLayer(ellipsePolygon);
      }

      const icon = L.divIcon({
        className: 'landing-site-marker',
        html: this.buildMarkerContents(site, color),
        iconSize: [140, 36],
        iconAnchor: [8, 8]
      });

      const marker = L.marker([site.lat, site.lon], { icon });
      marker.bindPopup(this.buildPopup(site, color), {
        className: 'landing-popup-container',
        maxWidth: 280
      });

      this.markerGroup.addLayer(marker);
    });
  }

  /**
   * Marker dot, name, and optional axis label. Names stay text.
   * @param {object} site
   * @param {string} color
   * @returns {HTMLElement}
   */
  buildMarkerContents(site, color) {
    const wrap = document.createElement('div');
    const dot = document.createElement('div');
    dot.className = 'landing-marker-dot';
    dot.style.background = color;
    dot.style.boxShadow = `0 0 6px ${color}`;
    const name = document.createElement('div');
    name.className = 'landing-marker-label';
    name.textContent = site.name || '';
    wrap.append(dot, name);
    if (this.showAxes && site.ellipse) {
      const axes = document.createElement('div');
      axes.className = 'landing-axes';
      axes.textContent = formatLandingAxes(site.ellipse.aKm, site.ellipse.bKm);
      axes.style.cssText = 'position:absolute; left:20px; top:14px; white-space:nowrap; font-size:10px; color:#e2e8f0; text-shadow:0 1px 2px #000;';
      wrap.appendChild(axes);
    }
    return wrap;
  }

  /**
   * Click popup built without interpolating names into HTML.
   * @param {object} site
   * @param {string} color
   * @returns {HTMLElement}
   */
  buildPopup(site, color) {
    const root = document.createElement('div');
    root.className = 'landing-popup';
    const title = document.createElement('h3');
    title.style.cssText = `margin:0 0 6px; color:${color}`;
    title.textContent = site.name || '';
    const meta = document.createElement('div');
    meta.style.cssText = 'font-size:12px; color:#ccc; margin-bottom:6px;';
    meta.textContent = `${site.agency || ''} | ${site.year != null ? site.year : ''}`;
    const description = document.createElement('p');
    description.style.cssText = 'margin:0; font-size:12px; color:#bbb; line-height:1.4;';
    description.textContent = site.description || '';
    root.append(title, meta, description);
    if (site.ellipse) {
      const ellipse = document.createElement('div');
      ellipse.style.cssText = 'font-size:11px; color:#38bdf8; margin-top:4px;';
      ellipse.textContent = `Landing Ellipse: ${formatLandingAxes(site.ellipse.aKm, site.ellipse.bKm)} (${site.ellipse.azimuthDeg || 0}° az)`;
      root.appendChild(ellipse);
    }
    const coords = document.createElement('div');
    coords.style.cssText = 'margin-top:8px; font-size:11px; color:#888;';
    coords.textContent = `${Number(site.lat).toFixed(3)}°, ${Number(site.lon).toFixed(3)}°`;
    root.appendChild(coords);
    return root;
  }

  /**
   * Add the display controls under the existing landing-sites button.
   */
  mountDisplayControls() {
    const button = document.getElementById('landing-sites-btn');
    if (!button || !button.parentElement || document.getElementById('landing-fill-sites')) return;
    button.parentElement.appendChild(this.buildDisplayControls());
  }

  /**
   * @returns {HTMLElement}
   */
  buildDisplayControls() {
    const panel = document.createElement('div');
    panel.className = 'landing-display-settings';
    panel.style.cssText = 'display:flex; flex-direction:column; gap:6px; margin-top:8px; font-size:12px; color:#cbd5e1;';

    panel.append(
      this.labeledCheck('landing-fill-sites', 'Fill sites', this.fillSites, (checked) => {
        this.setDisplay({ fillSites: checked });
      }),
      this.alphaRow(),
      this.thicknessRow(),
      this.styleRow(),
      this.labeledCheck('landing-show-axes', 'Visible site axes values', this.showAxes, (checked) => {
        this.setDisplay({ showAxes: checked });
      })
    );
    return panel;
  }

  /**
   * @param {string} id
   * @param {string} text
   * @param {boolean} checked
   * @param {(checked: boolean) => void} onChange
   * @returns {HTMLLabelElement}
   */
  labeledCheck(id, text, checked, onChange) {
    const label = document.createElement('label');
    label.style.cssText = 'display:flex; align-items:center; gap:8px; min-height:44px;';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.id = id;
    box.checked = checked;
    box.setAttribute('aria-label', text);
    box.addEventListener('change', () => onChange(box.checked));
    label.append(box, document.createTextNode(text));
    return label;
  }

  alphaRow() {
    const label = document.createElement('label');
    label.style.cssText = 'display:flex; align-items:center; gap:8px; min-height:44px;';
    label.htmlFor = 'landing-fill-alpha';
    const caption = document.createElement('span');
    caption.textContent = 'Fill alpha';
    caption.style.flex = '1';
    const value = document.createElement('span');
    value.id = 'landing-fill-alpha-val';
    value.textContent = String(this.fillAlpha);
    const input = document.createElement('input');
    input.type = 'range';
    input.id = 'landing-fill-alpha';
    input.min = '0';
    input.max = '255';
    input.step = '1';
    input.value = String(this.fillAlpha);
    input.setAttribute('aria-label', 'Fill alpha');
    input.addEventListener('input', () => {
      value.textContent = input.value;
      this.setDisplay({ fillAlpha: Number(input.value) });
    });
    label.append(caption, value, input);
    return label;
  }

  thicknessRow() {
    const label = document.createElement('label');
    label.style.cssText = 'display:flex; align-items:center; gap:8px; min-height:44px;';
    label.htmlFor = 'landing-outline-thickness';
    const caption = document.createElement('span');
    caption.textContent = 'Site outline thickness';
    caption.style.flex = '1';
    const select = document.createElement('select');
    select.id = 'landing-outline-thickness';
    select.setAttribute('aria-label', 'Site outline thickness');
    [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].forEach((size) => {
      const option = document.createElement('option');
      option.value = String(size);
      option.textContent = String(size);
      if (size === this.outlineThickness) option.selected = true;
      select.appendChild(option);
    });
    select.addEventListener('change', () => {
      this.setDisplay({ outlineThickness: Number(select.value) });
    });
    label.append(caption, select);
    return label;
  }

  styleRow() {
    const label = document.createElement('label');
    label.style.cssText = 'display:flex; align-items:center; gap:8px; min-height:44px;';
    label.htmlFor = 'landing-outline-style';
    const caption = document.createElement('span');
    caption.textContent = 'Site outline style';
    caption.style.flex = '1';
    const select = document.createElement('select');
    select.id = 'landing-outline-style';
    select.setAttribute('aria-label', 'Site outline style');
    [['solid', 'Solid'], ['dashed', 'Dashed']].forEach(([value, text]) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = text;
      if (value === this.outlineStyle) option.selected = true;
      select.appendChild(option);
    });
    select.addEventListener('change', () => {
      this.setDisplay({ outlineStyle: select.value });
    });
    label.append(caption, select);
    return label;
  }

  // --- Planetary Entry, Descent & Landing (EDL) Solvers ---

  /**
   * Calculate spacecraft ballistic coefficient (beta).
   * @param {number} massKg - Spacecraft entry mass in kg
   * @param {number} [dragCoeff=1.4] - Hypersonic drag coefficient (Cd)
   * @param {number} [crossSectionAreaM2=15.9] - Aeroshell frontal area (pi * r^2)
   * @returns {number} Ballistic coefficient (kg/m^2)
   */
  static computeBallisticCoefficient(massKg, dragCoeff = 1.4, crossSectionAreaM2 = 15.9) {
    const cdA = Math.max(0.01, dragCoeff * crossSectionAreaM2);
    return massKg / cdA;
  }

  /**
   * Calculate hypersonic dynamic pressure (q).
   * @param {number} densityKgM3 - Atmospheric mass density (kg/m^3)
   * @param {number} velocityMs - Entry velocity in m/s
   * @returns {number} Dynamic pressure in Pascals (N/m^2)
   */
  static computeDynamicPressure(densityKgM3, velocityMs) {
    return 0.5 * Math.max(0, densityKgM3) * (velocityMs * velocityMs);
  }

  /**
   * Find the nearest landing site from arbitrary planetary coordinates.
   * @param {number} lat - Latitude in degrees
   * @param {number} lon - Longitude in degrees
   * @param {Array<object>} sites - Array of landing site objects
   * @param {string} [body='mars'] - Target body
   * @returns {object|null} Nearest landing site with distance in km
   */
  static findNearestLandingSite(lat, lon, sites = [], body = 'mars') {
    const filtered = sites.filter(s => (s.body || 'mars').toLowerCase() === body.toLowerCase());
    if (filtered.length === 0) return null;

    let nearest = null;
    let minDistance = Infinity;

    filtered.forEach(s => {
      // Haversine distance
      const R = getPlanetaryRadius(body, 'mean');
      const dLat = (s.lat - lat) * Math.PI / 180;
      const dLon = (s.lon - lon) * Math.PI / 180;
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(lat * Math.PI / 180) * Math.cos(s.lat * Math.PI / 180) *
                Math.sin(dLon / 2) * Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
      const dist = R * c;

      if (dist < minDistance) {
        minDistance = dist;
        nearest = { ...s, distanceKm: parseFloat(dist.toFixed(2)) };
      }
    });

    return nearest;
  }

  // --- Entry Deceleration, Parachute Dynamics & Site Filters ---

  /**
   * Calculate peak atmospheric entry deceleration (g-load) using analytical Chapman approximation.
   * a_max = (v_entry^2 * sin(gamma)) / (2 * e * H)
   * @param {number} entryVelocityMs - Atmospheric entry velocity in m/s (e.g. 5800 m/s for Mars)
   * @param {number} flightPathAngleDeg - Entry flight path angle in degrees (e.g. 12 deg)
   * @param {number} [scaleHeightMeters=11100] - Atmospheric scale height (H)
   * @returns {{peakDecelM_S2: number, peakDecelGLoad: number}}
   */
  static computePeakDecelerationG(entryVelocityMs, flightPathAngleDeg, scaleHeightMeters = 11100) {
    const gammaRad = Math.abs(flightPathAngleDeg) * Math.PI / 180.0;
    const aMax = (Math.pow(entryVelocityMs, 2) * Math.sin(gammaRad)) / (2.0 * Math.E * scaleHeightMeters);
    const gLoad = aMax / 9.80665;

    return {
      peakDecelM_S2: parseFloat(aMax.toFixed(1)),
      peakDecelGLoad: parseFloat(gLoad.toFixed(2))
    };
  }

  /**
   * Calculate parachute terminal descent equilibrium velocity.
   * v_term = sqrt((2 * m * g) / (rho * Cd * A))
   * @param {number} massKg - Descent stage mass in kg (e.g. 1025 kg for Perseverance/Curiosity)
   * @param {number} [surfaceDensityKgM3=0.015] - Atmospheric density at parachute deployment
   * @param {number} [parachuteAreaM2=360] - Parachute canopy reference area (e.g. 21.5 m disk-gap-band)
   * @param {number} [parachuteCd=2.0] - Parachute drag coefficient
   * @param {number} [gMars=3.72076] - Mars gravitational acceleration
   * @returns {number} Terminal descent speed in m/s
   */
  static computeTerminalDescentVelocity(massKg, surfaceDensityKgM3 = 0.015, parachuteAreaM2 = 360, parachuteCd = 2.0, gMars = 3.72076) {
    const denom = surfaceDensityKgM3 * parachuteCd * parachuteAreaM2;
    if (denom <= 0) return Infinity;
    const vTerm = Math.sqrt((2.0 * massKg * gMars) / denom);
    return parseFloat(vTerm.toFixed(2));
  }

  /**
   * Filter landing sites by space agency, body, and operational status.
   * @param {Array<object>} sites
   * @param {{agency?: string, body?: string, minYear?: number, maxYear?: number}} [filters={}]
   * @returns {Array<object>}
   */
  static filterSitesByAgencyOrYear(sites = [], filters = {}) {
    return sites.filter(s => {
      if (filters.body && (s.body || 'mars').toLowerCase() !== filters.body.toLowerCase()) return false;
      if (filters.agency && s.agency && !s.agency.toUpperCase().includes(filters.agency.toUpperCase())) return false;
      if (filters.minYear && s.year && s.year < filters.minYear) return false;
      if (filters.maxYear && s.year && s.year > filters.maxYear) return false;
      return true;
    });
  }

  // --- Aerodynamic Stagnation Heat Flux & Dispersion Ellipse Solvers ---

  /**
   * Calculate Sutton-Graves stagnation point convective heat flux in Martian CO2 atmosphere.
   * q_stag = k * sqrt(rho / Rn) * v^3
   * @param {number} entryVelocityMs - Entry speed in m/s (e.g. 5800 m/s)
   * @param {number} densityKgM3 - Atmospheric density at peak heating in kg/m^3 (e.g. 1.5e-4 kg/m^3)
   * @param {number} [noseRadiusMeters=0.6] - Aeroshell spherical nose radius in meters (e.g. 0.6 m for Mars 2020)
   * @returns {{heatFluxW_M2: number, heatFluxW_Cm2: number}}
   */
  static computeStagnationPointHeatFlux(entryVelocityMs, densityKgM3, noseRadiusMeters = 0.6) {
    const kMars = 1.898e-4; // Sutton-Graves constant for pure CO2 (kg^0.5 / m)
    const rn = Math.max(0.01, noseRadiusMeters);
    const rho = Math.max(0, densityKgM3);

    const qFluxW_M2 = kMars * Math.sqrt(rho / rn) * Math.pow(entryVelocityMs, 3);
    const qFluxW_Cm2 = qFluxW_M2 / 10000.0; // 1 W/cm^2 = 10,000 W/m^2

    return {
      heatFluxW_M2: parseFloat(qFluxW_M2.toFixed(1)),
      heatFluxW_Cm2: parseFloat(qFluxW_Cm2.toFixed(2))
    };
  }

  /**
   * Calculate surface footprint area of a landing dispersion ellipse.
   * A = pi * a * b
   * @param {number} aKm - Semi-major axis in km
   * @param {number} bKm - Semi-minor axis in km
   * @returns {{areaKm2: number, perimeterKm: number}}
   */
  static computeEllipseSurfaceArea(aKm, bKm) {
    const a = Math.max(0, aKm);
    const b = Math.max(0, bKm);
    const area = Math.PI * a * b;

    // Ramanujan's perimeter approximation: pi * [3(a+b) - sqrt((3a+b)(a+3b))]
    const perimeter = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));

    return {
      areaKm2: parseFloat(area.toFixed(2)),
      perimeterKm: parseFloat(perimeter.toFixed(2))
    };
  }

  /**
   * Check if a geographic coordinate is within a landing dispersion ellipse.
   * @param {number} lat - Target point latitude
   * @param {number} lon - Target point longitude
   * @param {number} centerLat - Ellipse center latitude
   * @param {number} centerLon - Ellipse center longitude
   * @param {number} aKm - Semi-major axis in km
   * @param {number} bKm - Semi-minor axis in km
   * @param {number} [azimuthDeg=0] - Ellipse major axis azimuth in degrees from North
   * @param {string} [body='mars'] - Planetary body key
   * @returns {boolean} True if point lies inside ellipse
   */
  static isPointInsideEllipse(lat, lon, centerLat, centerLon, aKm, bKm, azimuthDeg = 0, body = 'mars') {
    const R = getPlanetaryRadius(body, 'mean');
    const dLatKm = (lat - centerLat) * (Math.PI / 180.0) * R;
    const dLonKm = (lon - centerLon) * (Math.PI / 180.0) * R * Math.cos(centerLat * Math.PI / 180.0);

    // Rotate into ellipse coordinate system
    const thetaRad = -azimuthDeg * Math.PI / 180.0;
    const xRot = dLonKm * Math.cos(thetaRad) - dLatKm * Math.sin(thetaRad);
    const yRot = dLonKm * Math.sin(thetaRad) + dLatKm * Math.cos(thetaRad);

    const normDistSq = Math.pow(xRot / Math.max(0.01, bKm), 2) + Math.pow(yRot / Math.max(0.01, aKm), 2);
    return normDistSq <= 1.0;
  }
}


