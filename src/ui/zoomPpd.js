/**
 * Desktop zoom steps from ZoomManager.
 * Levels are powers of two in pixels per degree, from 1 through 2^20.
 * Leaflet EPSG:4326 uses 256 * 2^zoom / 180 screen pixels per degree.
 */

export const ZOOM_MAX_LOG2 = 21;

export const ZOOM_FACTORS = Array.from({ length: ZOOM_MAX_LOG2 }, (_, index) => 1 << index);

const STYLE_ID = 'jmars-zoom-ppd-style';

/**
 * Screen pixels per degree of longitude at the equator for a Leaflet zoom.
 * @param {number} zoom
 * @returns {number}
 */
export function pixelsPerDegree(zoom) {
    return (256 * Math.pow(2, zoom)) / 180;
}

/**
 * Leaflet zoom that lands on an exact pixels-per-degree value.
 * @param {number} ppd
 * @returns {number}
 */
export function zoomForPpd(ppd) {
    return Math.log2((ppd * 180) / 256);
}

/**
 * Nearest desktop power-of-two PPD for a Leaflet zoom.
 * @param {number} zoom
 * @returns {number}
 */
export function nearestZoomFactor(zoom) {
    const ppd = pixelsPerDegree(zoom);
    let best = ZOOM_FACTORS[0];
    let bestDist = Infinity;
    for (const factor of ZOOM_FACTORS) {
        const dist = Math.abs(Math.log2(ppd) - Math.log2(factor));
        if (dist < bestDist) {
            best = factor;
            bestDist = dist;
        }
    }
    return best;
}

/**
 * Desktop PPD steps the current map can reach.
 * @param {number} maxZoom
 * @returns {number[]}
 */
export function zoomFactorsForMaxZoom(maxZoom) {
    const limit = Number.isFinite(maxZoom) ? maxZoom : Infinity;
    return ZOOM_FACTORS.filter((ppd) => zoomForPpd(ppd) <= limit + 1e-9);
}

function ensureStyle() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
        '.jmars-zoom-ppd{display:flex;align-items:center;gap:4px;height:44px;padding:0 6px;background:#fff;color:#222;border-radius:4px;}',
        '.jmars-zoom-ppd span{font:600 12px/1 sans-serif;letter-spacing:0.02em;}',
        '.jmars-zoom-ppd select{height:36px;min-width:72px;border:0;background:#fff;color:#222;font:14px/1 sans-serif;cursor:pointer;}'
    ].join('');
    document.head.appendChild(style);
}

/**
 * Add the desktop PPD zoom dropdown to the map.
 * @param {object} map
 * @returns {object|null}
 */
export function installZoomPpd(map) {
    if (!map || typeof L === 'undefined' || typeof document === 'undefined') return null;
    ensureStyle();

    const control = L.control({ position: 'topright' });
    let select = null;
    let applying = false;

    const fillOptions = () => {
        const factors = zoomFactorsForMaxZoom(map.getMaxZoom());
        const current = select.value;
        select.textContent = '';
        factors.forEach((ppd) => {
            const option = document.createElement('option');
            option.value = String(ppd);
            option.textContent = String(ppd);
            select.appendChild(option);
        });
        if (factors.some((ppd) => String(ppd) === current)) select.value = current;
    };

    const syncSelect = () => {
        if (!select) return;
        fillOptions();
        const nearest = String(nearestZoomFactor(map.getZoom()));
        if ([...select.options].some((option) => option.value === nearest)) {
            select.value = nearest;
        }
    };

    control.onAdd = () => {
        const container = L.DomUtil.create('div', 'leaflet-bar jmars-zoom-ppd');
        container.title = 'Zoom levels are defined in PPD (pixels-per-degree).';

        const label = document.createElement('span');
        label.textContent = 'PPD';
        select = document.createElement('select');
        select.id = 'jmars-zoom-ppd';
        select.setAttribute('aria-label', 'Zoom in pixels per degree');
        container.appendChild(label);
        container.appendChild(select);
        fillOptions();
        syncSelect();

        L.DomEvent.disableClickPropagation(container);
        L.DomEvent.disableScrollPropagation(container);
        select.addEventListener('change', () => {
            if (applying) return;
            const ppd = Number(select.value);
            const zoom = zoomForPpd(ppd);
            if (!Number.isFinite(zoom) || Math.abs(map.getZoom() - zoom) < 1e-6) return;
            applying = true;
            const previousSnap = map.options.zoomSnap;
            map.options.zoomSnap = 0;
            map.once('zoomend', () => {
                map.options.zoomSnap = previousSnap;
                applying = false;
                syncSelect();
            });
            map.setZoom(zoom);
        });
        return container;
    };

    control.addTo(map);
    map.on('zoomend', () => {
        if (!applying) syncSelect();
    });
    return control;
}
