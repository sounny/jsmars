/**
 * Desktop Layer Manager can show a map tooltip for a layer.
 * Show Tooltip starts on. Hovering the map names the selected visible
 * layer and, when that layer can be queried, adds the point value.
 */

import { jmarsState } from '../jmars-state.js';
import { EVENTS } from '../constants.js';
import { JMARSWMS } from '../jmars-wms.js';

export const TOOLTIP_STORAGE_KEY = 'jsmars.layerShowTooltip';
export const TOOLTIP_QUERY_DELAY_MS = 350;

/**
 * @param {Storage|null|undefined} storage
 * @returns {Record<string, boolean>}
 */
export function readTooltipFlags(storage) {
  if (!storage) return {};
  try {
    const raw = storage.getItem(TOOLTIP_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const flags = {};
    Object.keys(parsed).forEach((id) => {
      if (typeof parsed[id] === 'boolean') flags[id] = parsed[id];
    });
    return flags;
  } catch (err) {
    return {};
  }
}

/**
 * Missing entries stay on, matching the desktop default.
 * @param {Record<string, boolean>} flags
 * @param {string} layerId
 * @returns {boolean}
 */
export function tooltipEnabled(flags, layerId) {
  if (!layerId) return false;
  if (!flags || typeof flags !== 'object') return true;
  return flags[layerId] !== false;
}

/**
 * @param {Storage|null|undefined} storage
 * @param {string} layerId
 * @param {boolean} enabled
 * @returns {Record<string, boolean>}
 */
export function writeTooltipFlag(storage, layerId, enabled) {
  const flags = readTooltipFlags(storage);
  if (!layerId) return flags;
  flags[layerId] = Boolean(enabled);
  if (storage) {
    try {
      storage.setItem(TOOLTIP_STORAGE_KEY, JSON.stringify(flags));
    } catch (err) {
      // Private mode can reject storage. The in-memory choice still applies.
    }
  }
  return flags;
}

/**
 * Turn a GetFeatureInfo document into a short plain-text value.
 * Remote markup is never inserted into the page.
 * @param {string} html
 * @returns {string}
 */
export function plainFeatureText(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 240);
}

/**
 * Prefer the selected visible layer when its tooltip is on.
 * Otherwise use the top visible layer whose tooltip is on.
 * activeLayers is stored bottom to top.
 * @param {Array<{id:string, visible?:boolean}>} activeLayers
 * @param {Record<string, boolean>} flags
 * @param {string|null} selectedId
 * @returns {{id:string, visible?:boolean}|null}
 */
export function chooseTooltipLayer(activeLayers, flags, selectedId) {
  const layers = Array.isArray(activeLayers) ? activeLayers : [];
  const usable = (layer) => Boolean(layer && layer.id && layer.visible !== false && tooltipEnabled(flags, layer.id));
  const selected = layers.find((layer) => layer && layer.id === selectedId);
  if (usable(selected)) return selected;
  for (let i = layers.length - 1; i >= 0; i -= 1) {
    if (usable(layers[i])) return layers[i];
  }
  return null;
}

/**
 * @param {number} value
 * @returns {string}
 */
function formatCoord(value) {
  return Number(value).toFixed(2);
}

/**
 * @param {{name:string, lat:number, lng:number, value?:string, pending?:boolean, queryable?:boolean}} info
 * @returns {string[]}
 */
export function tooltipLines(info) {
  const name = String(info && info.name ? info.name : 'Layer');
  const lat = Number(info && info.lat);
  const lng = Number(info && info.lng);
  const lines = [name];
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    lines.push(`${formatCoord(lat)}°, ${formatCoord(lng)}°`);
  }
  if (info && info.pending) {
    lines.push('Looking up point value…');
  } else if (info && info.value) {
    lines.push(String(info.value));
  } else if (info && info.queryable === false) {
    lines.push('No point attributes');
  } else if (info && info.queryable === true) {
    lines.push('Point value unavailable');
  }
  return lines;
}

function layerConfig(layerId) {
  const available = window.jmars && Array.isArray(window.jmars.availableLayers)
    ? window.jmars.availableLayers
    : [];
  return available.find((layer) => layer.id === layerId) || null;
}

function layerName(layerId) {
  const config = layerConfig(layerId);
  const raw = config && config.name ? config.name : layerId;
  return String(raw || 'Layer').replace(/_/g, ' ');
}

