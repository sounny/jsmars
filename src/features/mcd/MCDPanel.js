import { MCDEngine } from './MCDEngine.js';
import { MCDChart } from './MCDChart.js';
import { EventBus } from '../../core/EventBus.js';
import { EVENTS } from '../../constants.js';
import {
  PROVENANCE_KIND,
  SCIENCE_ARCHIVES,
  applyProvenanceKind,
  provenanceBannerHTML
} from '../../ui/ScienceProvenance.js';
import {
  defaultMcdDisplay,
  defaultMcdPointName,
  normalizeMcdColor,
  normalizeMcdLabelSize,
  uniqueMcdName
} from './mcdDisplay.js';

/**
 * @module MCDPanel
 * @description UI for Mars Climate Database profiling: explicit 1D analytical model
 * vs live LMD MCD v6.1 GCM, with labeled offline fallback (never silent).
 */
export class MCDPanel {
  /**
   * @param {HTMLElement|string} container - DOM element or ID
   * @param {L.Map} map - Leaflet map instance
   */
  constructor(container, map) {
    this.container = typeof container === 'string' ? document.getElementById(container) : container;
    this.map = map;
    this.chart = null;
    this.isPicking = false;
    this.lastProfile = null;
    this.points = [];
    this.display = defaultMcdDisplay();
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
      <div style="padding: 10px; font-size: 12px; color: #f8fafc;">
        ${provenanceBannerHTML({
          kind: PROVENANCE_KIND.MODEL,
          titleId: 'mcd-provenance-title',
          title: 'Mars Climate Database profiler',
          bodyId: 'mcd-disclaimer',
          body: 'Choose a 1D analytical physics model (offline) or live LMD MCD v6.1 GCM. Live fetch is a climate model, not a single spacecraft profile. Failures fall back to the analytical model and are labeled Offline Fallback.',
          sourceId: 'mcd-mode-source',
          source: 'Selected source: 1D analytical physics model',
          links: [SCIENCE_ARCHIVES.LMD_MCD]
        })}

        <div style="margin: 8px 0;">
          <label style="font-size: 11px; color: #cbd5e1; font-weight: 500; display: block; margin-bottom: 3px;" for="mcd-input-source">Model engine & data source</label>
          <select id="mcd-input-source" class="tool-select" style="width: 100%; box-sizing: border-box; font-size: 11px; background: #1e293b; color: #f8fafc; border: 1px solid #475569;">
            <option value="analytical" selected>1D Analytical Physics Model (instant / offline)</option>
            <option value="lmd_live">LMD MCD v6.1 Live GCM (remote climate model)</option>
          </select>
        </div>

        <div style="margin-bottom: 8px;">
          <label style="font-size: 11px; color: #cbd5e1; font-weight: 500; display: block; margin-bottom: 3px;">Climatology Scenario</label>
          <select id="mcd-input-scenario" class="tool-select" style="width: 100%; box-sizing: border-box; font-size: 11px; background: #1e293b; color: #f8fafc; border: 1px solid #475569;">
            <option value="1" selected>Climatology (Average Solar / TES Climatology)</option>
            <option value="2">Cold Scenario (Min Solar / Low Dust)</option>
            <option value="3">Warm Scenario (Max Solar / High Dust)</option>
            <option value="4">Global Dust Storm Scenario</option>
          </select>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px;">
          <div>
            <label style="font-size: 11px; color: #cbd5e1; font-weight: 500; display: block; margin-bottom: 3px;">Latitude (°)</label>
            <input type="number" id="mcd-input-lat" class="tool-select" style="width: 100%; box-sizing: border-box; background: #1e293b; color: #f8fafc; border: 1px solid #475569;" value="0" min="-90" max="90" step="1">
          </div>
          <div>
            <label style="font-size: 11px; color: #cbd5e1; font-weight: 500; display: block; margin-bottom: 3px;">Longitude (°E)</label>
            <input type="number" id="mcd-input-lon" class="tool-select" style="width: 100%; box-sizing: border-box; background: #1e293b; color: #f8fafc; border: 1px solid #475569;" value="0" min="0" max="360" step="5">
          </div>
          <div>
            <label style="font-size: 11px; color: #cbd5e1; font-weight: 500; display: block; margin-bottom: 3px;">Solar Longitude L<sub>s</sub> (°)</label>
            <input type="number" id="mcd-input-ls" class="tool-select" style="width: 100%; box-sizing: border-box; background: #1e293b; color: #f8fafc; border: 1px solid #475569;" value="0" min="0" max="360" step="5">
          </div>
          <div>
            <label style="font-size: 11px; color: #cbd5e1; font-weight: 500; display: block; margin-bottom: 3px;">Local Hour (0-24h)</label>
            <input type="number" id="mcd-input-hour" class="tool-select" style="width: 100%; box-sizing: border-box; background: #1e293b; color: #f8fafc; border: 1px solid #475569;" value="12" min="0" max="24" step="1">
          </div>
          <div>
            <label style="font-size: 11px; color: #cbd5e1; font-weight: 500; display: block; margin-bottom: 3px;">Elevation (m)</label>
            <input type="number" id="mcd-input-elev" class="tool-select" style="width: 100%; box-sizing: border-box; background: #1e293b; color: #f8fafc; border: 1px solid #475569;" value="0" min="-8000" max="22000" step="500">
          </div>
          <div>
            <label style="font-size: 11px; color: #cbd5e1; font-weight: 500; display: block; margin-bottom: 3px;">Max Altitude (km)</label>
            <input type="number" id="mcd-input-maxalt" class="tool-select" style="width: 100%; box-sizing: border-box; background: #1e293b; color: #f8fafc; border: 1px solid #475569;" value="50" min="20" max="80" step="10">
          </div>
        </div>

        <div style="display: flex; gap: 6px; margin-bottom: 10px;">
          <button id="mcd-pick-btn" class="tool-btn" style="flex: 1; font-size: 11px; background: #334155;">📍 Pick Location</button>
          <button id="mcd-run-btn" class="tool-btn" style="flex: 1; font-size: 11px; background: #0284c7; font-weight: 600;">Calculate Profile</button>
        </div>

        <div id="mcd-summary-card" style="display: none; background: #0f172a; border: 1px solid #1e293b; border-radius: 4px; padding: 6px 8px; margin-bottom: 10px; font-size: 10px;">
          <div id="mcd-source-badge" style="font-size: 9px; color: #38bdf8; margin-bottom: 4px; font-weight: 600;">--</div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px;">
            <div>Surface P: <b id="mcd-res-p" style="color: #38bdf8;">--</b></div>
            <div>Surface T: <b id="mcd-res-t" style="color: #f97316;">--</b></div>
            <div>Scale Height H: <b id="mcd-res-h" style="color: #a855f7;">--</b></div>
            <div>Surface ρ: <b id="mcd-res-rho" style="color: #34d399;">--</b></div>
          </div>
        </div>

        <div id="mcd-chart-container" style="margin-bottom: 8px;"></div>

        <div style="display: flex; gap: 6px;">
          <button id="mcd-export-csv-btn" class="tool-btn" style="flex: 1; font-size: 11px;">Export CSV</button>
          <a id="mcd-portal-link" href="https://www-mars.lmd.jussieu.fr/mcd_python/" target="_blank" rel="noopener" class="tool-btn" style="flex: 1; font-size: 11px; text-align: center; text-decoration: none; display: flex; align-items: center; justify-content: center; background: #334155;">🔗 LMD Portal</a>
        </div>
      </div>
    `;

    this.sourceInput = this.container.querySelector('#mcd-input-source');
    this.scenarioInput = this.container.querySelector('#mcd-input-scenario');
    this.latInput = this.container.querySelector('#mcd-input-lat');
    this.lonInput = this.container.querySelector('#mcd-input-lon');
    this.lsInput = this.container.querySelector('#mcd-input-ls');
    this.hourInput = this.container.querySelector('#mcd-input-hour');
    this.elevInput = this.container.querySelector('#mcd-input-elev');
    this.maxAltInput = this.container.querySelector('#mcd-input-maxalt');
    this.pickBtn = this.container.querySelector('#mcd-pick-btn');
    this.runBtn = this.container.querySelector('#mcd-run-btn');
    this.exportCsvBtn = this.container.querySelector('#mcd-export-csv-btn');
    this.portalLink = this.container.querySelector('#mcd-portal-link');
    this.summaryCard = this.container.querySelector('#mcd-summary-card');
    this.sourceBadge = this.container.querySelector('#mcd-source-badge');
    this.modeSourceEl = this.container.querySelector('#mcd-mode-source');
    this.provenanceRoot = this.container.querySelector('.science-provenance');

    this.chart = new MCDChart(this.container.querySelector('#mcd-chart-container'));
    this.mountPointControls();

    this.bindEvents();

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
    this.runBtn.addEventListener('click', () => this.runProfile());

    this.sourceInput.addEventListener('change', () => {
      this.syncSelectedSourceLabel();
    });

    this.pickBtn.addEventListener('click', () => {
      this.isPicking = !this.isPicking;
      this.pickBtn.style.background = this.isPicking ? '#0284c7' : '#334155';
      this.pickBtn.innerText = this.isPicking ? 'Click map...' : '📍 Pick Location';
      this.map.getContainer().style.cursor = this.isPicking ? 'crosshair' : '';
    });

    this.map.on('click', (e) => {
      if (!this.isPicking) return;
      this.latInput.value = e.latlng.lat.toFixed(2);
      this.lonInput.value = (((e.latlng.lng % 360) + 360) % 360).toFixed(2);
      this.isPicking = false;
      this.pickBtn.style.background = '#334155';
      this.pickBtn.innerText = '📍 Pick Location';
      this.map.getContainer().style.cursor = '';
      this.runProfile();
    });

    this.exportCsvBtn.addEventListener('click', () => this.exportCSV());
  }

  async runProfile() {
    const lat = parseFloat(this.latInput.value) || 0;
    const lon = parseFloat(this.lonInput.value) || 0;
    const Ls = parseFloat(this.lsInput.value) || 0;
    const localHour = parseFloat(this.hourInput.value) || 12;
    const elevation = parseFloat(this.elevInput.value) || 0;
    const maxAltitudeKm = parseFloat(this.maxAltInput.value) || 50;
    const source = this.sourceInput?.value || 'lmd_live';
    const dust = parseInt(this.scenarioInput?.value || '1', 10);

    const prevBtnText = this.runBtn.innerText;
    this.runBtn.disabled = true;
    this.runBtn.innerText = source === 'lmd_live' ? 'Fetching LMD GCM...' : 'Calculating...';

    let profile;
    if (source === 'lmd_live') {
      try {
        profile = await MCDEngine.fetchLMDProfile({
          lat,
          lon,
          Ls,
          localHour,
          dust,
          maxAltitudeKm
        });
      } catch (err) {
        console.warn('LMD MCD Live API fetch failed, falling back to analytical model:', err);
        profile = MCDEngine.computeProfile({
          lat,
          lon,
          Ls,
          localHour,
          elevation,
          maxAltitudeKm
        });
        profile.source = '1D Analytical Physics Model (Offline Fallback)';
      }
    } else {
      profile = MCDEngine.computeProfile({
        lat,
        lon,
        Ls,
        localHour,
        elevation,
        maxAltitudeKm
      });
      profile.source = '1D Analytical Physics Model';
    }

    this.runBtn.disabled = false;
    this.runBtn.innerText = prevBtnText;

    this.lastProfile = profile;

    this.summaryCard.style.display = 'block';
    this.applyResultProvenance(profile.source || 'LMD MCD v6.1 (CNRS/ESA)');
    this.container.querySelector('#mcd-res-p').innerText = `${profile.surface.pressurePa} Pa`;
    this.container.querySelector('#mcd-res-t').innerText = `${profile.surface.temperatureK} K`;
    this.container.querySelector('#mcd-res-h').innerText = `${profile.surface.scaleHeightKm} km`;
    this.container.querySelector('#mcd-res-rho').innerText = `${profile.surface.surfaceDensity} kg/m³`;

    if (profile.lmdWebUrl && this.portalLink) {
      this.portalLink.href = profile.lmdWebUrl;
    }

    this.chart.setProfile(profile);
    this.addPoint(lat, lon, this._nameValue());

    EventBus.emit(EVENTS.MCD_RESULT, profile);
  }

  _nameValue() {
    const input = this.container.querySelector('#mcd-point-name');
    return input ? input.value : defaultMcdPointName(this.points.length);
  }

  _setStatus(message) {
    const status = this.container.querySelector('#mcd-point-status');
    if (status) status.textContent = message;
  }

  addPoint(lat, lng, name) {
    const check = uniqueMcdName(name, this.points.map((point) => point.name));
    if (!check.ok) {
      this._setStatus('Name must be unique.');
      return null;
    }
    const point = { name: check.name, lat, lng };
    this.points.push(point);
    this._drawPoint(point);
    this._syncGroup();
    const input = this.container.querySelector('#mcd-point-name');
    if (input) input.value = defaultMcdPointName(this.points.length);
    this._setStatus('');
    return point;
  }

  setDisplay(partial = {}) {
    const next = { ...this.display };
    if (partial.showPoint != null) next.showPoint = !!partial.showPoint;
    if (partial.showLabel != null) next.showLabel = !!partial.showLabel;
    if (partial.fill != null) next.fill = normalizeMcdColor(partial.fill, this.display.fill);
    if (partial.outline != null) next.outline = normalizeMcdColor(partial.outline, this.display.outline);
    if (partial.labelColor != null) next.labelColor = normalizeMcdColor(partial.labelColor, this.display.labelColor);
    if (partial.labelSize != null) next.labelSize = normalizeMcdLabelSize(partial.labelSize, this.display.labelSize);
    this.display = next;
    this._redrawPoints();
    this._syncGroup();
  }

  clearPoints() {
    this.points = [];
    if (this.layerGroup) this.layerGroup.clearLayers();
    const input = this.container.querySelector('#mcd-point-name');
    if (input) input.value = defaultMcdPointName(0);
    this._setStatus('');
    this._syncGroup();
  }

  mountPointControls() {
    if (this.container.querySelector('#mcd-point-display')) return;
    const root = document.createElement('div');
    root.id = 'mcd-point-display';
    root.style.margin = '8px 0';

    const nameLabel = document.createElement('label');
    nameLabel.htmlFor = 'mcd-point-name';
    nameLabel.textContent = 'Point name';
    const nameInput = document.createElement('input');
    nameInput.id = 'mcd-point-name';
    nameInput.type = 'text';
    nameInput.value = defaultMcdPointName(0);
    nameInput.setAttribute('aria-label', 'Point name');
    nameInput.style.cssText = 'width:100%; min-height:44px; box-sizing:border-box;';

    const status = document.createElement('p');
    status.id = 'mcd-point-status';
    status.setAttribute('role', 'status');
    status.style.cssText = 'min-height:1.2em; margin:4px 0; font-size:12px;';

    const showPoint = this._checkbox('mcd-show-point', 'Show point', this.display.showPoint);
    const fill = this._color('mcd-fill', 'Fill', this.display.fill);
    const outline = this._color('mcd-outline', 'Outline', this.display.outline);
    const showLabel = this._checkbox('mcd-show-label', 'Show label', this.display.showLabel);
    const size = this._select(
      'mcd-label-size',
      'Label size',
      [10, 11, 12, 13, 14, 15, 16, 17, 18].map((n) => [String(n), String(n)]),
      String(this.display.labelSize)
    );
    const labelColor = this._color('mcd-label-color', 'Label color', this.display.labelColor);

    root.append(nameLabel, nameInput, status, showPoint, fill, outline, showLabel, size, labelColor);
    const anchor = this.container.querySelector('#mcd-run-btn');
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
    this.layerGroup.options.mcdDisplay = { ...this.display };
    this.layerGroup.options.mcdPointCount = this.points.length;
  }

  _redrawPoints() {
    if (!this.layerGroup) return;
    this.layerGroup.clearLayers();
    for (const point of this.points) this._drawPoint(point);
  }

  _drawPoint(point) {
    if (!this.layerGroup || typeof L === 'undefined') return;
    const marker = L.marker([point.lat, point.lng], {
      icon: createMcdIcon(this.display, point.name),
      keyboard: false,
      interactive: false,
      mcdName: point.name,
      mcdFill: this.display.fill,
      mcdOutline: this.display.outline,
      mcdLabelColor: this.display.labelColor,
      mcdLabelSize: this.display.labelSize,
      mcdShowPoint: this.display.showPoint,
      mcdShowLabel: this.display.showLabel
    });
    point.marker = marker;
    marker.addTo(this.layerGroup);
  }

  /**
   * Keep the banner badge/source string aligned with the selected or returned engine.
   * @param {string} [profileSource]
   */
  applyResultProvenance(profileSource) {
    const sourceText = profileSource || '';
    const isFallback = /fallback/i.test(sourceText);
    const isLive = /lmd|live gcm/i.test(sourceText);
    let kind = PROVENANCE_KIND.MODEL;
    let badgeLabel = 'Model';
    if (isFallback) {
      kind = PROVENANCE_KIND.FALLBACK;
      badgeLabel = 'Offline Fallback';
    } else if (isLive) {
      kind = PROVENANCE_KIND.LIVE;
      badgeLabel = 'Live GCM';
    }
    applyProvenanceKind(this.provenanceRoot, kind, badgeLabel);
    if (this.modeSourceEl && sourceText) {
      this.modeSourceEl.textContent = `Source: ${sourceText}`;
    }
    if (this.sourceBadge && sourceText) {
      this.sourceBadge.textContent = sourceText;
    }
  }

  syncSelectedSourceLabel() {
    const selected = this.sourceInput?.value || 'analytical';
    if (selected === 'lmd_live') {
      applyProvenanceKind(this.provenanceRoot, PROVENANCE_KIND.LIVE, 'Live GCM');
      if (this.modeSourceEl) {
        this.modeSourceEl.textContent = 'Selected source: LMD MCD v6.1 live GCM (climate model, not a spacecraft profile)';
      }
    } else {
      applyProvenanceKind(this.provenanceRoot, PROVENANCE_KIND.MODEL, 'Model');
      if (this.modeSourceEl) {
        this.modeSourceEl.textContent = 'Selected source: 1D analytical physics model';
      }
    }
  }

  exportCSV() {
    if (!this.lastProfile || !this.lastProfile.layers) {
      alert('Please calculate an atmospheric profile first.');
      return;
    }

    let csv = `Altitude_km,Temperature_K,Pressure_Pa,Density_kg_m3,WindSpeed_m_s,DustDensity\n`;
    this.lastProfile.layers.forEach(l => {
      csv += `${l.altitudeKm},${l.temperatureK},${l.pressurePa},${l.densityKgM3},${l.windSpeedMs},${l.dustDensity}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mcd_profile_lat${this.lastProfile.location.lat}_lon${this.lastProfile.location.lon}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

function createMcdIcon(display, name) {
  const Icon = L.DivIcon.extend({
    options: {
      className: 'mcd-point',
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
        label.className = 'mcd-point-label';
        label.textContent = this.options.pointName;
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
  return new Icon({ display, pointName: name });
}
