import { EVENTS } from '../../constants.js';
import { getPlanetaryRadius } from '../../util/geo.js';
import {
  DEFAULT_GROUND_TRACK_COLOR,
  DEFAULT_GROUND_TRACK_WEIGHT,
  mixGroundTrackColor,
  normalizeGroundTrackColor
} from './groundTrackColor.js';

/**
 * GroundTrackLayer visualizes spacecraft ground tracks on the map.
 * Uses pre-computed orbital parameters to generate track paths
 * for Mars orbiters (MRO, Odyssey, MAVEN, Mars Express, MGS).
 *
 * Ground tracks are approximated using Keplerian orbital elements
 * since we cannot access SPICE data from the browser.
 */
export class GroundTrackLayer {
  constructor(map) {
    this.map = map;
    this.trackGroup = L.layerGroup();
    this.isActive = false;
    this.activeTracks = new Map(); // spacecraft -> L.Polyline[]
    this.begColor = DEFAULT_GROUND_TRACK_COLOR;
    this.endColor = DEFAULT_GROUND_TRACK_COLOR;
    this._syncGroup();

    /**
     * Approximate orbital parameters for Mars orbiters.
     * period in minutes, inclination in degrees, altitude in km, swath in km
     */
    this.spacecraft = {
      'MRO': {
        name: 'Mars Reconnaissance Orbiter (CTX/HiRISE)',
        period: 112,
        inclination: 92.65,
        altitude: 250,
        swathKm: 30,
        color: '#4dabf7',
        active: true
      },
      'ODY': {
        name: 'Mars Odyssey (THEMIS)',
        period: 118.5,
        inclination: 93.06,
        altitude: 400,
        swathKm: 32,
        color: '#51cf66',
        active: true
      },
      'MAVEN': {
        name: 'MAVEN (IUVS)',
        period: 270,
        inclination: 75,
        altitude: 6200,
        swathKm: 120,
        color: '#ffd43b',
        active: true
      },
      'MEX': {
        name: 'Mars Express (HRSC)',
        period: 420,
        inclination: 86.35,
        altitude: 10530,
        swathKm: 52,
        color: '#ff922b',
        active: true
      },
      'MGS': {
        name: 'Mars Global Surveyor (MOC)',
        period: 117.65,
        inclination: 92.96,
        altitude: 370,
        swathKm: 30,
        color: '#da77f2',
        active: false  // Mission ended 2006
      }
    };

    document.addEventListener(EVENTS.BODY_CHANGED, (e) => {
      const body = (e?.detail?.body || 'mars').toLowerCase();
      if (body !== 'mars') {
        this.clearAll();
        this.deactivate();
      }
    });
  }

  /**
   * Activate the ground track layer.
   */
  activate() {
    if (this.isActive) return;
    this.isActive = true;
    this.trackGroup.addTo(this.map);
  }

  /**
   * Deactivate the ground track layer.
   */
  deactivate() {
    if (!this.isActive) return;
    this.isActive = false;
    this.map.removeLayer(this.trackGroup);
  }

  /**
   * Set the desktop start and end colors and redraw tracks already on the map.
   * @param {string} beg
   * @param {string} end
   * @returns {{beg: string, end: string}}
   */
  setColors(beg, end) {
    const nextBeg = normalizeGroundTrackColor(beg, this.begColor);
    const nextEnd = normalizeGroundTrackColor(end, this.endColor);
    const changed = nextBeg !== this.begColor || nextEnd !== this.endColor;
    this.begColor = nextBeg;
    this.endColor = nextEnd;
    this._syncGroup();
    if (changed) {
      for (const id of [...this.activeTracks.keys()]) this._generateTrack(id);
    }
    return { beg: this.begColor, end: this.endColor };
  }

  _syncGroup() {
    this.trackGroup.options.groundTrackBeg = this.begColor;
    this.trackGroup.options.groundTrackEnd = this.endColor;
    this.trackGroup.options.groundTrackWeight = DEFAULT_GROUND_TRACK_WEIGHT;
  }

