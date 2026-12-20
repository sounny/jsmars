/**
 * @module features/groundtrack/GroundTrackPanel
 * @description UI panel for selecting and displaying spacecraft ground tracks.
 * Renders a checkbox list of available spacecraft with color-coded indicators
 * and provides Show / Clear actions. Tracks are computed from approximate
 * Keplerian orbital elements.
 */

/**
 * @class GroundTrackPanel
 * @description Provides UI controls for the spacecraft ground track layer.
 */
export class GroundTrackPanel {
  /**
   * @param {HTMLElement} container
   * @param {import('./GroundTrackLayer.js').GroundTrackLayer} groundTrackLayer
   */
  constructor(container, groundTrackLayer) {
    this.container = container;
    this.layer = groundTrackLayer;
    this._build();
  }

  _build() {
    const scList = this.layer.getSpacecraftList();

    this.container.innerHTML = `
      <div class="groundtrack-panel" style="padding:10px">
        <div style="margin-bottom:8px; font-size:12px; color:#aaa">
          Select spacecraft to display ground tracks.
          Tracks are approximate (Keplerian elements), not live ephemeris.
          The centerline runs from the start color to the end color.
        </div>
        <div class="groundtrack-sc-list">
          ${scList.map(sc => `
            <label class="groundtrack-sc-item" style="display:flex; align-items:center; gap:8px; padding:4px 0; cursor:pointer">
              <input type="checkbox" data-sc="${sc.id}" ${sc.active ? 'checked' : ''}>
              <span class="groundtrack-sc-dot" style="width:10px; height:10px; border-radius:50%; background:${sc.color}; flex-shrink:0"></span>
              <span style="font-size:13px">${sc.name}</span>
              <span style="font-size:11px; color:#888; margin-left:auto">${sc.id}</span>
            </label>
          `).join('')}
        </div>
        <div style="margin-top:10px; display:flex; gap:5px">
          <button id="groundtrack-show-btn" class="tool-btn" style="flex:1">Show Selected</button>
          <button id="groundtrack-clear-btn" class="crater-action-btn" style="background:#333; flex:0.5">Clear</button>
        </div>
      </div>
    `;

    // Show button
    this.container.querySelector('#groundtrack-show-btn').addEventListener('click', () => {
      this.layer.activate();
      this.layer.clearAll();

      this.container.querySelectorAll('input[data-sc]').forEach(cb => {
        if (cb.checked) {
          this.layer.toggleSpacecraft(cb.dataset.sc, true);
        }
      });
    });

    // Clear button
    this.container.querySelector('#groundtrack-clear-btn').addEventListener('click', () => {
      this.layer.clearAll();
    });

    const colors = document.createElement('div');
    colors.style.cssText = 'margin-top:10px; display:flex; gap:8px;';
    colors.append(
      this._colorField('groundtrack-beg', 'Start color', this.layer.begColor),
      this._colorField('groundtrack-end', 'End color', this.layer.endColor)
    );
    this.container.querySelector('.groundtrack-panel').appendChild(colors);
    colors.addEventListener('change', () => {
      const beg = colors.querySelector('#groundtrack-beg').value;
      const end = colors.querySelector('#groundtrack-end').value;
      const applied = this.layer.setColors(beg, end);
      colors.querySelector('#groundtrack-beg').value = applied.beg;
      colors.querySelector('#groundtrack-end').value = applied.end;
    });
  }

  _colorField(id, labelText, value) {
    const wrap = document.createElement('label');
    wrap.style.cssText = 'flex:1; font-size:12px;';
    wrap.htmlFor = id;
    wrap.textContent = labelText;
    const input = document.createElement('input');
    input.type = 'color';
    input.id = id;
    input.value = value;
    input.setAttribute('aria-label', labelText);
    input.style.cssText = 'display:block; width:100%; min-height:44px; padding:0;';
    wrap.appendChild(input);
    return wrap;
  }
}
