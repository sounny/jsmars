/**
 * @module features/stamp/StampQueryPanel
 * @description UI panel for querying planetary image stamp footprints. Lets the
 * user choose an instrument, set a result limit, and search the current map
 * view. Displays results in a scrollable table with click-to-zoom selection
 * and CSV export support.
 */
import { EVENTS } from '../../constants.js';

/**
 * @class StampQueryPanel
 * @description Provides a UI for querying the stamp layer.
 * Shows instrument selector, filter controls, and search actions.
 */
export class StampQueryPanel {
  /**
   * @param {HTMLElement} container - Parent container element
   * @param {import('./StampLayer.js').StampLayer} stampLayer - Stamp layer instance
   */
  constructor(container, stampLayer) {
    this.container = container;
    this.stampLayer = stampLayer;
    this.isLoading = false;
    this._build();
    this._bindEvents();
  }

  _build() {
    this.container.innerHTML = `
      <div class="stamp-panel">
        <div class="stamp-controls">
          <label class="stamp-label">Instrument</label>
          <select id="stamp-instrument-select" class="stamp-select"></select>

          <label class="stamp-label">Max Results</label>
          <select id="stamp-limit-select" class="stamp-select">
            <option value="100">100</option>
            <option value="250">250</option>
            <option value="500" selected>500</option>
            <option value="1000">1000</option>
          </select>

          <div class="stamp-btn-row">
            <button id="stamp-search-btn" class="tool-btn stamp-search-btn">
              Search Current View
            </button>
          </div>

          <div id="stamp-status" class="stamp-status"></div>

          <div class="stamp-btn-row">
            <button id="stamp-clear-btn" class="crater-action-btn" style="background:#333">Clear</button>
            <button id="stamp-export-btn" class="crater-action-btn" style="background:#333">Export CSV</button>
          </div>
        </div>

        <div id="stamp-results-container" class="stamp-results-container"></div>
      </div>
    `;

    this.searchBtn = this.container.querySelector('#stamp-search-btn');
    this.clearBtn = this.container.querySelector('#stamp-clear-btn');
    this.exportBtn = this.container.querySelector('#stamp-export-btn');
    this.statusEl = this.container.querySelector('#stamp-status');
    this.instrumentSelect = this.container.querySelector('#stamp-instrument-select');
    this.limitSelect = this.container.querySelector('#stamp-limit-select');
    this.resultsContainer = this.container.querySelector('#stamp-results-container');

    this._buildDisplayControls();

    this.stampLayer.getInstruments().forEach((instrument) => {
      const option = document.createElement('option');
      option.value = instrument.id;
      option.textContent = instrument.name;
      option.selected = instrument.id === 'THEMIS';
      this.instrumentSelect.appendChild(option);
    });
  }

  /**
   * Desktop outline color, fill color, fill alpha, and hide-outlines.
   */
  _buildDisplayControls() {
    const controls = this.container.querySelector('.stamp-controls');
    if (!controls || controls.querySelector('#stamp-hide-outlines')) return;
    const panel = document.createElement('div');
    panel.className = 'stamp-display-settings';
    panel.style.cssText = 'display:flex; flex-direction:column; gap:6px; margin-top:8px; font-size:12px; color:#cbd5e1;';

    const hide = document.createElement('label');
    hide.style.cssText = 'display:flex; align-items:center; gap:8px; min-height:44px;';
    const hideBox = document.createElement('input');
    hideBox.type = 'checkbox';
    hideBox.id = 'stamp-hide-outlines';
    hideBox.checked = !!this.stampLayer.hideOutlines;
    hideBox.setAttribute('aria-label', 'Hide stamp outlines');
    hideBox.addEventListener('change', () => {
      this.stampLayer.setDisplay?.({ hideOutlines: hideBox.checked });
    });
    hide.append(hideBox, document.createTextNode('Hide stamp outlines'));

    panel.append(
      hide,
      this._colorRow('stamp-outline-color', 'Outline color', this.stampLayer.outlineColor || '#0000b2', (value) => {
        this.stampLayer.setDisplay?.({ outlineColor: value });
      }),
      this._colorRow('stamp-fill-color', 'Fill color', this.stampLayer.fillColor || '#0000b2', (value) => {
        this.stampLayer.setDisplay?.({ fillColor: value });
      }),
      this._alphaRow()
    );
    controls.appendChild(panel);
  }

  /**
   * @param {string} id
   * @param {string} text
   * @param {string} value
   * @param {(value: string) => void} onChange
   * @returns {HTMLLabelElement}
   */
  _colorRow(id, text, value, onChange) {
    const label = document.createElement('label');
    label.style.cssText = 'display:flex; align-items:center; gap:8px; min-height:44px;';
    label.htmlFor = id;
    const caption = document.createElement('span');
    caption.textContent = text;
    caption.style.flex = '1';
    const input = document.createElement('input');
    input.type = 'color';
    input.id = id;
    input.value = value;
    input.setAttribute('aria-label', text);
    input.addEventListener('input', () => onChange(input.value));
    label.append(caption, input);
    return label;
  }

