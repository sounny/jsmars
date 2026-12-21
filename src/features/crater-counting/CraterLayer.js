import { EVENTS } from '../../constants.js';
import { getPlanetaryRadius, haversineDistance } from '../../util/geo.js';
import { jmarsState } from '../../jmars-state.js';
import {
  CRATER_LINE_WEIGHTS,
  craterCircleStyle,
  formatCraterDiameter
} from './craterDisplay.js';
import {
  CRATER_INCREMENT_PRESETS,
  craterIncrementSteps,
  defaultCraterIncrementMeters,
  formatIncrementDiameter,
  nextCraterDiameter,
  normalizeCraterIncrement
} from './craterIncrement.js';

const EARTH_RADIUS_METERS = 6371000;

/**
 * @module CraterLayer
 * @description Interactive crater counting overlay for the Leaflet map.
 *
 * When active, the user moves a "ghost circle" cursor and clicks to
 * stamp craters. The scroll wheel changes the diameter by the desktop step size.
 * The layer group is only added to the map while the tool is active
 * and removed on deactivation to avoid stale overlays.
 */
export class CraterLayer {
    /**
     * Create a CraterLayer.
     * @param {L.Map} map - The Leaflet map instance.
     */
    constructor(map) {
        this.map = map;
        this.craters = []; // Array of { id, lat, lng, diameter, layer }
        this.isActive = false;
        this.ghostCircle = null;
        this.currentRadius = 50000; // True physical radius in meters
        this.lineWeight = 2;
        this.fillCraters = true;
        this.showDiameter = true;
        this._diameterEl = null;
        this.currentBody = (jmarsState?.get?.('body') || 'mars').toLowerCase();
        this.meterIncrement = defaultCraterIncrementMeters(getPlanetaryRadius(this.currentBody));
        this._hasCustomIncrement = false;
        this._hasCustomRadius = false;
        this.layerGroup = L.layerGroup(); // Added lazily & kept visible across tool switches

        // Bind methods
        this.onMouseMove = this.onMouseMove.bind(this);
        this.onWheel = this.onWheel.bind(this);
        this.onClick = this.onClick.bind(this);
        this.onKeyDown = this.onKeyDown.bind(this);

        document.addEventListener(EVENTS.BODY_CHANGED, (e) => {
            const nextBody = (e?.detail?.body || jmarsState?.get?.('body') || 'mars').toLowerCase();
            if (nextBody !== this.currentBody) {
                this.currentBody = nextBody;
                this._hasCustomRadius = false;
                if (!this._hasCustomIncrement) {
                    this.meterIncrement = defaultCraterIncrementMeters(getPlanetaryRadius(nextBody));
                    this.syncIncrementControls();
                }
                if (this.ghostCircle) {
                    this.ghostCircle.setRadius(this.physicalToLeafletRadius(this.currentRadius));
                }
            }
        });
        this.handleRemoveRequest = this.handleRemoveRequest.bind(this);
        this.handleClearRequest = this.handleClearRequest.bind(this);

        // Listen for external requests
        document.addEventListener(EVENTS.CRATER_REMOVE, this.handleRemoveRequest);
        document.addEventListener(EVENTS.CRATER_CLEAR, this.handleClearRequest);

        // Body change listener
        document.addEventListener(EVENTS.BODY_CHANGED, () => {
            this.handleClearRequest();
            document.dispatchEvent(new CustomEvent(EVENTS.CRATER_CLEAR));
            if (this.isActive) this.deactivate();
            document.dispatchEvent(new CustomEvent(EVENTS.TOOL_DEACTIVATED, { detail: { tool: 'crater' } }));
        });
    }

    /**
     * Activate crater counting mode.
     * Adds the layer group to the map and registers interaction listeners.
     */
    /**
     * Convert true physical planetary radius in meters to Leaflet L.circle Earth-equivalent meters.
     * @param {number} physicalMeters
     * @returns {number}
     */
    physicalToLeafletRadius(physicalMeters) {
        const bodyMeters = getPlanetaryRadius(this.currentBody, 'meters') || EARTH_RADIUS_METERS;
        return physicalMeters * (EARTH_RADIUS_METERS / bodyMeters);
    }

