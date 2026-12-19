import { JMARSWMS } from '../../jmars-wms.js';
import { jmarsState } from '../../jmars-state.js';
import { EVENTS } from '../../constants.js';
import { getPlanetaryRadius, sphericalPolygonArea } from '../../util/geo.js';
import { applyLeafletDrawPatch } from '../../util/leaflet-draw-patch.js';

/**
 * @module SamplingTool
 * @description Point and area sampling tool for querying WMS layer values.
 *
 * In point mode, the user clicks the map to drop sample markers.
 * In area mode, a polygon is drawn, body-scaled geodesic area is computed,
 * and active WMS layers are queried at the polygon centroid.
 * Results are dispatched via SAMPLE_UPDATED.
 */
export class SamplingTool {
    /**
     * Create a SamplingTool.
     * @param {L.Map} map - The Leaflet map instance.
     */
    constructor(map) {
        this.map = map;
        this.isActive = false;
        this.featureGroup = L.featureGroup().addTo(map);
        this.samples = []; // { id, lat, lng, values: [{ name, value }] }
        this.unqueryableLayers = new Set(); // cache of layers that return ServiceException for GetFeatureInfo

        this.onClick = this.onClick.bind(this);
        this.onDrawCreated = this.onDrawCreated.bind(this);
        this.onDrawStop = this.onDrawStop.bind(this);

        document.addEventListener(EVENTS.BODY_CHANGED, () => {
            this.clear();
            if (this.isActive) this.deactivate();
            document.dispatchEvent(new CustomEvent(EVENTS.TOOL_DEACTIVATED, { detail: { tool: 'sampling' } }));
        });
    }

    /**
     * Activate the sampling tool in the given mode.
     * @param {'point'|'area'} [mode='point'] - Sampling mode.
     */
    activate(mode = 'point') {
        applyLeafletDrawPatch();
        if (this.isActive && this.activeMode === mode) return;
        this.deactivate();
        this.isActive = true;
        this.activeMode = mode;

        if (mode === 'point') {
            this.map.on('click', this.onClick);
            this.map.getContainer().style.cursor = 'crosshair';
        } else if (mode === 'area') {
            if (this.map) {
                this.map._exclusiveDrawOwner = 'sampling';
            }
            if (L.Draw?.Polygon) {
                this.drawControl = new L.Draw.Polygon(this.map, {
                    shapeOptions: { color: '#ff00ff', fillOpacity: 0.2 },
                    showArea: true
                });
                this.drawControl.enable();
            }
            const drawCreatedEvt = L.Draw?.Event?.CREATED || 'draw:created';
            const drawStopEvt = L.Draw?.Event?.DRAWSTOP || 'draw:drawstop';
            this.map.on(drawCreatedEvt, this.onDrawCreated);
            this.map.on(drawStopEvt, this.onDrawStop);
        }
    }

    /**
     * Deactivate the sampling tool and remove listeners.
     */
    deactivate() {
        if (!this.isActive) return;
        this.isActive = false;
        this.activeMode = null;

        this.map.off('click', this.onClick);
        if (this.drawControl) {
            this.drawControl.disable();
            this.drawControl = null;
        }
        const drawCreatedEvt = L.Draw?.Event?.CREATED || 'draw:created';
        const drawStopEvt = L.Draw?.Event?.DRAWSTOP || 'draw:drawstop';
        this.map.off(drawCreatedEvt, this.onDrawCreated);
        this.map.off(drawStopEvt, this.onDrawStop);
        if (this.map && this.map._exclusiveDrawOwner === 'sampling') {
            this.map._exclusiveDrawOwner = null;
        }
        this.map.getContainer().style.cursor = '';

        document.dispatchEvent(new CustomEvent(EVENTS.TOOL_DEACTIVATED, { detail: { tool: 'sampling' } }));
    }

    onDrawStop() {
        if (this.isActive && this.activeMode === 'area') {
            this.deactivate();
        }
    }

    onDrawCreated(e) {
        if (!this.isActive || this.activeMode !== 'area') return;

        e._handledByTool = 'sampling';
        const layer = e.layer;
        this.featureGroup.addLayer(layer);
        this.calculatePolygonStats(layer);

        this.deactivate();
    }

