import { KRCEngine } from './KRCEngine.js';
import { KRCChart } from './KRCChart.js';
import { EventBus } from '../../core/EventBus.js';
import { EVENTS } from '../../constants.js';
import {
  PROVENANCE_KIND,
  provenanceBannerHTML
} from '../../ui/ScienceProvenance.js';
import {
  defaultKrcDisplay,
  defaultKrcPointName,
  normalizeKrcColor,
  normalizeKrcLabelSize,
  uniqueKrcName
} from './krcDisplay.js';

/**
 * @module KRCPanel
 * @description UI control panel for a client-side Kieffer-style KRC 1D thermal simulation.
 * Output is a physics model, not TES/THEMIS or in-situ measured temperatures.
 */
export class KRCPanel {
  /**
   * @param {HTMLElement|string} container - DOM element or ID
   * @param {L.Map} map - Leaflet map instance
   */
  constructor(container, map) {
    this.container = typeof container === 'string' ? document.getElementById(container) : container;
    this.map = map;
    this.chart = null;
    this.isPicking = false;
    this.lastResult = null;
    this.seasonalData = null;
    this.points = [];
    this.pickedLng = 0;
    this.display = defaultKrcDisplay();
    this.layerGroup = (typeof L !== 'undefined' && map && typeof map.addLayer === 'function')
      ? L.layerGroup().addTo(map)
      : null;
    this._syncGroup();

    if (this.container) {
      this.init();
    }
  }

  init() {
    this.container.innerHTML = `
      <div style="padding: 10px; font-size: 12px; color: #e2e8f0;">
        ${provenanceBannerHTML({
          kind: PROVENANCE_KIND.MODEL,
          titleId: 'krc-provenance-title',
          title: 'KRC 1D thermal simulation',
          bodyId: 'krc-disclaimer',
          body: 'Client-side Kieffer-style heat-conduction model. Results are simulated temperatures, not TES, THEMIS, or lander measurements.',
          sourceId: 'krc-source-string',
          source: 'Source: 1D analytical / numerical thermal model (simulation)'
        })}

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 8px 0;">
          <div>
            <label style="font-size: 10px; color: #94a3b8; display: block;">Latitude (°)</label>
            <input type="number" id="krc-input-lat" class="tool-select" style="width: 100%; box-sizing: border-box;" value="0" min="-90" max="90" step="1">
          </div>
          <div>
            <label style="font-size: 10px; color: #94a3b8; display: block;">Solar Longitude L<sub>s</sub> (°)</label>
            <input type="number" id="krc-input-ls" class="tool-select" style="width: 100%; box-sizing: border-box;" value="0" min="0" max="360" step="5">
          </div>
          <div>
            <label style="font-size: 10px; color: #94a3b8; display: block;">Thermal Inertia (SI)</label>
            <input type="number" id="krc-input-ti" class="tool-select" style="width: 100%; box-sizing: border-box;" value="250" min="30" max="1500" step="25" title="J m^-2 K^-1 s^-1/2">
          </div>
          <div>
            <label style="font-size: 10px; color: #94a3b8; display: block;">Albedo (0.05-0.4)</label>
            <input type="number" id="krc-input-albedo" class="tool-select" style="width: 100%; box-sizing: border-box;" value="0.25" min="0.05" max="0.45" step="0.01">
          </div>
          <div>
            <label style="font-size: 10px; color: #94a3b8; display: block;">Dust Opacity τ</label>
            <input type="number" id="krc-input-tau" class="tool-select" style="width: 100%; box-sizing: border-box;" value="0.3" min="0.1" max="3.0" step="0.1">
          </div>
          <div>
            <label style="font-size: 10px; color: #94a3b8; display: block;">Elevation (m)</label>
            <input type="number" id="krc-input-elev" class="tool-select" style="width: 100%; box-sizing: border-box;" value="0" min="-8000" max="22000" step="500">
          </div>
        </div>

        <div style="display: flex; gap: 6px; margin-bottom: 10px;">
          <button id="krc-pick-btn" class="tool-btn" style="flex: 1; font-size: 11px; background: #334155;">📍 Pick Location</button>
          <button id="krc-run-btn" class="tool-btn" style="flex: 1; font-size: 11px; background: #ea580c; font-weight: 600;">Run Simulation</button>
        </div>

        <div id="krc-summary-card" style="display: none; background: #0f172a; border: 1px solid #1e293b; border-radius: 4px; padding: 6px 8px; margin-bottom: 10px; font-size: 10px;">
          <div id="krc-result-source" class="science-provenance__source" style="margin-bottom: 4px;">Source: 1D KRC thermal model (simulation)</div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px;">
            <div>T<sub>max</sub>: <b id="krc-res-max" style="color: #f87171;">--</b></div>
            <div>T<sub>min</sub>: <b id="krc-res-min" style="color: #60a5fa;">--</b></div>
            <div>T<sub>mean</sub>: <b id="krc-res-mean" style="color: #facc15;">--</b></div>
            <div>ΔT (Range): <b id="krc-res-range" style="color: #e2e8f0;">--</b></div>
            <div>Skin Depth: <b id="krc-res-skindepth" style="color: #c084fc;">--</b></div>
            <div id="krc-res-frost" style="color: #38bdf8; font-weight: 600; display: none;">❄ CO₂ Frost</div>
          </div>
        </div>

        <div id="krc-chart-container" style="margin-bottom: 8px;"></div>

        <div style="display: flex; gap: 6px;">
          <button id="krc-export-csv-btn" class="tool-btn" style="flex: 1; font-size: 11px;">Export CSV</button>
        </div>
      </div>
    `;

    this.latInput = this.container.querySelector('#krc-input-lat');
    this.lsInput = this.container.querySelector('#krc-input-ls');
    this.tiInput = this.container.querySelector('#krc-input-ti');
    this.albedoInput = this.container.querySelector('#krc-input-albedo');
    this.tauInput = this.container.querySelector('#krc-input-tau');
    this.elevInput = this.container.querySelector('#krc-input-elev');
    this.pickBtn = this.container.querySelector('#krc-pick-btn');
    this.runBtn = this.container.querySelector('#krc-run-btn');
    this.exportCsvBtn = this.container.querySelector('#krc-export-csv-btn');
    this.summaryCard = this.container.querySelector('#krc-summary-card');

    this.chart = new KRCChart(this.container.querySelector('#krc-chart-container'));
    this.mountPointControls();

    this.bindEvents();

    // Synchronize with global time changes
    EventBus.on(EVENTS.TIME_CHANGED, (detail) => {
      if (detail && typeof detail.Ls === 'number' && !this.isPicking) {
        this.lsInput.value = detail.Ls.toFixed(1);
      }
    });

    const resetPick = () => {
      if (this.isPicking) {
        this.isPicking = false;
        this.pickBtn.style.background = '#334155';
        this.pickBtn.innerText = '📍 Pick Location';
        this.map.getContainer().style.cursor = '';
      }
    };

    EventBus.on(EVENTS.BODY_CHANGED, () => {
      resetPick();
      this.clearPoints();
    });
    EventBus.on(EVENTS.VIEW_MODE_CHANGED, resetPick);
  }