  _alphaRow() {
    const label = document.createElement('label');
    label.style.cssText = 'display:flex; align-items:center; gap:8px; min-height:44px;';
    label.htmlFor = 'stamp-fill-alpha';
    const caption = document.createElement('span');
    caption.textContent = 'Fill alpha';
    caption.style.flex = '1';
    const value = document.createElement('span');
    value.id = 'stamp-fill-alpha-val';
    value.textContent = String(this.stampLayer.fillAlpha ?? 0);
    const input = document.createElement('input');
    input.type = 'range';
    input.id = 'stamp-fill-alpha';
    input.min = '0';
    input.max = '255';
    input.step = '1';
    input.value = String(this.stampLayer.fillAlpha ?? 0);
    input.setAttribute('aria-label', 'Fill alpha');
    input.addEventListener('input', () => {
      value.textContent = input.value;
      this.stampLayer.setDisplay?.({ fillAlpha: Number(input.value) });
    });
    label.append(caption, value, input);
    return label;
  }

  _bindEvents() {
    this.searchBtn.addEventListener('click', () => this._doSearch());
    this.clearBtn.addEventListener('click', () => this._doClear());
    this.exportBtn.addEventListener('click', () => this.stampLayer.exportCSV());

    this.instrumentSelect.addEventListener('change', (e) => {
      this.stampLayer.setInstrument(e.target.value);
    });

    // Listen for stamp events
    document.addEventListener(EVENTS.STAMP_QUERY_START, () => {
      this.isLoading = true;
      this.searchBtn.textContent = 'Searching...';
      this.searchBtn.disabled = true;
      this.statusEl.textContent = '';
    });

    document.addEventListener(EVENTS.STAMP_QUERY_COMPLETE, (e) => {
      this.isLoading = false;
      this.searchBtn.textContent = 'Search Current View';
      this.searchBtn.disabled = false;

      const detail = e.detail;
      if (detail.error) {
        this.statusEl.textContent = `Error: ${detail.error}`;
        this.statusEl.style.color = '#ff6b6b';
      } else {
        this.statusEl.textContent = `Found ${detail.count} products`;
        this.statusEl.style.color = '#51cf66';
        this._renderResultsTable(detail.results || []);
      }
    });

    document.addEventListener(EVENTS.STAMP_SELECTED, (e) => {
      this._highlightRow(e.detail);
    });

    document.addEventListener(EVENTS.BODY_CHANGED, () => {
      this._doClear();
    });
  }

  async _doSearch() {
    if (this.isLoading) return;
    const limit = parseInt(this.limitSelect.value, 10);
    this.stampLayer.activate();
    await this.stampLayer.query({ limit });
  }

  _doClear() {
    this.stampLayer.clear();
    this.resultsContainer.innerHTML = '';
    this.statusEl.textContent = '';
  }

  /**
   * Render a scrollable results table safely using DOM APIs.
   * @param {Array} results
   */
  _renderResultsTable(results) {
    this.resultsContainer.innerHTML = '';
    if (results.length === 0) {
      const emptyDiv = document.createElement('div');
      emptyDiv.style.padding = '8px';
      emptyDiv.style.color = '#888';
      emptyDiv.textContent = 'No results found.';
      this.resultsContainer.appendChild(emptyDiv);
      return;
    }

    const table = document.createElement('table');
    table.className = 'stamp-table';

    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');
    ['Product ID', 'Lat', 'Lon', 'Ls'].forEach(colName => {
      const th = document.createElement('th');
      th.textContent = colName;
      headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    results.forEach((p, idx) => {
      const tr = document.createElement('tr');
      tr.className = 'stamp-row';
      tr.dataset.idx = String(idx);

      const tdId = document.createElement('td');
      tdId.setAttribute('title', p.pdsId || '');
      tdId.textContent = this._truncate(p.pdsId || '', 24);
      tr.appendChild(tdId);

      const tdLat = document.createElement('td');
      tdLat.textContent = typeof p.centerLat === 'number' ? p.centerLat.toFixed(2) : '-';
      tr.appendChild(tdLat);

      const tdLon = document.createElement('td');
      tdLon.textContent = typeof p.centerLon === 'number' ? p.centerLon.toFixed(2) : '-';
      tr.appendChild(tdLon);

      const tdLs = document.createElement('td');
      tdLs.textContent = p.solarLon != null ? Number(p.solarLon).toFixed(1) : '-';
      tr.appendChild(tdLs);

      tr.addEventListener('click', () => {
        const rowIdx = parseInt(tr.dataset.idx, 10);
        this.stampLayer.selectStamp(rowIdx);
        const product = this.stampLayer.results[rowIdx];
        if (product) {
          this.stampLayer.map?.flyTo([product.centerLat, product.centerLon], 8);
        }
      });

      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    this.resultsContainer.appendChild(table);
  }

  /**
   * Highlight a row matching the selected product.
   * @param {object} product
   */
  _highlightRow(product) {
    this.resultsContainer.querySelectorAll('.stamp-row').forEach(row => {
      row.classList.remove('stamp-row-selected');
    });
    const idx = this.stampLayer.results.indexOf(product);
    if (idx >= 0) {
      const row = this.resultsContainer.querySelector(`[data-idx="${idx}"]`);
      if (row) {
        row.classList.add('stamp-row-selected');
        row.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  _truncate(str, len) {
    if (!str) return '';
    return str.length > len ? str.substring(0, len) + '...' : str;
  }
}

// Loaded with the map app. The dynamic import keeps this append clear of
// the other open edits earlier in this file.
if (typeof document !== 'undefined' && document.getElementById('map')) {
  import('../../ui/scaleLabelAlign.js').then((mod) => mod.scheduleScaleLabelAlign());
}