  /**
   * Toggle visibility of a specific spacecraft track.
   * @param {string} scId - Spacecraft ID (e.g., 'MRO')
   * @param {boolean} show - Whether to show
   */
  toggleSpacecraft(scId, show) {
    if (show) {
      this._generateTrack(scId);
    } else {
      this._removeTrack(scId);
    }
  }

  /**
   * Generate a ground track for a spacecraft.
   * This is an approximation using simple orbital mechanics.
   * @param {string} scId
   * @param {number} [orbits=3] - Number of orbits to display
   */
  _generateTrack(scId, orbits = 3) {
    const sc = this.spacecraft[scId];
    if (!sc) return;

    this._removeTrack(scId);

    const marsRotationPeriod = 24.6229 * 60; // Mars sidereal day in minutes
    const periodMin = sc.period;
    const inclination = sc.inclination * Math.PI / 180;
    const pointsPerOrbit = 180;
    const totalPoints = orbits * pointsPerOrbit;

    // Use current time as epoch reference for varying tracks
    const epochOffset = (Date.now() / 60000) % marsRotationPeriod;

    const tracks = [];
    let currentSegment = [];

    for (let i = 0; i <= totalPoints; i++) {
      const t = (i / pointsPerOrbit) * periodMin; // time in minutes
      const trueAnomaly = (2 * Math.PI * i) / pointsPerOrbit;

      // Latitude: determined by inclination and position in orbit
      let lat = Math.asin(Math.sin(inclination) * Math.sin(trueAnomaly)) * 180 / Math.PI;

      // Longitude: advances due to Mars rotation
      // The ascending node regresses due to J2 perturbation
      const j2Rate = -0.0045; // degrees per minute (approximate for Mars J2)
      const nodeRegression = j2Rate * t;
      const marsRotation = (t / marsRotationPeriod) * 360;
      let lon = (epochOffset / marsRotationPeriod * 360) + nodeRegression - marsRotation +
                Math.atan2(Math.cos(inclination) * Math.sin(trueAnomaly), Math.cos(trueAnomaly)) * 180 / Math.PI;

      // Normalize to -180..180
      lon = ((lon + 540) % 360) - 180;

      // Handle segment breaks at antimeridian crossing
      if (currentSegment.length > 0) {
        const prevLon = currentSegment[currentSegment.length - 1][1];
        if (Math.abs(lon - prevLon) > 170) {
          // Antimeridian crossing: start new segment
          tracks.push([...currentSegment]);
          currentSegment = [];
        }
      }

      currentSegment.push([lat, lon]);
    }
    if (currentSegment.length > 1) tracks.push(currentSegment);

    // Create polylines and swath corridors
    const layers = [];
    let pointCursor = 0;
    const totalSteps = tracks.reduce((sum, segment) => sum + Math.max(0, segment.length - 1), 0);
    let popupBound = false;
    tracks.forEach(segment => {
      // Swath footprint corridor (translucent background buffer)
      const swath = L.polyline(segment, {
        color: sc.color,
        weight: Math.max(6, Math.min(24, (sc.swathKm || 30) / 4)),
        opacity: 0.15,
        lineCap: 'round',
        className: 'groundtrack-swath'
      });
      this.trackGroup.addLayer(swath);
      layers.push(swath);

      const span = Math.max(1, segment.length - 1);
      const t0 = totalSteps === 0 ? 0 : pointCursor / totalSteps;
      pointCursor += span;
      const t1 = totalSteps === 0 ? 1 : pointCursor / totalSteps;
      const pieces = this._centerlinePieces(segment, t0, t1);
      pieces.forEach((piece) => {
        const pl = L.polyline(piece.latlngs, {
          color: piece.color,
          weight: DEFAULT_GROUND_TRACK_WEIGHT,
          opacity: 0.85,
          dashArray: '6,4',
          className: 'groundtrack-line',
          groundTrackRole: 'centerline',
          groundTrackColor: piece.color,
          groundTrackWeight: DEFAULT_GROUND_TRACK_WEIGHT
        });
        if (!popupBound) {
          pl.bindPopup(this._trackPopup(sc));
          popupBound = true;
        }
        this.trackGroup.addLayer(pl);
        layers.push(pl);
      });
    });

    // Add orbit label at the midpoint
    if (tracks.length > 0 && tracks[0].length > 2) {
      const midIdx = Math.floor(tracks[0].length / 2);
      const midPoint = tracks[0][midIdx];
      const label = L.marker(midPoint, {
        icon: L.divIcon({
          className: 'groundtrack-label',
          html: `<span style="color:${sc.color}; font-size:10px; font-weight:bold; text-shadow: 0 0 3px #000; background: rgba(0,0,0,0.5); padding: 1px 4px; border-radius: 2px;">🛰️ ${scId}</span>`,
          iconSize: [60, 16],
          iconAnchor: [30, 8]
        })
      });
      layers.push(label);
      this.trackGroup.addLayer(label);
    }

    this.activeTracks.set(scId, layers);

    document.dispatchEvent(new CustomEvent(EVENTS.GROUNDTRACK_LOADED, {
      detail: { spacecraft: scId, segments: tracks.length }
    }));
  }

