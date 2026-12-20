/**
 * Desktop Options → Installer Settings → Memory Settings.
 * The desktop app writes -Xmx and -Xss into jmars.vmoptions. A browser
 * cannot apply those flags, so this dialog shows the real page heap and
 * remembers the same choices in this profile.
 */

export const MEMORY_SETTINGS_LABEL = 'Memory Settings';
export const MEMORY_SETTINGS_KEY = 'jsmars.memorySettings';

/**
 * Heap sizes from the desktop dialog. Gigabyte steps stop before the
 * reported total memory, using the same 1000 MB stride.
 * @param {number|null} totalMegabytes
 * @returns {string[]}
 */
export function heapChoices(totalMegabytes) {
  const options = ['512m', '768m'];
  const total = Number(totalMegabytes);
  if (Number.isFinite(total) && total > 0) {
    for (let x = 1; x * 1000 < total; x += 1) options.push(`${x}G`);
  } else {
    for (let x = 1; x <= 8; x += 1) options.push(`${x}G`);
  }
  return options;
}

/**
 * Stack sizes from 384k up to, but not including, 2048k in 32k steps.
 * @returns {string[]}
 */
export function stackChoices() {
  const options = [];
  for (let x = 384; x < 2048; x += 32) options.push(`${x}k`);
  return options;
}

/**
 * @param {string[]} options
 * @returns {string}
 */
export function defaultHeap(options) {
  if (options.includes('2G')) return '2G';
  return options[options.length - 1];
}

/**
 * @param {string} label
 * @returns {number|null} megabytes
 */
export function parseHeapMegabytes(label) {
  const match = /^(\d+)(m|G)$/.exec(String(label || ''));
  if (!match) return null;
  const value = Number(match[1]);
  return match[2] === 'G' ? value * 1024 : value;
}

/**
 * @param {number} usedBytes
 * @param {number} limitBytes
 * @returns {number|null}
 */
export function usagePercent(usedBytes, limitBytes) {
  if (!Number.isFinite(usedBytes) || !Number.isFinite(limitBytes) || limitBytes <= 0) return null;
  return Math.round((100 * usedBytes) / limitBytes);
}

/**
 * @param {number|null} deviceMemoryGb
 * @returns {string}
 */
export function totalMemoryLine(deviceMemoryGb) {
  if (!Number.isFinite(deviceMemoryGb)) return 'Your browser does not report total memory.';
  return `You currently have ${Math.round(deviceMemoryGb * 1024)} MB total memory available.`;
}

/**
 * @param {number|null} limitBytes
 * @returns {string}
 */
export function heapLimitLine(limitBytes) {
  if (!Number.isFinite(limitBytes)) return 'This page does not report a JavaScript heap limit.';
  return `This page is able to use ${Math.round(limitBytes / 1024 / 1024)} MB.`;
}

/**
 * @param {number|null} usedBytes
 * @param {number|null} limitBytes
 * @returns {string}
 */
export function usageLine(usedBytes, limitBytes) {
  const percent = usagePercent(usedBytes, limitBytes);
  if (percent == null) return 'This page does not report how much of the heap is in use.';
  return `This page is currently using ${percent}% of ${Math.round(limitBytes / 1024 / 1024)} MB.`;
}

export function readBrowserMemory(nav = globalThis.navigator, perf = globalThis.performance) {
  const deviceGb = Number(nav?.deviceMemory);
  const mem = perf?.memory;
  return {
    deviceMemoryGb: Number.isFinite(deviceGb) ? deviceGb : null,
    usedBytes: Number.isFinite(mem?.usedJSHeapSize) ? mem.usedJSHeapSize : null,
    limitBytes: Number.isFinite(mem?.jsHeapSizeLimit) ? mem.jsHeapSizeLimit : null
  };
}