    async calculatePolygonStats(layer) {
        const id = this.samples.length + 1;
        const body = (jmarsState.get('body') || 'mars').toLowerCase();
        let ring = typeof layer.getLatLngs === 'function' ? layer.getLatLngs() : [];
        if (Array.isArray(ring[0])) ring = ring[0];
        const areaKm2 = ring.length >= 3 ? sphericalPolygonArea(ring, body) : 0;

        const center = layer.getBounds().getCenter();
        const containerPoint = this.map.latLngToContainerPoint(center);
        const data = await this.queryLayers(center, containerPoint);

        const stats = [
            { name: 'Geodesic Area', value: `${areaKm2.toFixed(2)} km²` },
            ...data.map(d => ({
                name: d.name,
                value: `Centroid: ${d.value}`
            }))
        ];

        this.samples.push({
            id: `Area ${id}`,
            lat: center.lat,
            lng: center.lng,
            values: stats
        });

        this.notifyUpdate();
    }

    clear() {
        this.featureGroup.clearLayers();
        this.samples = [];
        this.notifyUpdate();
    }

    async onClick(e) {
        const latlng = e.latlng;
        const pointId = this.samples.length + 1;

        // Marker
        const marker = L.circleMarker(latlng, {
            color: '#ff00ff',
            radius: 5,
            fillOpacity: 0.8
        }).addTo(this.featureGroup);
        
        marker.bindPopup(`Sample ${pointId}: Loading...`).openPopup();

        // Query Data
        const data = await this.queryLayers(latlng, e.containerPoint);
        
        // Update Data
        const sample = {
            id: pointId,
            lat: latlng.lat,
            lng: latlng.lng,
            values: data // Array of { name, value }
        };
        this.samples.push(sample);
        
        // Update Popup
        const popupContent = this.formatPopup(sample);
        marker.setPopupContent(popupContent);
        
        this.notifyUpdate();
    }

    async queryLayers(latlng, containerPoint) {
        // Reuse logic from InvestigateTool roughly, but return structured data
        // We need access to availableLayers.
        const activeState = jmarsState.get('activeLayers');
        // Accessing global map config via window.jmars is the pattern used elsewhere
        const availableLayers = window.jmars ? window.jmars.availableLayers : [];
        
        const results = [];
        const size = this.map.getSize();
        const bounds = this.map.getBounds();
        const bbox = `${bounds.getSouth()},${bounds.getWest()},${bounds.getNorth()},${bounds.getEast()}`;

        // Query top 3 visible layers
        for (let i = activeState.length - 1; i >= 0; i--) {
            const layerState = activeState[i];
            if (!layerState.visible) continue;
            if (this.unqueryableLayers.has(layerState.id)) continue;

            const config = availableLayers.find(l => l.id === layerState.id);
            if (!config || config.type !== 'wms') continue;
            if (!config.options || !config.options.layers) continue;

            try {
                const url = JMARSWMS.getFeatureInfoUrl(config.url, {
                    layers: config.options.layers,
                    bbox: bbox,
                    width: size.x,
                    height: size.y,
                    x: containerPoint.x,
                    y: containerPoint.y,
                    crs: 'EPSG:4326',
                    info_format: 'text/plain'
                });

                const response = await fetch(url);
                if (response.ok) {
                    const text = await response.text();
                    const serviceError = text.includes('Layer(s) specified in QUERY_LAYERS parameter is not offered');
                    const exceptionReport = text.includes('ServiceException') || text.includes('ExceptionReport');
                    if (serviceError || exceptionReport) {
                        this.unqueryableLayers.add(layerState.id);
                        results.push({ name: config.name, value: 'Layer not queryable for point samples' });
                        continue;
                    }
                    // Strip HTML tags if the server ignored text/plain
                    const clean = text.replace(/<[^>]*>?/gm, '').trim();
                    results.push({ name: config.name, value: clean || 'No Data' });
                } else {
                    results.push({ name: config.name, value: 'No response' });
                }
            } catch (e) {
                results.push({ name: config.name, value: 'Error' });
            }
        }
        
        return results;
    }

    formatPopup(sample) {
        let html = `<b>Sample ${sample.id}</b><br>Lat: ${sample.lat.toFixed(4)}, Lon: ${sample.lng.toFixed(4)}<hr>`;
        sample.values.forEach(v => {
            html += `<b>${v.name}:</b> ${v.value}<br>`;
        });
        return html;
    }

