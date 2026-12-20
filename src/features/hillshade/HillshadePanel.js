import { EVENTS } from '../../constants.js';

/**
 * @module features/hillshade/HillshadePanel
 * @description UI panel for controlling real-time hillshade (relief shading)
 * derived from the MOLA digital elevation model. Exposes sliders for sun
 * azimuth, altitude, vertical exaggeration, and layer opacity, plus a toggle
 * button to enable or disable the effect.
 */

/**
 * @class HillshadePanel
 * @description Provides UI controls for the hillshade layer.
 * Controls azimuth, altitude, vertical exaggeration, and opacity.
 */
export class HillshadePanel {
  /**
   * @param {HTMLElement} container
   * @param {import('./HillshadeLayer.js').HillshadeLayer} hillshadeLayer
   */
  constructor(container, hillshadeLayer) {
    this.container = container;
    this.layer = hillshadeLayer;
    this._build();
  }

  _build() {
    this.container.innerHTML = `
      <div style="padding:10px">
        <div style="margin-bottom:8px; font-size:12px; color:#aaa">
          Real-time relief shading from MOLA DEM.
        </div>

        <button id="hillshade-toggle-btn" class="tool-btn">Enable Hillshade</button>

        <div id="hillshade-controls" style="margin-top:10px; display:none">
          <div class="style-field">
            <label for="hs-azimuth-val">Azimuth</label>
            <input type="number" id="hs-azimuth-val" min="0" max="360" step="any" value="45" aria-label="Azimuth" style="width:100%; min-height:44px;">
            <input type="range" id="hs-azimuth" min="0" max="360" value="45" step="1" aria-label="Azimuth slider">
          </div>
          <div class="style-field">
            <label for="hs-altitude-val">Elevation</label>
            <input type="number" id="hs-altitude-val" min="0" max="90" step="any" value="25" aria-label="Elevation" style="width:100%; min-height:44px;">
            <input type="range" id="hs-altitude" min="0" max="90" value="25" step="1" aria-label="Elevation slider">
          </div>
          <div class="style-field">
            <label>Vertical Exaggeration: <span id="hs-zfactor-val">1.5</span>x</label>
            <input type="range" id="hs-zfactor" min="0.5" max="5" value="1.5" step="0.5">
          </div>
          <div class="style-field">
            <label>Opacity: <span id="hs-opacity-val">50</span>%</label>
            <input type="range" id="hs-opacity" min="10" max="100" value="50" step="5">
          </div>
        </div>
      </div>
    `;

    const toggleBtn = this.container.querySelector('#hillshade-toggle-btn');
    const controls = this.container.querySelector('#hillshade-controls');

    toggleBtn.addEventListener('click', () => {
      const active = this.layer.toggle();
      toggleBtn.textContent = active ? 'Disable Hillshade' : 'Enable Hillshade';
      toggleBtn.classList.toggle('active', active);
      controls.style.display = active ? 'block' : 'none';
    });

    // Sliders
    const azimuth = this.container.querySelector('#hs-azimuth');
    const azimuthVal = this.container.querySelector('#hs-azimuth-val');
    const altitude = this.container.querySelector('#hs-altitude');
    const altitudeVal = this.container.querySelector('#hs-altitude-val');
    const zfactor = this.container.querySelector('#hs-zfactor');
    const opacity = this.container.querySelector('#hs-opacity');

    const showSun = () => {
      azimuth.value = String(this.layer.azimuth);
      azimuthVal.value = String(this.layer.azimuth);
      altitude.value = String(this.layer.altitude);
      altitudeVal.value = String(this.layer.altitude);
    };
    showSun();

    azimuth.addEventListener('input', () => {
      this.layer.setParams({ azimuth: azimuth.value });
      showSun();
    });
    azimuthVal.addEventListener('change', () => {
      this.layer.setParams({ azimuth: azimuthVal.value });
      showSun();
    });

    altitude.addEventListener('input', () => {
      this.layer.setParams({ altitude: altitude.value });
      showSun();
    });
    altitudeVal.addEventListener('change', () => {
      this.layer.setParams({ altitude: altitudeVal.value });
      showSun();
    });

    zfactor.addEventListener('input', (e) => {
      this.container.querySelector('#hs-zfactor-val').textContent = e.target.value;
      this.layer.setParams({ zFactor: parseFloat(e.target.value) });
    });

    opacity.addEventListener('input', (e) => {
      this.container.querySelector('#hs-opacity-val').textContent = e.target.value;
      this.layer.setParams({ opacity: parseInt(e.target.value) / 100 });
    });

    document.addEventListener(EVENTS.BODY_CHANGED, () => {
      toggleBtn.textContent = 'Enable Hillshade';
      toggleBtn.classList.remove('active');
      controls.style.display = 'none';
    });
  }
}

// Loaded with the map app. The dynamic import keeps this append clear of
// the other open edits earlier in this file.
if (typeof document !== 'undefined' && document.getElementById('map')) {
  import('../../ui/scaleRulerColor.js').then((mod) => mod.scheduleScaleRulerColor());
}