  _centerlinePieces(segment, t0, t1) {
    if (!segment || segment.length < 2) return [];
    if (this.begColor === this.endColor) {
      return [{ latlngs: segment, color: this.begColor }];
    }
    const pieces = [];
    const chunk = 20;
    for (let i = 0; i < segment.length - 1; i += chunk) {
      const slice = segment.slice(i, Math.min(segment.length, i + chunk + 1));
      const reachesEnd = i + chunk >= segment.length - 1;
      const local = reachesEnd || segment.length <= 1 ? 1 : i / (segment.length - 1);
      const t = t0 + (t1 - t0) * local;
      pieces.push({
        latlngs: slice,
        color: mixGroundTrackColor(this.begColor, this.endColor, t)
      });
    }
    return pieces;
  }

  _trackPopup(sc) {
    const root = document.createElement('div');
    root.style.cssText = 'font-family:sans-serif; font-size:11px;';
    const title = document.createElement('strong');
    title.textContent = sc.name;
    root.appendChild(title);
    for (const line of [
      `Altitude: ${sc.altitude} km`,
      `Period: ${sc.period} min`,
      `Inclination: ${sc.inclination}°`,
      `Instrument Swath: ~${sc.swathKm || 30} km`,
      'Approximate Keplerian track, not a live ephemeris.'
    ]) {
      root.appendChild(document.createElement('br'));
      const row = document.createElement('span');
      row.textContent = line;
      root.appendChild(row);
    }
    return root;
  }

  /**
   * Remove a specific spacecraft track.
   * @param {string} scId
   */
  _removeTrack(scId) {
    const layers = this.activeTracks.get(scId);
    if (layers) {
      layers.forEach(l => this.trackGroup.removeLayer(l));
      this.activeTracks.delete(scId);
    }
  }

  /**
   * Clear all tracks.
   */
  clearAll() {
    this.trackGroup.clearLayers();
    this.activeTracks.clear();
  }

  /**
   * Get list of available spacecraft.
   * @returns {Array<{id: string, name: string, active: boolean, color: string}>}
   */
  getSpacecraftList() {
    return Object.entries(this.spacecraft).map(([id, sc]) => ({
      id,
      name: sc.name,
      active: sc.active,
      color: sc.color
    }));
  }

  // --- Orbital Mechanics & Ephemeris Solvers ---