    /**
     * Dispatch a SAMPLE_UPDATED event with current samples.
     */
    notifyUpdate() {
        document.dispatchEvent(new CustomEvent(EVENTS.SAMPLE_UPDATED, { detail: { samples: this.samples } }));
    }

    /**
     * Export all samples as a CSV file download.
     */
    exportCSV() {
        if (this.samples.length === 0) return;
        
        // Columns: ID, Lat, Lon, Layer1, Layer2...
        // Layers might differ? Assume union or just list all.
        // Simple approach: Key-Value pairs in one cell? Or fixed columns?
        // Let's make fixed columns based on the first sample or all unique layer names.
        
        const header = ['ID,Lat,Lon,Data\n'];
        const rows = this.samples.map(s => {
            const dataStr = s.values.map(v => `${v.name}: ${v.value}`).join('; ');
            return `${s.id},${s.lat.toFixed(5)},${s.lng.toFixed(5)},"${dataStr}"`;
        });

        const csvContent = "data:text/csv;charset=utf-8," + encodeURIComponent(header.join('') + rows.join('\n'));
        const link = document.createElement("a");
        link.setAttribute("href", csvContent);
        link.setAttribute("download", "samples.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    // --- Spatial Sampling Statistics & Grid Generation ---

    /**
     * Compute comprehensive statistical aggregation over an array of sample values.
     * @param {Array<number>} values - Array of numeric values
     * @returns {{count: number, min: number, max: number, mean: number, variance: number, stdDev: number, median: number, standardError: number}}
     */
    static computeSampleStatistics(values = []) {
        const nums = values.filter(v => typeof v === 'number' && Number.isFinite(v));
        if (nums.length === 0) {
            return { count: 0, min: 0, max: 0, mean: 0, variance: 0, stdDev: 0, median: 0, standardError: 0 };
        }

        const count = nums.length;
        const sorted = [...nums].sort((a, b) => a - b);
        const min = sorted[0];
        const max = sorted[count - 1];
        const sum = nums.reduce((a, b) => a + b, 0);
        const mean = sum / count;

        const median = count % 2 === 0
            ? (sorted[count / 2 - 1] + sorted[count / 2]) / 2
            : sorted[Math.floor(count / 2)];

        const sumSqDiff = nums.reduce((a, b) => a + (b - mean) * (b - mean), 0);
        const variance = count > 1 ? sumSqDiff / (count - 1) : 0;
        const stdDev = Math.sqrt(variance);
        const standardError = count > 0 ? stdDev / Math.sqrt(count) : 0;

        return {
            count,
            min: parseFloat(min.toFixed(3)),
            max: parseFloat(max.toFixed(3)),
            mean: parseFloat(mean.toFixed(3)),
            variance: parseFloat(variance.toFixed(4)),
            stdDev: parseFloat(stdDev.toFixed(3)),
            median: parseFloat(median.toFixed(3)),
            standardError: parseFloat(standardError.toFixed(4))
        };
    }

    /**
     * Calculate Pearson linear correlation coefficient between two paired sample sets.
     * @param {Array<number>} xArray
     * @param {Array<number>} yArray
     * @returns {number} Pearson r (-1.0 to +1.0)
     */
    static computeCorrelationCoefficient(xArray = [], yArray = []) {
        const n = Math.min(xArray.length, yArray.length);
        if (n < 2) return 0;

        const meanX = xArray.slice(0, n).reduce((a, b) => a + b, 0) / n;
        const meanY = yArray.slice(0, n).reduce((a, b) => a + b, 0) / n;

        let num = 0;
        let denX = 0;
        let denY = 0;

        for (let i = 0; i < n; i++) {
            const dx = xArray[i] - meanX;
            const dy = yArray[i] - meanY;
            num += dx * dy;
            denX += dx * dx;
            denY += dy * dy;
        }

        const den = Math.sqrt(denX * denY);
        if (den === 0) return 0;

        return parseFloat((num / den).toFixed(4));
    }

    /**
     * Generate a regular grid of sample coordinates within a bounding box.
     * @param {{south: number, west: number, north: number, east: number}} bbox
     * @param {number} [stepKm=50] - Grid spacing in km
     * @param {string} [body='mars'] - Target planetary body
     * @returns {Array<[number, number]>} Array of [lat, lon] points
     */
    static generateRegularGridPoints(bbox, stepKm = 50, body = 'mars') {
        const R = getPlanetaryRadius(body, 'mean');
        const kmPerDegLat = (Math.PI * R) / 180;
        const dLat = Math.max(0.1, stepKm / kmPerDegLat);

        const south = Math.max(-90, bbox.south);
        const north = Math.min(90, bbox.north);
        const west = bbox.west;
        const east = bbox.east;

        const points = [];

        for (let lat = south; lat <= north; lat += dLat) {
            const cosLat = Math.max(0.01, Math.cos(lat * Math.PI / 180));
            const kmPerDegLon = kmPerDegLat * cosLat;
            const dLon = Math.max(0.1, stepKm / kmPerDegLon);

            let lonSpan = east >= west ? (east - west) : (360 - west + east);
            let lonSteps = Math.ceil(lonSpan / dLon);

            for (let step = 0; step <= lonSteps; step++) {
                let lon = west + step * dLon;
                while (lon > 180) lon -= 360;
                while (lon < -180) lon += 360;
                points.push([parseFloat(lat.toFixed(4)), parseFloat(lon.toFixed(4))]);
            }
        }

        return points;
    }

    // --- Topographic Roughness & Position Indices (TRI / TPI) ---

    /**
     * Calculate Riley's Terrain Ruggedness Index (TRI) from a 3x3 neighborhood of elevations.
     * TRI = sqrt( sum( (z_i - z_0)^2 ) / 8 )
     * @param {Array<number>} elevationGrid3x3 - Array of 9 elevations ordered [top-left...bottom-right] or [center, 8 neighbors]
     * @returns {{triMeters: number, roughnessClass: string}}
     */
    static computeTerrainRuggednessIndex(elevationGrid3x3) {
        if (!Array.isArray(elevationGrid3x3) || elevationGrid3x3.length < 9) {
            return { triMeters: 0, roughnessClass: 'Level' };
        }

        // Center cell is index 4 in 3x3 row-major grid
        const z0 = elevationGrid3x3[4];
        let sumSqDiff = 0;
        let count = 0;

        for (let i = 0; i < 9; i++) {
            if (i === 4) continue;
            const diff = elevationGrid3x3[i] - z0;
            sumSqDiff += diff * diff;
            count++;
        }

        const tri = Math.sqrt(sumSqDiff / count);

        let rClass = 'Level';
        if (tri > 499) {
            rClass = 'Extremely Rugged';
        } else if (tri > 239) {
            rClass = 'Moderately Rugged';
        } else if (tri > 160) {
            rClass = 'Slightly Rugged';
        } else if (tri > 80) {
            rClass = 'Nearly Level';
        }

        return {
            triMeters: parseFloat(tri.toFixed(2)),
            roughnessClass: rClass
        };
    }

    /**
     * Calculate Topographic Position Index (TPI) comparing a center cell elevation to the neighborhood mean.
     * TPI = z_0 - mean(z_neighbors)
     * @param {number} centerElevationMeters - Center elevation z_0 in meters
     * @param {Array<number>} neighborElevationsMeters - Array of surrounding neighbor elevations
     * @returns {{tpiMeters: number, landscapePosition: string}}
     */
    static computeTopographicPositionIndex(centerElevationMeters, neighborElevationsMeters) {
        if (!Array.isArray(neighborElevationsMeters) || neighborElevationsMeters.length === 0) {
            return { tpiMeters: 0, landscapePosition: 'Flat' };
        }

        const meanN = neighborElevationsMeters.reduce((a, b) => a + b, 0) / neighborElevationsMeters.length;
        const tpi = centerElevationMeters - meanN;

        let pos = 'Flat / Mid-slope';
        if (tpi > 100) {
            pos = 'Major Ridge / Peak';
        } else if (tpi > 25) {
            pos = 'Upper Slope / Mound';
        } else if (tpi < -100) {
            pos = 'Valley / Crater Floor';
        } else if (tpi < -25) {
            pos = 'Lower Slope / Toe';
        }

        return {
            tpiMeters: parseFloat(tpi.toFixed(2)),
            landscapePosition: pos
        };
    }

    // --- Horn (1981) Slope Aspect & Sloped Solar Incidence Solvers ---

    /**
     * Calculate topographic slope magnitude (degrees) and compass aspect direction using Horn's 3x3 finite difference filter.
     * @param {Array<Array<number>>} grid3x3 - 3x3 2D array of elevation values [[z00, z01, z02], [z10, z11, z12], [z20, z21, z22]]
     * @param {number} [cellSizeMeters=463.0] - DEM cell resolution in meters (e.g. 463m for MOLA 128ppd)
     * @returns {{slopeDeg: number, aspectDeg: number, cardinalDirection: string, slopePercent: number}}
     */
    static computeSlopeAndAspectHorn(grid3x3, cellSizeMeters = 463.0) {
        if (!grid3x3 || grid3x3.length < 3 || grid3x3[0].length < 3) {
            return { slopeDeg: 0, aspectDeg: 0, cardinalDirection: 'Flat', slopePercent: 0 };
        }

        const dx = Math.max(1.0, cellSizeMeters);
        const dy = dx;

        const [[z00, z01, z02], [z10, z11, z12], [z20, z21, z22]] = grid3x3;

        // Horn (1981) weighted gradient filter (Row 0 = North, Row 2 = South)
        const dzdx = ((z02 + 2.0 * z12 + z22) - (z00 + 2.0 * z10 + z20)) / (8.0 * dx);
        const dzdy = ((z00 + 2.0 * z01 + z02) - (z20 + 2.0 * z21 + z22)) / (8.0 * dy);

        const slopeRad = Math.atan(Math.sqrt(dzdx * dzdx + dzdy * dzdy));
        const slopeDeg = (slopeRad * 180.0) / Math.PI;
        const slopePct = Math.tan(slopeRad) * 100.0;

        let aspectDeg = 0.0;
        if (dzdx !== 0.0 || dzdy !== 0.0) {
            let asp = 180.0 + (Math.atan2(dzdx, dzdy) * 180.0) / Math.PI;
            while (asp < 0) asp += 360;
            while (asp >= 360) asp -= 360;
            aspectDeg = asp;
        }

        const cardinals = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
        const cardIdx = Math.round(aspectDeg / 45.0) % 8;
        const cardDir = slopeDeg < 0.5 ? 'Flat' : cardinals[cardIdx];

        return {
            slopeDeg: parseFloat(slopeDeg.toFixed(2)),
            aspectDeg: parseFloat(aspectDeg.toFixed(2)),
            cardinalDirection: cardDir,
            slopePercent: parseFloat(slopePct.toFixed(2))
        };
    }

    /**
     * Calculate effective local solar incidence angle on a sloped terrain surface.
     * cos(i_slope) = cos(theta_z) * cos(S) + sin(theta_z) * sin(S) * cos(A_sun - psi_aspect)
     * @param {number} slopeDeg - Terrain slope magnitude in degrees
     * @param {number} aspectDeg - Terrain slope aspect orientation in degrees (0 - 360)
     * @param {number} solarZenithDeg - Solar zenith angle in degrees (0 - 90)
     * @param {number} solarAzimuthDeg - Solar azimuth angle in degrees (0 - 360)
     * @returns {{cosIncidence: number, localIncidenceDeg: number, isDirectlyIlluminated: boolean}}
     */
    static computeSlopeSolarIncidence(slopeDeg, aspectDeg, solarZenithDeg, solarAzimuthDeg) {
        const sRad = (slopeDeg * Math.PI) / 180.0;
        const zRad = (solarZenithDeg * Math.PI) / 180.0;
        const dAzRad = ((solarAzimuthDeg - aspectDeg) * Math.PI) / 180.0;

        const cosI = Math.cos(zRad) * Math.cos(sRad) + Math.sin(zRad) * Math.sin(sRad) * Math.cos(dAzRad);
        const clampedCos = Math.max(-1.0, Math.min(1.0, cosI));
        const incRad = Math.acos(clampedCos);
        const incDeg = (incRad * 180.0) / Math.PI;

        return {
            cosIncidence: parseFloat(clampedCos.toFixed(4)),
            localIncidenceDeg: parseFloat(incDeg.toFixed(2)),
            isDirectlyIlluminated: clampedCos > 0.0
        };
    }
}

// Loaded with the map app. The dynamic import keeps this append clear of
// the other open edit in the middle of this file.
if (typeof document !== 'undefined' && document.getElementById('map')) {
  import('../../ui/bookmarkSeparator.js').then((mod) => mod.scheduleBookmarkSeparator());
}