function layerIsQueryable(layerId) {
  const config = layerConfig(layerId);
  if (!config || config.type !== 'wms') return false;
  if (config.queryable === false) return false;
  return Boolean(config.url && config.options && config.options.layers);
}

function ensureStyle() {
  if (document.getElementById('layer-tooltip-style')) return;
  const style = document.createElement('style');
  style.id = 'layer-tooltip-style';
  style.textContent = [
    '.layer-tooltip-toggle{display:flex;align-items:center;gap:8px;min-height:44px;margin:4px 0 2px;padding:0 4px;color:#e4e4e7;font-size:13px;cursor:pointer;}',
    '.layer-tooltip-toggle input{width:18px;height:18px;margin:0;flex:0 0 auto;}',
    '.layer-item-container.layer-tooltip-selected{outline:1px solid #38bdf8;outline-offset:1px;}',
    '#layer-map-tooltip{position:fixed;z-index:1200;max-width:260px;padding:8px 10px;border:1px solid #3f3f46;border-radius:6px;background:#18181b;color:#f4f4f5;font-size:12px;line-height:1.35;pointer-events:none;box-shadow:0 8px 20px rgba(0,0,0,.35);}',
    '#layer-map-tooltip[hidden]{display:none;}'
  ].join('');
  document.head.appendChild(style);
}

function activeLayerItems() {
  const list = document.getElementById('layer-list');
  if (!list) return [];
  const section = list.querySelector('.layer-section');
  if (!section) return [];
  return Array.from(section.querySelectorAll('.layer-item-container'));
}

/**
 * @returns {boolean} true when the map and layer list are ready
 */