function readSaved() {
  try {
    const raw = globalThis.localStorage?.getItem(MEMORY_SETTINGS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeSaved(settings) {
  try {
    globalThis.localStorage?.setItem(MEMORY_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* private mode or a blocked store */
  }
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installMemorySettings(map) {
  if (!map || map._jsmarsMemorySettings || typeof document === 'undefined') return null;
  if (document.getElementById('memory-settings-open')) return null;
  const host = document.querySelector('.map-options-container');
  if (!host) return null;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'memory-settings-open';
  button.className = 'tool-btn';
  button.textContent = MEMORY_SETTINGS_LABEL;
  button.title = 'View the page heap and remember a desktop-style -Xmx and -Xss choice';
  button.setAttribute('aria-label', MEMORY_SETTINGS_LABEL);
  button.style.cssText = 'min-width:44px;min-height:44px;margin:8px;';
  host.insertBefore(button, host.firstChild);

  let backdrop = null;

  function close() {
    backdrop?.remove();
    backdrop = null;
    button.focus();
  }

  function fillSelect(select, values, selected) {
    for (const value of values) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      select.appendChild(option);
    }
    select.value = selected;
  }

  function open() {
    if (backdrop) return;
    const memory = readBrowserMemory();
    const totalMb = Number.isFinite(memory.deviceMemoryGb) ? memory.deviceMemoryGb * 1024 : null;
    const heaps = heapChoices(totalMb);
    const stacks = stackChoices();
    const saved = readSaved();
    const heap = heaps.includes(saved?.heap) ? saved.heap : defaultHeap(heaps);
    const stack = stacks.includes(saved?.stack) ? saved.stack : '384k';

    backdrop = document.createElement('div');
    backdrop.id = 'memory-settings-backdrop';
    backdrop.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:4500;display:flex;align-items:center;justify-content:center;padding:16px;';

    const dialog = document.createElement('div');
    dialog.id = 'memory-settings-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'memory-settings-title');
    dialog.style.cssText = 'width:min(460px,100%);background:#111827;color:#e5e7eb;border:1px solid #334155;border-radius:8px;padding:16px;box-shadow:0 12px 40px rgba(0,0,0,.45);';

    const title = document.createElement('h2');
    title.id = 'memory-settings-title';
    title.textContent = 'JMARS Memory Settings';
    title.style.margin = '0 0 8px';

    const lines = document.createElement('div');
    for (const text of [totalMemoryLine(memory.deviceMemoryGb), heapLimitLine(memory.limitBytes), usageLine(memory.usedBytes, memory.limitBytes)]) {
      const p = document.createElement('p');
      p.style.margin = '0 0 6px';
      p.textContent = text;
      lines.appendChild(p);
    }

    const prompt = document.createElement('p');
    prompt.textContent = 'Select memory options for JSMARS:';
    prompt.style.margin = '12px 0 8px';

    const heapLabel = document.createElement('label');
    heapLabel.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;';
    heapLabel.appendChild(document.createTextNode('Maximum heap size (-Xmx)'));
    const heapSelect = document.createElement('select');
    heapSelect.id = 'memory-settings-heap';
    heapSelect.style.cssText = 'min-height:44px;min-width:88px;';
    fillSelect(heapSelect, heaps, heap);
    heapLabel.appendChild(heapSelect);

    const stackLabel = document.createElement('label');
    stackLabel.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;';
    stackLabel.appendChild(document.createTextNode('Java stack size (-Xss)'));
    const stackSelect = document.createElement('select');
    stackSelect.id = 'memory-settings-stack';
    stackSelect.style.cssText = 'min-height:44px;min-width:88px;';
    fillSelect(stackSelect, stacks, stack);
    stackLabel.appendChild(stackSelect);

    const note = document.createElement('p');
    note.id = 'memory-settings-note';
    note.textContent = 'A browser does not apply -Xmx or -Xss. JSMARS remembers this choice in the browser profile. The heap limit above stays the one the browser reports.';
    note.style.margin = '12px 0';

    const status = document.createElement('p');
    status.id = 'memory-settings-status';
    status.setAttribute('role', 'status');
    status.style.margin = '0 0 12px';
    status.textContent = saved ? `Saved for this browser profile: -Xmx${saved.heap} -Xss${saved.stack}.` : '';

    const save = document.createElement('button');
    save.type = 'button';
    save.id = 'memory-settings-save';
    save.className = 'tool-btn';
    save.textContent = 'SAVE';
    save.style.cssText = 'min-width:44px;min-height:44px;margin:0 8px 0 0;';
    save.addEventListener('click', () => {
      const next = { heap: heapSelect.value, stack: stackSelect.value };
      writeSaved(next);
      button.dataset.heap = next.heap;
      button.dataset.stack = next.stack;
      close();
    });

    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.id = 'memory-settings-cancel';
    cancel.className = 'tool-btn';
    cancel.textContent = 'CANCEL';
    cancel.style.cssText = 'min-width:44px;min-height:44px;';
    cancel.addEventListener('click', close);

    const actions = document.createElement('div');
    actions.append(save, cancel);
    dialog.append(title, lines, prompt, heapLabel, stackLabel, note, status, actions);
    backdrop.appendChild(dialog);
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) close();
    });
    dialog.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      }
    });
    document.body.appendChild(backdrop);
    cancel.focus();
  }

  const existing = readSaved();
  if (existing?.heap && existing?.stack) {
    button.dataset.heap = existing.heap;
    button.dataset.stack = existing.stack;
  }
  button.addEventListener('click', open);
  map._jsmarsMemorySettings = true;
  return {
    detach() {
      close();
      button.remove();
      delete map._jsmarsMemorySettings;
    }
  };
}

/**
 * Queue the command until startup has created the map.
 * No-op on pages that are not the map app.
 */
export function scheduleMemorySettings() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => {
    const map = globalThis.window?.jmars?.map;
    if (map) installMemorySettings(map);
  };
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
}