  bindEvents() {
    this.runBtn.addEventListener('click', () => this.runSimulation());

    this.pickBtn.addEventListener('click', () => {
      this.isPicking = !this.isPicking;
      this.pickBtn.style.background = this.isPicking ? '#0284c7' : '#334155';
      this.pickBtn.innerText = this.isPicking ? 'Click map...' : '📍 Pick Location';
      this.map.getContainer().style.cursor = this.isPicking ? 'crosshair' : '';
    });

    this.map.on('click', (e) => {
      if (!this.isPicking) return;
      this.latInput.value = e.latlng.lat.toFixed(2);
      this.pickedLng = e.latlng.lng;
      this.isPicking = false;
      this.pickBtn.style.background = '#334155';
      this.pickBtn.innerText = '📍 Pick Location';
      this.map.getContainer().style.cursor = '';
      this.runSimulation();
    });

    this.exportCsvBtn.addEventListener('click', () => this.exportCSV());
  }

  runSimulation() {
    const lat = parseFloat(this.latInput.value) || 0;
    const Ls = parseFloat(this.lsInput.value) || 0;
    const thermalInertia = parseFloat(this.tiInput.value) || 250;
    const albedo = parseFloat(this.albedoInput.value) || 0.25;
    const tau = parseFloat(this.tauInput.value) || 0.3;
    const elevation = parseFloat(this.elevInput.value) || 0;

    const result = KRCEngine.simulateDiurnal({
      lat,
      Ls,
      thermalInertia,
      albedo,
      tau,
      elevation
    });

    const seasonal = KRCEngine.simulateSeasonal({
      lat,
      thermalInertia,
      albedo,
      tau,
      elevation
    });

    this.lastResult = result;
    this.seasonalData = seasonal;

    this.summaryCard.style.display = 'block';
    this.container.querySelector('#krc-res-max').innerText = `${result.summary.maxTemp} K (${(result.summary.maxTemp - 273.15).toFixed(1)}°C)`;
    this.container.querySelector('#krc-res-min').innerText = `${result.summary.minTemp} K (${(result.summary.minTemp - 273.15).toFixed(1)}°C)`;
    this.container.querySelector('#krc-res-mean').innerText = `${result.summary.meanTemp} K`;
    this.container.querySelector('#krc-res-range').innerText = `${result.summary.diurnalRange} K`;
    this.container.querySelector('#krc-res-skindepth').innerText = `${result.summary.skinDepthCm} cm`;
    
    const frostEl = this.container.querySelector('#krc-res-frost');
    frostEl.style.display = result.summary.co2FrostOccurs ? 'block' : 'none';

    this.chart.setResult(result, seasonal);
    this.addPoint(lat, this.pickedLng, this._nameValue());

    EventBus.emit(EVENTS.KRC_RESULT, result);
  }

