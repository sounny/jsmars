/**
 * Desktop location-bar coordinates from CoordinatesParser / CoordinateParser.
 * Accepts decimal degrees, degrees-decimal-minutes, and degrees-minutes-seconds.
 * The default order is latitude, longitude. A value that cannot be a latitude
 * is read as longitude, latitude, matching LocationManager's order retry.
 */

const DMS_RE = /^(-?\d+)\s*[°d]\s*(\d+)\s*['′]\s*(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\s*["″]\s*([NnSsEeWw])?/;
const DDM_RE = /^(-?\d+)\s*[°d]\s*(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\s*['′]\s*([NnSsEeWw])?/;
const DD_RE = /^(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\s*[°d]?\s*([NnSsEeWw])?/;

/**
 * @param {string} query
 * @returns {{lat: number, lon: number}|null}
 */
export function parseDesktopCoordinateQuery(query) {
    if (!query || typeof query !== 'string') return null;
    const text = query.trim();
    if (!text) return null;
    return parseOrdered(text, 'latlon') || parseOrdered(text, 'lonlat');
}

function parseOrdered(text, order) {
    const first = readComponent(text);
    if (!first) return null;
    const sep = first.rest.match(/^\s*[,;]?\s*/);
    if (!sep) return null;
    const second = readComponent(first.rest.slice(sep[0].length));
    if (!second || second.rest.trim() !== '') return null;

    const latPart = order === 'latlon' ? first : second;
    const lonPart = order === 'latlon' ? second : first;
    if (!isLatDir(latPart.dir) || !isLonDir(lonPart.dir)) return null;

    const lat = applyLat(latPart.value, latPart.dir);
    const lon = applyLon(lonPart.value, lonPart.dir);
    if (lat == null || lon == null) return null;
    return { lat, lon };
}

function readComponent(text) {
    return matchSexagesimal(text, DMS_RE, 3) || matchSexagesimal(text, DDM_RE, 2) || matchDecimal(text);
}

function matchSexagesimal(text, re, partCount) {
    const m = text.match(re);
    if (!m) return null;
    const deg = Number(m[1]);
    const minutes = Number(m[2]);
    const seconds = partCount === 3 ? Number(m[3]) : 0;
    if (!Number.isFinite(deg) || !Number.isFinite(minutes) || !Number.isFinite(seconds)) return null;
    const dir = m[partCount + 1] ? m[partCount + 1].toUpperCase() : null;
    return {
        value: deg + minutes / 60 + seconds / 3600,
        dir,
        rest: text.slice(m[0].length)
    };
}

function matchDecimal(text) {
    const m = text.match(DD_RE);
    if (!m || m[0].trim() === '') return null;
    const value = Number(m[1]);
    if (!Number.isFinite(value)) return null;
    return {
        value,
        dir: m[2] ? m[2].toUpperCase() : null,
        rest: text.slice(m[0].length)
    };
}

function isLatDir(dir) {
    return dir == null || dir === 'N' || dir === 'S';
}

function isLonDir(dir) {
    return dir == null || dir === 'E' || dir === 'W';
}

function applyLat(value, dir) {
    let lat = value;
    if (dir === 'S') lat = -Math.abs(value);
    else if (dir === 'N') lat = Math.abs(value);
    if (lat < -90 || lat > 90) return null;
    return lat;
}

function applyLon(value, dir) {
    let lon = value;
    if (dir === 'W') lon = -Math.abs(value);
    else if (dir === 'E') lon = Math.abs(value);
    if (lon < -180 || lon > 360) return null;
    if (lon > 180) lon -= 360;
    return lon;
}
