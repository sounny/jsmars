/**
 * @module layers/GraticuleLayer
 * @description Coordinate grid overlay that draws latitude and longitude lines
 * at a configurable interval. Major lines are solid. Labels sit at the edge
 * of the current view.
 */
import { formatGraticuleLatitude, formatGraticuleLongitude } from './graticuleLabel.js';

/**
 * @class GraticuleLayer
 * @extends L.LayerGroup
 * @description A coordinate graticule (grid) overlay. Draws meridians and
 * parallels at a fixed degree interval with configurable line styling.
 */
export class GraticuleLayer extends L.LayerGroup {
    /**
     * Creates a new GraticuleLayer and immediately draws the grid lines.
     * @param {object} [options] - Optional styling overrides.
     * @param {number} [options.interval=10] - Degree spacing between grid lines.
     * @param {string} [options.color='rgba(255, 255, 255, 0.5)'] - CSS color for the lines.
     * @param {number} [options.weight=1] - Stroke width in pixels.
     */
    constructor(options) {
        super();
        this.options = Object.assign({
            interval: 10,
            color: 'rgba(255, 255, 255, 0.5)',
            weight: 1
        }, options);
        this._labels = null;
        this._boundMap = null;

        this.draw();
    }

    onAdd(map) {
        const added = super.onAdd(map);
        this._boundMap = map;
        this._onMove = () => this.drawLabels();
        map.on('moveend', this._onMove);
        this.drawLabels();
        return added;
    }

    onRemove(map) {
        map.off('moveend', this._onMove);
        this._boundMap = null;
        return super.onRemove(map);
    }

    /**
     * Clears existing grid lines and redraws longitude (meridian) and latitude
     * (parallel) polylines according to the current options.
     * @returns {void}
     */
    draw() {
        const { interval, color, weight } = this.options;

        this.clearLayers();
        this._labels = null;

        for (let lng = -180; lng <= 180; lng += interval) {
            this.addLayer(L.polyline([[-90, lng], [90, lng]], {
                color, weight, interactive: false, className: 'graticule-line'
            }));
        }

        for (let lat = -90; lat <= 90; lat += interval) {
            this.addLayer(L.polyline([[lat, -180], [lat, 180]], {
                color, weight, interactive: false, className: 'graticule-line'
            }));
        }

        if (this._boundMap) this.drawLabels();
    }

    drawLabels() {
        const map = this._boundMap;
        if (!map) return;
        if (this._labels) {
            this.removeLayer(this._labels);
            this._labels = null;
        }

        const bounds = map.getBounds();
        const interval = this.options.interval;
        const west = bounds.getWest();
        const east = bounds.getEast();
        const south = Math.max(bounds.getSouth(), -90);
        const north = Math.min(bounds.getNorth(), 90);
        const group = L.layerGroup();
        const latLabelLng = west + (east - west) * 0.04;
        const lonLabelLat = south + (north - south) * 0.08;

        for (let lat = -90; lat <= 90; lat += interval) {
            if (lat < south - 1e-6 || lat > north + 1e-6) continue;
            group.addLayer(this._labelMarker(lat, latLabelLng, formatGraticuleLatitude(lat)));
        }
        const startLon = Math.ceil((west - 1e-8) / interval) * interval;
        for (let lon = startLon; lon <= east + 1e-8; lon += interval) {
            group.addLayer(this._labelMarker(lonLabelLat, lon, formatGraticuleLongitude(lon)));
        }

        this._labels = group;
        this.addLayer(group);
    }

    _labelMarker(lat, lng, text) {
        const icon = L.divIcon({
            className: 'leaflet-div-icon graticule-label',
            html: text,
            iconSize: [72, 18],
            iconAnchor: [0, 9]
        });
        return L.marker([lat, lng], { icon, interactive: false, keyboard: false });
    }
}