  _nameValue() {
    const input = this.container.querySelector('#krc-point-name');
    return input ? input.value : defaultKrcPointName(this.points.length);
  }

  _setStatus(message) {
    const status = this.container.querySelector('#krc-point-status');
    if (status) status.textContent = message;
  }

  addPoint(lat, lng, name) {
    const check = uniqueKrcName(name, this.points.map((point) => point.name));
    if (!check.ok) {
      this._setStatus('Name must be unique.');
      return null;
    }
    const point = { name: check.name, lat, lng };
    this.points.push(point);
    this._drawPoint(point);
    this._syncGroup();
    const input = this.container.querySelector('#krc-point-name');
    if (input) input.value = defaultKrcPointName(this.points.length);
    this._setStatus('');
    return point;
  }

  setDisplay(partial = {}) {
    const next = { ...this.display };
    if (partial.showPoint != null) next.showPoint = !!partial.showPoint;
    if (partial.showLabel != null) next.showLabel = !!partial.showLabel;
    if (partial.fill != null) next.fill = normalizeKrcColor(partial.fill, this.display.fill);
    if (partial.outline != null) next.outline = normalizeKrcColor(partial.outline, this.display.outline);
    if (partial.labelColor != null) next.labelColor = normalizeKrcColor(partial.labelColor, this.display.labelColor);
    if (partial.labelSize != null) next.labelSize = normalizeKrcLabelSize(partial.labelSize, this.display.labelSize);
    this.display = next;
    this._redrawPoints();
    this._syncGroup();
  }

  clearPoints() {
    this.points = [];
    this.pickedLng = 0;
    if (this.layerGroup) this.layerGroup.clearLayers();
    const input = this.container.querySelector('#krc-point-name');
    if (input) input.value = defaultKrcPointName(0);
    this._setStatus('');
    this._syncGroup();
  }

  mountPointControls() {
    if (this.container.querySelector('#krc-point-display')) return;
    const root = document.createElement('div');
    root.id = 'krc-point-display';
    root.style.margin = '8px 0';

    const nameLabel = document.createElement('label');
    nameLabel.htmlFor = 'krc-point-name';
    nameLabel.textContent = 'Point name';
    const nameInput = document.createElement('input');
    nameInput.id = 'krc-point-name';
    nameInput.type = 'text';
    nameInput.value = defaultKrcPointName(0);
    nameInput.setAttribute('aria-label', 'Point name');
    nameInput.style.cssText = 'width:100%; min-height:44px; box-sizing:border-box;';

    const status = document.createElement('p');
    status.id = 'krc-point-status';
    status.setAttribute('role', 'status');
    status.style.cssText = 'min-height:1.2em; margin:4px 0; font-size:12px;';

    const showPoint = this._checkbox('krc-show-point', 'Show point', this.display.showPoint);
    const fill = this._color('krc-fill', 'Fill', this.display.fill);
    const outline = this._color('krc-outline', 'Outline', this.display.outline);
    const showLabel = this._checkbox('krc-show-label', 'Show label', this.display.showLabel);
    const size = this._select(
      'krc-label-size',
      'Label size',
      [10, 11, 12, 13, 14, 15, 16, 17, 18].map((n) => [String(n), String(n)]),
      String(this.display.labelSize)
    );
    const labelColor = this._color('krc-label-color', 'Label color', this.display.labelColor);

    root.append(nameLabel, nameInput, status, showPoint, fill, outline, showLabel, size, labelColor);
    const anchor = this.container.querySelector('#krc-run-btn');
    if (anchor && anchor.parentElement) {
      anchor.parentElement.insertAdjacentElement('afterend', root);
    } else {
      this.container.appendChild(root);
    }

    root.addEventListener('change', (event) => {
      if (event.target === nameInput) return;
      this.setDisplay({
        showPoint: showPoint.querySelector('input').checked,
        fill: fill.querySelector('input').value,
        outline: outline.querySelector('input').value,
        showLabel: showLabel.querySelector('input').checked,
        labelSize: size.querySelector('select').value,
        labelColor: labelColor.querySelector('input').value
      });
    });
  }

