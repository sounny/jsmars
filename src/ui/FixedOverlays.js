import { GraticuleLayer } from '../layers/GraticuleLayer.js';
import { Panner } from './Panner.js';
import { ResetViewControl } from './ResetViewControl.js';
import { NomenclatureLayer } from '../features/nomenclature/NomenclatureLayer.js';
import { jmarsState } from '../jmars-state.js';
import { EVENTS } from '../constants.js';

export class FixedOverlays {
  constructor(jmarsMap, containerId) {
    this.jmarsMap = jmarsMap;
    this.container = document.getElementById(containerId);

    if (!this.container) {
      console.error(`FixedOverlays container '${containerId}' not found.`);
      return;
    }

    // Instantiate features
    this.graticule = new GraticuleLayer();
    this.panner = new Panner(jmarsMap);
    this.nomenclatureLayer = new NomenclatureLayer(jmarsMap.map);
    this.resetView = new ResetViewControl(jmarsMap.map);

    this.init();
  }

  init() {
    this.resetView.add();
    this.render();

    const handleOverlays = (overlays) => {
      if (!overlays) return;
      this.applyState(overlays);
      this.updateUI(overlays);
    };

    // Listen to state both internally and via DOM event
    jmarsState.on(EVENTS.OVERLAYS_CHANGED, handleOverlays);
    jmarsState.on('overlays-changed', handleOverlays);
    document.addEventListener(EVENTS.OVERLAYS_CHANGED, (e) => handleOverlays(e.detail));

    // Initial Apply
    this.applyState(jmarsState.get('overlays'));
    this.updateUI(jmarsState.get('overlays'));
  }

  render() {
    this.container.innerHTML = '';

    const card = document.createElement('div');
    card.className = 'titanium-card';

    const header = document.createElement('div');
    header.className = 'titanium-card-header';
    header.innerHTML = `
      <span class="titanium-card-title">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
          <polyline points="2 17 12 22 22 17"></polyline>
          <polyline points="2 12 12 17 22 12"></polyline>
        </svg>
        Display Overlays
      </span>
    `;

    card.appendChild(header);

    // Graticule
    this.checkGraticule = this.createToggle('Lat/Lon Grid', 'Coordinate graticule overlay', 'graticule');
    card.appendChild(this.checkGraticule.container);

    // Feature Labels
    this.checkLabels = this.createToggle('Feature Labels', 'IAU nomenclature landmarks', 'labels');
    card.appendChild(this.checkLabels.container);

    // Panner
    this.checkPanner = this.createToggle('Panner View', 'Minimap locator overview', 'panner');
    card.appendChild(this.checkPanner.container);

    card.appendChild(this.createScaleUnits());

    this.container.appendChild(card);
  }

  createToggle(label, subLabel, id) {
    const row = document.createElement('div');
    row.className = 'switch-toggle-row';

    const labelGroup = document.createElement('div');
    labelGroup.className = 'switch-label-group';

    const mainLbl = document.createElement('label');
    mainLbl.className = 'switch-main-label';
    mainLbl.htmlFor = `toggle-${id}`;
    mainLbl.textContent = label;
    mainLbl.style.cursor = 'pointer';

    const subLbl = document.createElement('span');
    subLbl.className = 'switch-sub-label';
    subLbl.textContent = subLabel || '';

    labelGroup.appendChild(mainLbl);
    if (subLabel) labelGroup.appendChild(subLbl);

    const switchLabel = document.createElement('label');
    switchLabel.className = 'toggle-switch';

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = `toggle-${id}`;
    input.onchange = (e) => {
      jmarsState.toggleOverlay(id, e.target.checked);
    };

    const slider = document.createElement('span');
    slider.className = 'toggle-slider';

    switchLabel.appendChild(input);
    switchLabel.appendChild(slider);

    row.appendChild(labelGroup);
    row.appendChild(switchLabel);

    return { container: row, input };
  }

  /**
   * SI or Imperial scale, matching the desktop scale-bar focus panel.
   * @returns {HTMLElement}
   */
  createScaleUnits() {
    const row = document.createElement('div');
    row.className = 'switch-toggle-row';

    const labelGroup = document.createElement('div');
    labelGroup.className = 'switch-label-group';

    const mainLbl = document.createElement('label');
    mainLbl.className = 'switch-main-label';
    mainLbl.htmlFor = 'scale-units';
    mainLbl.textContent = 'Scale units';

    const subLbl = document.createElement('span');
    subLbl.className = 'switch-sub-label';
    subLbl.textContent = 'SI (km/m) or Imperial (mi/ft)';

    labelGroup.appendChild(mainLbl);
    labelGroup.appendChild(subLbl);

    const select = document.createElement('select');
    select.id = 'scale-units';
    select.className = 'stamp-select';
    select.setAttribute('aria-label', 'Scale bar units');
    select.style.minHeight = '32px';
    select.style.width = 'auto';
    select.style.maxWidth = '11rem';
    select.style.flex = '0 0 auto';
    [
      ['metric', 'SI (km/m)'],
      ['imperial', 'Imperial (mi/ft)']
    ].forEach(([value, label]) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      select.appendChild(option);
    });
    select.addEventListener('change', () => {
      jmarsState.setScaleUnits(select.value);
    });
    this.scaleUnitsSelect = select;

    row.appendChild(labelGroup);
    row.appendChild(select);
    return row;
  }

  updateUI(overlays) {
    if (this.checkGraticule) this.checkGraticule.input.checked = !!overlays.graticule;
    if (this.checkLabels) this.checkLabels.input.checked = !!overlays.labels;
    if (this.checkPanner) this.checkPanner.input.checked = !!overlays.panner;
    if (this.scaleUnitsSelect) {
      this.scaleUnitsSelect.value = overlays.scaleUnits === 'imperial' ? 'imperial' : 'metric';
    }
  }

  applyState(overlays) {
    // Graticule
    if (overlays.graticule) {
      if (!this.jmarsMap.map.hasLayer(this.graticule)) {
        this.graticule.addTo(this.jmarsMap.map);
      }
    } else {
      if (this.jmarsMap.map.hasLayer(this.graticule)) {
        this.jmarsMap.map.removeLayer(this.graticule);
      }
    }

    // Feature Labels
    if (this.nomenclatureLayer) {
      this.nomenclatureLayer.toggle(!!overlays?.labels);
    }

    // Panner
    this.panner.toggle(!!overlays?.panner);
  }
}