  /**
   * Compute Keplerian circular orbital period.
   * @param {number} altitudeKm - Orbital altitude above mean radius (km)
   * @param {string} [body='mars'] - Planetary body name
   * @returns {{periodMinutes: number, periodSeconds: number, orbitalVelocityKms: number}}
   */
  static computeOrbitalPeriod(altitudeKm, body = 'mars') {
    const bodyLow = body.toLowerCase();
    const R = getPlanetaryRadius(body, 'mean');
    const mu = bodyLow === 'moon' ? 4902.8 : bodyLow === 'earth' ? 398600.44 : bodyLow === 'europa' ? 3202.73 : 42828.37; // km^3/s^2

    const a = R + Math.max(0, altitudeKm);
    const periodSec = 2 * Math.PI * Math.sqrt(Math.pow(a, 3) / mu);
    const vOrbitKms = Math.sqrt(mu / a);

    return {
      periodMinutes: parseFloat((periodSec / 60).toFixed(2)),
      periodSeconds: parseFloat(periodSec.toFixed(1)),
      orbitalVelocityKms: parseFloat(vOrbitKms.toFixed(3)),
      semiMajorAxisKm: a
    };
  }

  /**
   * Compute J2 gravitational oblateness nodal precession rate (dOmega/dt).
   * @param {number} altitudeKm - Orbital altitude (km)
   * @param {number} inclinationDeg - Orbit inclination in degrees
   * @param {string} [body='mars'] - Planetary body
   * @returns {{degPerDay: number, degPerMin: number, isSunSynchronous: boolean}}
   */
  static computeJ2NodalPrecession(altitudeKm, inclinationDeg, body = 'mars') {
    const bodyLow = body.toLowerCase();
    const R = getPlanetaryRadius(body, 'mean');
    const mu = bodyLow === 'moon' ? 4902.8 : bodyLow === 'earth' ? 398600.44 : bodyLow === 'europa' ? 3202.73 : 42828.37;
    const J2 = bodyLow === 'moon' ? 0.000203 : bodyLow === 'earth' ? 0.00108263 : bodyLow === 'europa' ? 0.000438 : 0.00196045;

    const a = R + altitudeKm;
    const n = Math.sqrt(mu / Math.pow(a, 3)); // mean motion in rad/s
    const incRad = inclinationDeg * Math.PI / 180;

    // dOmega/dt = -1.5 * J2 * (R/a)^2 * n * cos(i) in rad/s
    const dOmegaRadSec = -1.5 * J2 * Math.pow(R / a, 2) * n * Math.cos(incRad);
    const degPerDay = (dOmegaRadSec * 180 / Math.PI) * 86400;
    const degPerMin = (dOmegaRadSec * 180 / Math.PI) * 60;

    // Sun-synchronous target rate on Mars: 360 deg / 686.98 days = 0.524 deg/day
    const isSunSync = Math.abs(degPerDay - 0.524) < 0.1;

    return {
      degPerDay: parseFloat(degPerDay.toFixed(4)),
      degPerMin: parseFloat(degPerMin.toFixed(6)),
      isSunSynchronous: isSunSync
    };
  }

  /**
   * Compute planetary ground track longitudinal drift per orbit and daily cycles.
   * @param {number} periodMinutes - Orbital period in minutes
   * @param {string} [body='mars'] - Planetary body
   * @returns {{orbitsPerSol: number, driftDegPerOrbit: number, groundTrackShiftKm: number}}
   */
  static computeGroundTrackRepeatCycle(periodMinutes, body = 'mars') {
    const bodyLow = body.toLowerCase();
    const R = getPlanetaryRadius(body, 'mean');
    const solMinutes = bodyLow === 'moon' ? 27.32 * 1440 : bodyLow === 'earth' ? 1440.0 : bodyLow === 'europa' ? 5113.7 : (24.6229 * 60);

    const orbitsPerSol = solMinutes / periodMinutes;
    const driftDegPerOrbit = (periodMinutes / solMinutes) * 360;
    const equatorCircumferenceKm = 2 * Math.PI * R;
    const groundTrackShiftKm = (driftDegPerOrbit / 360) * equatorCircumferenceKm;

    return {
      orbitsPerSol: parseFloat(orbitsPerSol.toFixed(2)),
      driftDegPerOrbit: parseFloat(driftDegPerOrbit.toFixed(2)),
      groundTrackShiftKm: parseFloat(groundTrackShiftKm.toFixed(1))
    };
  }
}