  _checkbox(id, labelText, checked) {
    const label = document.createElement('label');
    label.style.cssText = 'display:flex; align-items:center; gap:8px; min-height:44px;';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = id;
    input.checked = checked;
    input.style.cssText = 'width:20px; height:20px;';
    const text = document.createElement('span');
    text.textContent = labelText;
    label.append(input, text);
    return label;
  }

  _select(id, labelText, options, value) {
    const wrap = document.createElement('div');
    wrap.style.marginBottom = '6px';
    const label = document.createElement('label');
    label.htmlFor = id;
    label.textContent = labelText;
    const select = document.createElement('select');
    select.id = id;
    select.setAttribute('aria-label', labelText);
    select.style.cssText = 'width:100%; min-height:44px;';
    for (const [optValue, optLabel] of options) {
      const option = document.createElement('option');
      option.value = optValue;
      option.textContent = optLabel;
      select.appendChild(option);
    }
    select.value = value;
    wrap.append(label, select);
    return wrap;
  }

  _color(id, labelText, value) {
    const wrap = document.createElement('div');
    wrap.style.marginBottom = '6px';
    const label = document.createElement('label');
    label.htmlFor = id;
    label.textContent = labelText;
    const input = document.createElement('input');
    input.type = 'color';
    input.id = id;
    input.value = value;
    input.setAttribute('aria-label', labelText);
    input.style.cssText = 'width:100%; min-height:44px; padding:0;';
    wrap.append(label, input);
    return wrap;
  }

  _syncGroup() {
    if (!this.layerGroup) return;
    this.layerGroup.options.krcDisplay = { ...this.display };
    this.layerGroup.options.krcPointCount = this.points.length;
  }

  _redrawPoints() {
    if (!this.layerGroup) return;
    this.layerGroup.clearLayers();
    for (const point of this.points) this._drawPoint(point);
  }

  _drawPoint(point) {
    if (!this.layerGroup || typeof L === 'undefined') return;
    const marker = L.marker([point.lat, point.lng], {
      icon: createKrcIcon(this.display, point.name),
      keyboard: false,
      interactive: false,
      krcName: point.name,
      krcFill: this.display.fill,
      krcOutline: this.display.outline,
      krcLabelColor: this.display.labelColor,
      krcLabelSize: this.display.labelSize,
      krcShowPoint: this.display.showPoint,
      krcShowLabel: this.display.showLabel
    });
    point.marker = marker;
    marker.addTo(this.layerGroup);
  }

  exportCSV() {
    if (!this.lastResult || !this.lastResult.diurnalCurve) {
      alert('Please run a simulation first.');
      return;
    }

    let csv = 'LocalHour_LTST,SurfaceTemp_K,Subsurface10cm_K,Subsurface50cm_K,SolarFlux_Wm2,CO2Frost\n';
    this.lastResult.diurnalCurve.forEach(d => {
      csv += `${d.hour},${d.surfaceTemp},${d.subsurface10cm},${d.subsurface50cm},${d.solarFlux},${d.isCO2Frost ? 1 : 0}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `krc_thermal_lat${this.lastResult.params.lat}_Ls${this.lastResult.params.Ls}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

function createKrcIcon(display, name) {
  const Icon = L.DivIcon.extend({
    options: {
      className: 'krc-point',
      iconSize: [180, 40],
      iconAnchor: [4, 4]
    },
    createIcon() {
      const div = document.createElement('div');
      div.style.background = 'transparent';
      div.style.border = 'none';
      div.style.overflow = 'visible';
      if (this.options.display.showPoint) {
        const mark = document.createElement('div');
        mark.style.width = '8px';
        mark.style.height = '8px';
        mark.style.boxSizing = 'border-box';
        mark.style.borderRadius = '50%';
        mark.style.background = this.options.display.fill;
        mark.style.border = `1px solid ${this.options.display.outline}`;
        div.appendChild(mark);
      }
      if (this.options.display.showLabel) {
        const label = document.createElement('div');
        label.className = 'krc-point-label';
        label.textContent = this.options.spikeName;
        label.style.position = 'absolute';
        label.style.left = '6px';
        label.style.top = '8px';
        label.style.color = this.options.display.labelColor;
        label.style.fontWeight = '700';
        label.style.fontSize = `${this.options.display.labelSize}px`;
        label.style.lineHeight = '1';
        label.style.whiteSpace = 'nowrap';
        label.style.pointerEvents = 'none';
        label.style.textShadow = '0 0 2px #000';
        div.appendChild(label);
      }
      this._setIconStyles(div, 'icon');
      return div;
    }
  });
  return new Icon({ display, spikeName: name });
}