export function installLayerTooltip() {
  const map = window.jmars && window.jmars.map;
  const list = document.getElementById('layer-list');
  if (!map || !list || !list.querySelector('.layer-item-container')) return false;
  if (list.dataset.layerTooltipReady === '1') return true;
  list.dataset.layerTooltipReady = '1';

  ensureStyle();

  let flags = readTooltipFlags(window.localStorage);
  let selectedId = null;
  let hideTimer = 0;
  let queryTimer = 0;
  let querySerial = 0;
  let lastPoint = null;

  const tip = document.createElement('div');
  tip.id = 'layer-map-tooltip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.appendChild(tip);

  function currentLayers() {
    const layers = jmarsState.get('activeLayers');
    return Array.isArray(layers) ? layers : [];
  }

  function topLayerId() {
    const layers = currentLayers();
    for (let i = layers.length - 1; i >= 0; i -= 1) {
      if (layers[i] && layers[i].visible !== false) return layers[i].id;
    }
    return layers.length ? layers[layers.length - 1].id : null;
  }

  function syncControls() {
    const layers = currentLayers().slice().reverse();
    const items = activeLayerItems();
    if (!selectedId || !layers.some((layer) => layer.id === selectedId)) {
      selectedId = topLayerId();
    }
    items.forEach((item, index) => {
      const layer = layers[index];
      if (!layer) return;
      item.dataset.layerId = layer.id;
      item.classList.toggle('layer-tooltip-selected', layer.id === selectedId);
      let label = item.querySelector('.layer-tooltip-toggle');
      if (!label) {
        label = document.createElement('label');
        label.className = 'layer-tooltip-toggle';
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.className = 'layer-tooltip-checkbox';
        const text = document.createElement('span');
        text.textContent = 'Show Tooltip';
        label.appendChild(input);
        label.appendChild(text);
        label.addEventListener('click', (event) => event.stopPropagation());
        input.addEventListener('change', () => {
          flags = writeTooltipFlag(window.localStorage, layer.id, input.checked);
          selectedId = layer.id;
          syncControls();
          if (!input.checked) hideTip();
        });
        item.appendChild(label);
      }
      const input = label.querySelector('input');
      const enabled = tooltipEnabled(flags, layer.id);
      if (input && input.checked !== enabled) input.checked = enabled;
      label.title = enabled ? 'Hide the map tooltip for this layer' : 'Show the map tooltip for this layer';
      if (input) input.setAttribute('aria-label', `Show Tooltip for ${layerName(layer.id)}`);
    });
  }

  function hideTip() {
    window.clearTimeout(hideTimer);
    tip.hidden = true;
    tip.replaceChildren();
  }

  function placeTip(clientX, clientY) {
    const pad = 14;
    tip.hidden = false;
    const width = tip.offsetWidth || 180;
    const height = tip.offsetHeight || 48;
    let left = clientX + pad;
    let top = clientY + pad;
    if (left + width > window.innerWidth - 8) left = clientX - width - pad;
    if (top + height > window.innerHeight - 8) top = clientY - height - pad;
    tip.style.left = `${Math.max(8, left)}px`;
    tip.style.top = `${Math.max(8, top)}px`;
  }

  function renderTip(lines, clientX, clientY) {
    tip.replaceChildren();
    lines.forEach((line) => {
      const row = document.createElement('div');
      row.textContent = line;
      tip.appendChild(row);
    });
    placeTip(clientX, clientY);
  }

  function investigateActive() {
    return map.getContainer().style.cursor === 'help';
  }

  async function queryPoint(layerId, latlng, containerPoint, serial) {
    const config = layerConfig(layerId);
    if (!config || !layerIsQueryable(layerId)) return '';
    const size = map.getSize();
    const bounds = map.getBounds();
    const bbox = `${bounds.getSouth()},${bounds.getWest()},${bounds.getNorth()},${bounds.getEast()}`;
    const url = JMARSWMS.getFeatureInfoUrl(config.url, {
      layers: config.options.layers,
      bbox,
      width: size.x,
      height: size.y,
      x: containerPoint.x,
      y: containerPoint.y,
      crs: 'EPSG:4326',
      version: '1.3.0',
      info_format: 'text/html'
    });
    const response = await fetch(url);
    if (!response.ok) return '';
    const text = await response.text();
    if (serial !== querySerial) return '';
    if (/ServiceException|msWMSFeatureInfo|WMS server error|not offered by the service/i.test(text)) return '';
    return plainFeatureText(text);
  }

  function showForEvent(event) {
    window.clearTimeout(hideTimer);
    if (investigateActive()) {
      hideTip();
      return;
    }
    const layer = chooseTooltipLayer(currentLayers(), flags, selectedId);
    if (!layer) {
      hideTip();
      return;
    }
    const latlng = event.latlng;
    const containerPoint = event.containerPoint;
    const origin = event.originalEvent || event;
    if (!latlng || !containerPoint) {
      hideTip();
      return;
    }
    lastPoint = { latlng, containerPoint, clientX: origin.clientX, clientY: origin.clientY, layerId: layer.id };
    const queryable = layerIsQueryable(layer.id);
    renderTip(tooltipLines({
      name: layerName(layer.id),
      lat: latlng.lat,
      lng: latlng.lng,
      pending: queryable,
      queryable
    }), origin.clientX, origin.clientY);

    querySerial += 1;
    const serial = querySerial;
    window.clearTimeout(queryTimer);
    if (!queryable) return;
    queryTimer = window.setTimeout(() => {
      queryPoint(layer.id, latlng, containerPoint, serial).then((value) => {
        if (serial !== querySerial || !lastPoint || tip.hidden) return;
        renderTip(tooltipLines({
          name: layerName(layer.id),
          lat: lastPoint.latlng.lat,
          lng: lastPoint.latlng.lng,
          value,
          queryable: true
        }), lastPoint.clientX, lastPoint.clientY);
      }).catch(() => {
        if (serial !== querySerial || tip.hidden || !lastPoint) return;
        renderTip(tooltipLines({
          name: layerName(layer.id),
          lat: lastPoint.latlng.lat,
          lng: lastPoint.latlng.lng,
          queryable: true
        }), lastPoint.clientX, lastPoint.clientY);
      });
    }, TOOLTIP_QUERY_DELAY_MS);
  }

  map.on('mousemove', showForEvent);
  map.on('mouseout', () => {
    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(hideTip, 80);
  });

  list.addEventListener('click', (event) => {
    const item = event.target.closest('.layer-item-container');
    if (!item || !item.dataset.layerId) return;
    if (!item.closest('.layer-section')) return;
    selectedId = item.dataset.layerId;
    syncControls();
  });

  const observer = new MutationObserver(() => syncControls());
  observer.observe(list, { childList: true, subtree: true });
  document.addEventListener(EVENTS.LAYERS_CHANGED, () => syncControls());
  document.addEventListener(EVENTS.BODY_CHANGED, () => {
    selectedId = null;
    hideTip();
    syncControls();
  });

  syncControls();
  return true;
}

export function scheduleLayerTooltip() {
  let tries = 0;
  const tick = () => {
    if (installLayerTooltip()) return;
    tries += 1;
    if (tries < 50) window.setTimeout(tick, 200);
  };
  window.setTimeout(tick, 0);
}
