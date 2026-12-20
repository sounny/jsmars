/**
 * Desktop View → Memory Meter.
 * The bar shows used JavaScript heap as a percent of the heap limit, which
 * is the browser equivalent of used memory over max heap. It stays hidden
 * until turned on. Click runs a garbage collection only when the page
 * exposes gc(); otherwise the click refreshes the reading.
 */

export const MEMORY_METER_LABEL = 'Memory Meter';
export const MEMORY_METER_STORAGE_KEY = 'jsmars.memoryMeter';
export const MEMORY_METER_UNAVAILABLE = 'Heap size is not exposed by this browser.';

/**
 * @param {{usedJSHeapSize?: number, jsHeapSizeLimit?: number}|null|undefined} memory
 * @param {boolean} gcAvailable
 * @returns {{available: boolean, percent: number, limitMb: number, tooltip: string}}
 */
export function memoryMeterSample(memory, gcAvailable) {
  const used = memory?.usedJSHeapSize;
  const limit = memory?.jsHeapSizeLimit;
  if (!Number.isFinite(used) || !Number.isFinite(limit) || limit <= 0) {
    return { available: false, percent: 0, limitMb: 0, tooltip: MEMORY_METER_UNAVAILABLE };
  }
  const percent = Math.max(0, Math.min(100, Math.round((100 * used) / limit)));
  const limitMb = Math.round(limit / 1024 / 1024);
  const tooltip = gcAvailable
    ? `Memory: ${percent}% of ${limitMb} MB used, click to clean`
    : `Memory: ${percent}% of ${limitMb} MB used. This browser does not expose a garbage collector.`;
  return { available: true, percent, limitMb, tooltip };
}

/**
 * @returns {boolean} true when a collector was invoked
 */
export function cleanMemory() {
  if (typeof globalThis.gc === 'function') {
    globalThis.gc();
    return true;
  }
  return false;
}

function readEnabled() {
  try {
    return globalThis.localStorage?.getItem(MEMORY_METER_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeEnabled(enabled) {
  try {
    globalThis.localStorage?.setItem(MEMORY_METER_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    /* private mode or a blocked store */
  }
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installMemoryMeter(map) {
  if (!map || map._jsmarsMemoryMeter || typeof document === 'undefined') return null;
  const options = document.querySelector('.map-options-container');
  const statusBar = document.getElementById('status-bar');
  if (!options || !statusBar || document.getElementById('memory-meter-btn')) return null;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'memory-meter-btn';
  button.className = 'tool-btn';
  button.textContent = MEMORY_METER_LABEL;
  button.title = 'Show or hide the memory meter on the status bar';
  button.setAttribute('aria-label', MEMORY_METER_LABEL);
  button.setAttribute('aria-pressed', 'false');
  button.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;margin-top:8px;padding:0 12px;';

  const meter = document.createElement('button');
  meter.type = 'button';
  meter.id = 'memory-meter';
  meter.setAttribute('role', 'progressbar');
  meter.setAttribute('aria-valuemin', '0');
  meter.setAttribute('aria-valuemax', '100');
  meter.setAttribute('aria-valuenow', '0');
  meter.setAttribute('aria-label', MEMORY_METER_LABEL);
  meter.hidden = true;
  meter.style.cssText = 'display:none;flex:0 0 150px;width:150px;height:16px;padding:0;border:1px solid #334155;border-radius:3px;background:#0f172a;overflow:hidden;cursor:pointer;';

  const fill = document.createElement('span');
  fill.id = 'memory-meter-fill';
  fill.style.cssText = 'display:block;height:100%;width:0%;background:#38bdf8;';
  meter.appendChild(fill);

  let timer = null;

  function paint() {
    const sample = memoryMeterSample(globalThis.performance?.memory, typeof globalThis.gc === 'function');
    meter.setAttribute('aria-valuenow', String(sample.percent));
    meter.title = sample.tooltip;
    meter.dataset.available = sample.available ? '1' : '0';
    meter.dataset.limitMb = String(sample.limitMb);
    fill.style.width = `${sample.percent}%`;
  }

  function stop() {
    if (timer != null) {
      clearInterval(timer);
      timer = null;
    }
  }

  function setVisible(enabled) {
    button.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    meter.hidden = !enabled;
    meter.style.display = enabled ? 'block' : 'none';
    stop();
    if (enabled) {
      paint();
      timer = setInterval(paint, 1000);
    }
  }

  button.addEventListener('click', () => {
    const next = button.getAttribute('aria-pressed') !== 'true';
    writeEnabled(next);
    setVisible(next);
  });
  meter.addEventListener('click', () => {
    cleanMemory();
    paint();
  });

  options.appendChild(button);
  statusBar.appendChild(meter);
  setVisible(readEnabled());
  map._jsmarsMemoryMeter = true;

  return {
    detach() {
      stop();
      button.remove();
      meter.remove();
      delete map._jsmarsMemoryMeter;
    }
  };
}

/**
 * Queue the meter until startup has created the map.
 * No-op on pages that are not the map app.
 */
export function scheduleMemoryMeter() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installMemoryMeter(map);
  }, 0);
}