    /**
     * Clamp and update the active crater stamping radius in true planetary meters.
     * @param {number} nextRadiusMeters
     * @param {{custom?: boolean}} [options]
     */
    setRadius(nextRadiusMeters, { custom = true, allowZero = false } = {}) {
        const numeric = Number(nextRadiusMeters);
        const value = Number.isFinite(numeric) ? numeric : 50000;
        const minimum = allowZero ? 0 : 25;
        const clamped = Math.max(minimum, Math.min(1000000, value));
        this.currentRadius = clamped;
        if (custom) {
            this._hasCustomRadius = true;
        }
        if (this.ghostCircle) {
            this.ghostCircle.setRadius(this.physicalToLeafletRadius(this.currentRadius));
            this.updateDiameterLabel();
        }
        this.updateSizeReadout();
    }

    /**
     * Activate crater counting mode.
     * Adds the crater layer group, ghost preview circle, and interaction listeners.
     */
    activate() {
        if (this.isActive) return;
        this.isActive = true;
        this.currentBody = (jmarsState?.get?.('body') || this.currentBody || 'mars').toLowerCase();

        // Add layer group to map on activation (stays visible after deactivation)
        if (!this.map.hasLayer(this.layerGroup)) {
            this.layerGroup.addTo(this.map);
        }

        // Choose a viewport-appropriate default radius if user has not resized manually
        if (!this._hasCustomRadius && this.map && typeof this.map.getBounds === 'function') {
            try {
                const bounds = this.map.getBounds();
                const center = this.map.getCenter();
                const spanKm = haversineDistance(center.lat, bounds.getWest(), center.lat, bounds.getEast(), this.currentBody);
                if (Number.isFinite(spanKm) && spanKm > 0) {
                    const suggested = Math.round(spanKm * 1000 * 0.05);
                    this.currentRadius = Math.max(25, Math.min(250000, suggested));
                    this.updateSizeReadout();
                }
            } catch {
                // Keep default radius when bounds are unavailable
            }
        }

        // Create ghost circle scaled for active planetary radius
        this.ghostCircle = L.circle(this.map.getCenter(), {
            ...this.previewStyle(),
            radius: this.physicalToLeafletRadius(this.currentRadius),
            interactive: false
        }).addTo(this.map);
        this.updateDiameterLabel();

        // Add listeners (passive: false on wheel so preventDefault works)
        this.map.on('mousemove', this.onMouseMove);
        this.map.getContainer().addEventListener('wheel', this.onWheel, { passive: false });
        this.map.on('click', this.onClick);
        document.addEventListener('keydown', this.onKeyDown);

        this.map.getContainer().style.cursor = 'none'; // Hide default cursor
    }

    /**
     * Deactivate crater counting mode.
     * Removes temporary stamping listeners while keeping counted craters visible on the map.
     */
    deactivate() {
        if (!this.isActive) return;
        this.isActive = false;

        // Remove ghost circle
        if (this.ghostCircle) {
            this.ghostCircle.remove();
            this.ghostCircle = null;
            this._diameterEl = null;
        }

        // Remove interaction listeners
        this.map.off('mousemove', this.onMouseMove);
        this.map.getContainer().removeEventListener('wheel', this.onWheel);
        this.map.off('click', this.onClick);
        document.removeEventListener('keydown', this.onKeyDown);

        this.map.getContainer().style.cursor = ''; // Restore cursor
    }

    /**
     * Track the mouse to update the ghost circle position.
     * @param {L.LeafletMouseEvent} e - Leaflet mouse event.
     */
    onMouseMove(e) {
        if (this.ghostCircle) {
            this.ghostCircle.setLatLng(e.latlng);
        }
    }

    /**
     * Adjust the ghost circle radius via scroll wheel.
     * @param {WheelEvent} e - Native wheel event.
     */
    onWheel(e) {
        if (!this.isActive) return;
        e.preventDefault(); // Prevent map zoom

        const steps = craterIncrementSteps(e);
        const direction = e.deltaY > 0 ? -1 : 1;
        this.adjustBySteps(direction * steps);
    }

