/**
 * @module jmars-wms
 * @description Utility class for interacting with WMS (Web Map Service) endpoints.
 *
 * Provides static methods to build GetCapabilities and GetFeatureInfo URLs,
 * fetch and parse WMS capabilities XML, and extract renderable layer metadata.
 *
 * All methods are static; this is effectively a namespace, not an instantiated class.
 */

import { scheduleWindowBounds } from './ui/windowBounds.js';

// This module loads during app startup, before init finishes. The timer
// runs after the map exists.
scheduleWindowBounds();

/**
 * @class JMARSWMS
 * @description Static helper for WMS service interaction.
 */
export class JMARSWMS {
  /**
   * Construct a WMS GetCapabilities request URL.
   * @param {string} baseUrl - The base WMS service URL.
   * @param {string} [version='1.3.0'] - WMS protocol version.
   * @returns {string} The fully-qualified GetCapabilities URL.
   * @throws {TypeError} If baseUrl is not a valid URL.
   */
  static getCapabilitiesUrl(baseUrl, version = '1.3.0') {
    const url = new URL(baseUrl);
    url.searchParams.set('service', 'WMS');
    url.searchParams.set('request', 'GetCapabilities');
    url.searchParams.set('version', version);
    return url.toString();
  }

  /**
   * Fetch and parse WMS capabilities from a server.
   * @param {string} baseUrl - The base WMS service URL.
   * @param {{signal?: AbortSignal}} [options] - Optional fetch options (e.g. AbortSignal).
   * @returns {Promise<Array<{name: string, title: string, abstract: string, crs: string}>>}
   *   Array of renderable layer metadata objects.
   * @throws {Error} If the fetch is aborted via AbortSignal.
   */
  static async fetchCapabilities(baseUrl, options = {}) {
    const url = this.getCapabilitiesUrl(baseUrl);
    try {
      const fetchOpts = options && options.signal ? { signal: options.signal } : undefined;
      const response = fetchOpts ? await fetch(url, fetchOpts) : await fetch(url);
      if (!response.ok) {
        throw new Error(`WMS fetch failed: ${response.statusText}`);
      }
      const xmlText = await response.text();
      return this.parseCapabilities(xmlText);
    } catch (error) {
      if (error && error.name === 'AbortError') throw error;
      console.warn('WMS capabilities fetch notice:', error.message || error);
      return [];
    }
  }

  /**
   * Parse WMS capabilities XML and extract renderable layers.
   *
   * In the WMS spec, layers with a `<Name>` element are renderable;
   * those without are merely organizational folders. This method
   * iterates only direct children of each `<Layer>` to avoid picking
   * up nested child element values by mistake.
   *
   * @param {string} xmlText - Raw XML string from GetCapabilities.
   * @returns {Array<{name: string, title: string, abstract: string, crs: string}>}
   *   Array of layer metadata objects.
   */
  static parseCapabilities(xmlText) {
    if (!xmlText || typeof xmlText !== 'string') return [];
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlText, 'text/xml');

    // Check for XML parse errors (DOMParser returns a <parsererror> element on failure)
    const parseError = xmlDoc.querySelector('parsererror');
    if (parseError) {
      console.warn('WMS capabilities XML parse notice:', parseError.textContent);
      return [];
    }

    const WEB_MERCATOR_ONLY_CRS = new Set([
      'EPSG:3857',
      'EPSG:900913',
      'EPSG:102100',
      'EPSG:102113'
    ]);

    const allLayers = Array.from(xmlDoc.getElementsByTagName('Layer'));
    const validLayers = [];

    allLayers.forEach(node => {
      // Iterate direct children only to extract Name, Title, Abstract
      // (getElementsByTagName would search descendants and find nested layers' values)
      let name = '';
      let title = '';
      let abstract = '';

      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        // Strip namespace prefix if present (e.g., 'wms:Name' becomes 'Name')
        const nodeName = child.nodeName.split(':').pop();
        if (nodeName === 'Name') name = child.textContent;
        if (nodeName === 'Title') title = child.textContent;
        if (nodeName === 'Abstract') abstract = child.textContent;
      }

      // Collect supported CRS/SRS codes from this Layer and any ancestor Layer nodes
      const crsCodes = new Set();
      let cur = node;
      while (cur && cur.nodeName && cur.nodeName.split(':').pop() === 'Layer') {
        for (let j = 0; j < cur.children.length; j++) {
          const cNode = cur.children[j];
          const cTag = cNode.nodeName.split(':').pop();
          if (cTag === 'CRS' || cTag === 'SRS') {
            const val = (cNode.textContent || '').trim().toUpperCase();
            if (val) crsCodes.add(val);
          }
        }
        cur = cur.parentElement;
      }

      // JSMARS's 2D map operates in L.CRS.EPSG4326 (equirectangular lon/lat).
      // Exclude Web-Mercator-only layers (e.g. EOX `*_3857` variants) that return HTTP 400
      // when queried with SRS/CRS=EPSG:4326.
      const isWebMercatorOnly =
        crsCodes.size > 0 && Array.from(crsCodes).every(code => WEB_MERCATOR_ONLY_CRS.has(code));
      if (isWebMercatorOnly) {
        return;
      }

      // Only include layers that have both a Name (renderable) and Title (display label).
      // WMS defaults queryable to 0 when the attribute is absent, including the
      // root container layer that MapServer names but will not identify.
      if (name && title) {
        validLayers.push({
          name,
          title,
          abstract,
          crs: 'EPSG:4326',
          queryable: node.getAttribute('queryable') === '1'
        });
      }
    });

    return validLayers;
  }

  /**
   * Construct a WMS GetFeatureInfo request URL.
   *
   * Handles differences between WMS 1.1.1 (uses SRS, x, y) and
   * WMS 1.3.0 (uses CRS, i, j).
   *
   * @param {string} baseUrl - Base WMS service URL.
   * @param {Object} params - Request parameters.
   * @param {string} params.layers - Comma-separated layer names.
   * @param {string} [params.query_layers] - Layers to query (defaults to params.layers).
   * @param {string} params.bbox - Bounding box string.
   * @param {number} params.width - Map width in pixels.
   * @param {number} params.height - Map height in pixels.
   * @param {number} params.x - Click position X (pixel).
   * @param {number} params.y - Click position Y (pixel).
   * @param {string} [params.crs='EPSG:4326'] - Coordinate reference system.
   * @param {string} [params.version='1.3.0'] - WMS version.
   * @param {string} [params.info_format='text/html'] - Response format.
   * @returns {string} The fully-qualified GetFeatureInfo URL.
   */
  static getFeatureInfoUrl(baseUrl, params) {
    const version = params.version || '1.3.0';
    const url = new URL(baseUrl);

    // Base WMS params
    url.searchParams.set('service', 'WMS');
    url.searchParams.set('version', version);
    url.searchParams.set('request', 'GetFeatureInfo');

    // Layers
    url.searchParams.set('layers', params.layers);
    url.searchParams.set('query_layers', params.query_layers || params.layers);

    // Spatial extent
    url.searchParams.set('bbox', params.bbox);
    url.searchParams.set('width', params.width);
    url.searchParams.set('height', params.height);

    // CRS vs SRS depends on WMS version
    url.searchParams.set(version === '1.3.0' ? 'crs' : 'srs', params.crs || 'EPSG:4326');

    // Click point: WMS 1.3.0 uses i/j, older versions use x/y
    if (version === '1.3.0') {
      url.searchParams.set('i', Math.round(params.x));
      url.searchParams.set('j', Math.round(params.y));
    } else {
      url.searchParams.set('x', Math.round(params.x));
      url.searchParams.set('y', Math.round(params.y));
    }

    // Response format
    url.searchParams.set('info_format', params.info_format || 'text/html');
    url.searchParams.set('styles', '');

    return url.toString();
  }
}

// Loaded with the map app. The dynamic import keeps this append clear of
// the other open edits earlier in this file.
if (typeof document !== 'undefined' && document.getElementById('map')) {
  import('./ui/gridMinorLabels.js').then((mod) => mod.scheduleGridMinorLabels());
}