    /**
     * Adjust crater stamp radius via keyboard (+/- or ArrowUp/ArrowDown) for trackpad users.
     * @param {KeyboardEvent} e
     */
    onKeyDown(e) {
        if (!this.isActive) return;
        const tag = (e.target?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        const grow = e.key === '+' || e.key === '=' || e.key === ']' || e.key === '}' || e.key === 'ArrowUp';
        const shrink = e.key === '-' || e.key === '_' || e.key === '[' || e.key === '{' || e.key === 'ArrowDown';
        if (!grow && !shrink) return;
        e.preventDefault();
        const fine = e.shiftKey || e.ctrlKey || e.metaKey || e.key === '}' || e.key === '{';
        const steps = (fine ? 1 : 10) * (grow ? 1 : -1);
        this.adjustBySteps(steps);
    }

    /**
     * Place a crater at the clicked location.
     * @param {L.LeafletMouseEvent} e - Leaflet click event.
     */
    onClick(e) {
        if (!this.isActive) return;

        const crater = {
            id: crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
            lat: e.latlng.lat,
            lng: e.latlng.lng,
            diameter: this.currentRadius * 2
        };

        this.addCrater(crater);
    }

    /**
     * Add a crater circle to the layer group and dispatch CRATER_ADDED.
     * @param {object} crater - Crater record with id, lat, lng, diameter.
     */
    addCrater(crater) {
        if (this.map && !this.map.hasLayer(this.layerGroup)) {
            this.layerGroup.addTo(this.map);
        }
        // Draw permanent circle scaled to active planetary body angular diameter
        const circle = L.circle([crater.lat, crater.lng], {
            ...this.stampedStyle(),
            radius: this.physicalToLeafletRadius(crater.diameter / 2)
        }).addTo(this.layerGroup);

        // Store reference
        crater.layer = circle;
        this.craters.push(crater);

        // Dispatch event for table update
        const event = new CustomEvent(EVENTS.CRATER_ADDED, {
            detail: {
                id: crater.id,
                lat: crater.lat,
                lng: crater.lng,
                diameter: crater.diameter
            }
        });
        document.dispatchEvent(event);
    }

    /**
     * Remove a specific crater by ID (triggered by external event).
     * @param {CustomEvent} e - Event with detail.id.
     */
    handleRemoveRequest(e) {
        const id = e.detail.id;
        const index = this.craters.findIndex(c => c.id === id);
        if (index !== -1) {
            const crater = this.craters[index];
            if (crater.layer) {
                this.layerGroup.removeLayer(crater.layer);
            }
            this.craters.splice(index, 1);
        }
    }

    /**
     * Remove all craters from the layer group (triggered by external event or body change).
     */
    handleClearRequest() {
        this.craters.forEach(c => {
            if (c.layer) this.layerGroup.removeLayer(c.layer);
        });
        this.craters = [];
    }

    /**
     * Get serializable crater data (excludes Leaflet layer objects).
     * @returns {Array<object>} Array of { id, lat, lng, diameter }.
     */
    getData() {
        return this.craters.map(c => ({
            id: c.id,
            lat: c.lat,
            lng: c.lng,
            diameter: c.diameter
        }));
    }

    /**
     * Load craters from serialized data (e.g., session restore).
     * @param {Array<object>} data - Array of crater records.
     */
    loadData(data) {
        this.handleClearRequest(); // Clear existing
        if (!Array.isArray(data)) return;

        data.forEach(c => {
            // Ensure we don't duplicate IDs if they collide with new Date.now(), 
            // but for session loading we usually trust the source.
            this.addCrater(c);
        });
    }

    /**
     * Outline, fill, and diameter-label style for the placement preview.
     * @returns {{ color: string, weight: number, fillColor: string, fillOpacity: number }}
     */
    previewStyle() {
        return craterCircleStyle({
            weight: this.lineWeight,
            fill: this.fillCraters,
            ghost: true
        });
    }

    /**
     * Outline and fill style for a stamped crater.
     * @returns {{ color: string, weight: number, fillColor: string, fillOpacity: number }}
     */
    stampedStyle() {
        return craterCircleStyle({
            weight: this.lineWeight,
            fill: this.fillCraters,
            ghost: false
        });
    }

    /**
     * Apply desktop display settings and refresh circles already on the map.
     * @param {{ lineWeight?: number, fill?: boolean, showDiameter?: boolean }} settings
     */
    setDisplay(settings = {}) {
        if (settings.lineWeight != null) {
            this.lineWeight = craterCircleStyle({ weight: settings.lineWeight }).weight;
        }
        if (typeof settings.fill === 'boolean') this.fillCraters = settings.fill;
        if (typeof settings.showDiameter === 'boolean') this.showDiameter = settings.showDiameter;
        const stamped = this.stampedStyle();
        this.craters.forEach((crater) => crater.layer?.setStyle?.(stamped));
        if (this.ghostCircle) {
            this.ghostCircle.setStyle(this.previewStyle());
            this.updateDiameterLabel();
        }
    }

    /**
     * Show the desktop diameter string above the preview circle.
     */
    updateDiameterLabel() {
        if (!this.ghostCircle) return;
        if (!this.showDiameter) {
            this.ghostCircle.unbindTooltip();
            this._diameterEl = null;
            return;
        }
        const text = formatCraterDiameter(this.currentRadius * 2);
        if (!this._diameterEl) {
            this._diameterEl = document.createElement('span');
            this.ghostCircle.bindTooltip(this._diameterEl, {
                permanent: true,
                direction: 'top',
                offset: [-10, -5],
                className: 'crater-diameter-label',
                opacity: 1
            });
        }
        this._diameterEl.textContent = text;
    }

    /**
     * Build the outline, fill, and diameter controls.
     * @param {HTMLElement|null} container
     */
    mountDisplayControls(container) {
        if (!container) return;
        container.replaceChildren();

        const weightLabel = document.createElement('label');
        weightLabel.htmlFor = 'crater-line-weight';
        weightLabel.textContent = 'Outline width';

        const select = document.createElement('select');
        select.id = 'crater-line-weight';
        select.setAttribute('aria-label', 'Crater outline width');
        CRATER_LINE_WEIGHTS.forEach((weight) => {
            const option = document.createElement('option');
            option.value = String(weight);
            option.textContent = String(weight);
            if (weight === this.lineWeight) option.selected = true;
            select.appendChild(option);
        });
        select.addEventListener('change', () => {
            this.setDisplay({ lineWeight: select.value });
        });

        const weightRow = document.createElement('div');
        weightRow.style.cssText = 'display:flex; align-items:center; gap:8px;';
        weightLabel.style.flex = '1';
        select.style.minHeight = '32px';
        weightRow.append(weightLabel, select);

        const fillLabel = document.createElement('label');
        fillLabel.style.display = 'flex';
        fillLabel.style.alignItems = 'center';
        fillLabel.style.gap = '8px';
        fillLabel.style.minHeight = '32px';
        const fillBox = document.createElement('input');
        fillBox.type = 'checkbox';
        fillBox.id = 'crater-fill';
        fillBox.checked = this.fillCraters;
        fillBox.setAttribute('aria-label', 'Fill craters');
        fillLabel.append(fillBox, document.createTextNode('Fill craters'));
        fillBox.addEventListener('change', () => {
            this.setDisplay({ fill: fillBox.checked });
        });

        const diameterLabel = document.createElement('label');
        diameterLabel.style.display = 'flex';
        diameterLabel.style.alignItems = 'center';
        diameterLabel.style.gap = '8px';
        diameterLabel.style.minHeight = '32px';
        const diameterBox = document.createElement('input');
        diameterBox.type = 'checkbox';
        diameterBox.id = 'crater-show-diameter';
        diameterBox.checked = this.showDiameter;
        diameterBox.title = 'If checked, the preview circle shows the crater diameter.';
        diameterBox.setAttribute('aria-label', 'Visible circle diameter value');
        diameterLabel.append(diameterBox, document.createTextNode('Visible circle diameter value'));
        diameterBox.addEventListener('change', () => {
            this.setDisplay({ showDiameter: diameterBox.checked });
        });

        const panel = document.createElement('div');
        panel.className = 'crater-display-settings';
        panel.style.cssText = 'display:flex; flex-direction:column; gap:4px; margin:8px 0; font-size:12px; color:#cbd5e1;';
        panel.append(weightRow, fillLabel, diameterLabel);
        container.appendChild(panel);
    }

    /**
     * Change the next crater's diameter by desktop increment steps.
     * @param {number} steps - Positive grows, negative shrinks.
     */
    adjustBySteps(steps) {
        const diameter = nextCraterDiameter(this.currentRadius * 2, steps, this.meterIncrement);
        this.setRadius(diameter / 2, { custom: true, allowZero: true });
    }

    /**
     * Set the metre step used by the wheel and the size keys.
     * @param {number} meters
     * @param {{ custom?: boolean }} [options]
     * @returns {boolean} False when the value is not a positive length.
     */
    setMeterIncrement(meters, { custom = true } = {}) {
        const next = normalizeCraterIncrement(meters);
        if (next == null) return false;
        this.meterIncrement = next;
        if (custom) this._hasCustomIncrement = true;
        this.syncIncrementControls();
        return true;
    }

    /**
     * Show the next crater diameter next to the step control.
     */
    updateSizeReadout() {
        if (!this.sizeReadoutEl) return;
        const text = formatIncrementDiameter(this.currentRadius * 2);
        this.sizeReadoutEl.textContent = text ? `Next diameter: ${text}` : 'Next diameter';
    }

    /**
     * Keep the step select and custom field aligned with the active increment.
     */
    syncIncrementControls() {
        if (!this.incrementSelect) return;
        const preset = CRATER_INCREMENT_PRESETS.find((item) => item.meters === this.meterIncrement);
        this.incrementSelect.value = preset ? String(preset.meters) : 'other';
        if (this.incrementOther) {
            const custom = !preset;
            this.incrementOther.disabled = !custom;
            if (custom) this.incrementOther.value = String(this.meterIncrement);
        }
    }

    /**
     * Build the Increment Step Size control.
     * @param {HTMLElement|null} container
     */
    mountIncrementControls(container) {
        if (!container) return;
        container.replaceChildren();

        const label = document.createElement('label');
        label.htmlFor = 'crater-increment';
        label.textContent = 'Increment step size';

        const select = document.createElement('select');
        select.id = 'crater-increment';
        select.setAttribute('aria-label', 'Crater increment step size');
        CRATER_INCREMENT_PRESETS.forEach((preset) => {
            const option = document.createElement('option');
            option.value = String(preset.meters);
            option.textContent = preset.label;
            select.appendChild(option);
        });
        const other = document.createElement('option');
        other.value = 'other';
        other.textContent = 'Other (m)';
        select.appendChild(other);

        const otherField = document.createElement('input');
        otherField.type = 'number';
        otherField.id = 'crater-increment-other';
        otherField.min = '0';
        otherField.step = 'any';
        otherField.disabled = true;
        otherField.placeholder = 'metres';
        otherField.setAttribute('aria-label', 'Custom crater increment in metres');
        otherField.style.cssText = 'width: 88px; min-height: 44px;';

        select.addEventListener('change', () => {
            if (select.value === 'other') {
                otherField.disabled = false;
                const custom = normalizeCraterIncrement(otherField.value);
                if (custom != null) this.setMeterIncrement(custom);
                return;
            }
            otherField.disabled = true;
            this.setMeterIncrement(select.value);
        });
        const applyOther = () => {
            if (select.value !== 'other') return;
            const custom = normalizeCraterIncrement(otherField.value);
            if (custom != null) this.setMeterIncrement(custom);
        };
        otherField.addEventListener('change', applyOther);
        otherField.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') applyOther();
        });

        const readout = document.createElement('div');
        readout.id = 'crater-next-diameter';
        readout.style.cssText = 'font-family: monospace; color: #e2e8f0;';

        const row = document.createElement('div');
        row.style.cssText = 'display:flex; align-items:center; gap:8px; flex-wrap:wrap;';
        label.style.flex = '1';
        select.style.minHeight = '44px';
        row.append(label, select, otherField);

        const panel = document.createElement('div');
        panel.className = 'crater-increment-settings';
        panel.style.cssText = 'display:flex; flex-direction:column; gap:4px; margin:8px 0; font-size:12px; color:#cbd5e1;';
        panel.append(row, readout);
        container.appendChild(panel);

        this.incrementSelect = select;
        this.incrementOther = otherField;
        this.sizeReadoutEl = readout;
        this.syncIncrementControls();
        this.updateSizeReadout();
    }
}
