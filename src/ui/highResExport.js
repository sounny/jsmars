/**
 * Desktop File → Export at higher resolution...
 * The desktop dialog offers the next PPD doublings and writes a JPEG.
 * This capture scales the current map view. It does not refetch a new mosaic.
 */

import { ExportTool } from '../features/export/ExportTool.js';

export const HIGH_RES_EXPORT_LABEL = 'Export at higher resolution...';
export const HIGH_RES_MAX_EDGE = 4096;

/**
 * Desktop zoom steps: 1, 2, 4, ... through 2^(maxLog2-1).
 * @param {number} [maxLog2]
 * @returns {number[]}
 */
export function zoomFactorList(maxLog2 = 16) {
  const count = Math.max(0, Math.floor(Number(maxLog2) || 0));
  const list = [];
  for (let i = 0; i < count; i += 1) list.push(1 << i);
  return list;
}

/**
 * Snap a measured pixels-per-degree value to the nearest desktop step.
 * @param {number} ppd
 * @param {number[]} zoomFactors
 * @returns {number}
 */
export function nearestZoomPpd(ppd, zoomFactors) {
  const value = Number(ppd);
  if (!zoomFactors?.length) return 1;
  if (!Number.isFinite(value) || value <= 0) return zoomFactors[0];
  let best = zoomFactors[0];
  let bestDist = Infinity;
  for (const factor of zoomFactors) {
    const dist = Math.abs(Math.log2(value) - Math.log2(factor));
    if (dist < bestDist) {
      best = factor;
      bestDist = dist;
    }
  }
  return best;
}

/**
 * The next one, two, or three PPD doublings, matching ZoomManager.getExportZoomFactors.
 * @param {number} currentPpd
 * @param {number[]} zoomFactors
 * @returns {number[]}
 */
export function exportZoomFactors(currentPpd, zoomFactors) {
  const index = zoomFactors.indexOf(currentPpd);
  if (index < 0) return [];
  const count = Math.min(3, zoomFactors.length - index - 1);
  const options = [];
  for (let i = 0; i < count; i += 1) options.push(currentPpd * (2 ** (i + 1)));
  return options;
}

/**
 * Pixels per degree across a view.
 * @param {number} widthPx
 * @param {number} west
 * @param {number} east
 * @returns {number|null}
 */
export function estimatePpd(widthPx, west, east) {
  const span = Math.abs(Number(east) - Number(west));
  const width = Number(widthPx);
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(span) || span <= 0) return null;
  return width / span;
}

/**
 * JPEG scale for a PPD choice. The long edge stays within maxEdge.
 * @returns {{scale: number, capped: boolean}}
 */
export function captureScale(currentPpd, selectedPpd, viewWidth, viewHeight, maxEdge = HIGH_RES_MAX_EDGE) {
  const current = Number(currentPpd);
  const selected = Number(selectedPpd);
  const ratio = current > 0 && selected > 0 ? selected / current : 1;
  const longEdge = Math.max(Number(viewWidth) || 0, Number(viewHeight) || 0);
  if (!longEdge || longEdge * ratio <= maxEdge) return { scale: ratio, capped: false };
  return { scale: maxEdge / longEdge, capped: true };
}

/**
 * @param {string} name
 * @returns {string}
 */
export function ensureJpegName(name) {
  const trimmed = String(name || '').trim();
  if (!trimmed) return '';
  return /\.jpe?g$/i.test(trimmed) ? trimmed : `${trimmed}.jpg`;
}

/**
 * @param {string} filename
 * @returns {boolean}
 */
export function canExport(filename) {
  return /\.jpe?g$/i.test(String(filename || ''));
}

function currentViewPpd(map) {
  const size = map.getSize();
  const bounds = map.getBounds();
  let span = bounds.getEast() - bounds.getWest();
  if (span <= 0) span += 360;
  const estimated = estimatePpd(size.x, 0, span);
  return nearestZoomPpd(estimated, zoomFactorList());
}

async function writeJpeg(map, filename, scale) {
  const tool = new ExportTool(map);
  await tool._ensureHtml2Canvas();
  const canvas = await globalThis.html2canvas(map.getContainer(), tool._captureOptions(scale, '#000'));
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  if (!blob) throw new Error('The JPEG could not be created.');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installHighResExport(map) {
  if (!map || map._jsmarsHighResExport || typeof document === 'undefined') return null;
  if (document.getElementById('high-res-export')) return null;
  const anchor = document.getElementById('export-jpeg-btn');
  const host = anchor?.parentElement;
  if (!host) return null;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'high-res-export';
  button.className = 'tool-btn';
  button.textContent = HIGH_RES_EXPORT_LABEL;
  button.title = 'Export a JPEG at the next pixels-per-degree steps';
  button.setAttribute('aria-label', HIGH_RES_EXPORT_LABEL);
  button.style.cssText = 'min-width:44px;min-height:44px;';
  host.appendChild(button);

  let backdrop = null;

  function close() {
    backdrop?.remove();
    backdrop = null;
    button.focus();
  }

  function open() {
    if (backdrop) return;
    const factors = zoomFactorList();
    const current = currentViewPpd(map);
    const options = exportZoomFactors(current, factors);
    const size = map.getSize();

    backdrop = document.createElement('div');
    backdrop.id = 'high-res-backdrop';
    backdrop.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:4500;display:flex;align-items:center;justify-content:center;padding:16px;';

    const dialog = document.createElement('div');
    dialog.id = 'high-res-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'high-res-title');
    dialog.dataset.currentPpd = String(current);
    dialog.style.cssText = 'width:min(460px,100%);background:#111827;color:#e5e7eb;border:1px solid #334155;border-radius:8px;padding:16px;box-shadow:0 12px 40px rgba(0,0,0,.45);';

    const title = document.createElement('h2');
    title.id = 'high-res-title';
    title.textContent = 'High Resolution JPEG Export';
    title.style.margin = '0 0 8px';

    const prompt = document.createElement('p');
    prompt.textContent = 'What resolution do you wish to export at?';
    prompt.style.margin = '0 0 8px';

    const ppdLabel = document.createElement('label');
    ppdLabel.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;';
    ppdLabel.appendChild(document.createTextNode('PPD'));
    const ppdSelect = document.createElement('select');
    ppdSelect.id = 'high-res-ppd';
    ppdSelect.style.cssText = 'min-height:44px;min-width:120px;';
    for (const ppd of options) {
      const option = document.createElement('option');
      option.value = String(ppd);
      option.textContent = `${ppd} PPD`;
      ppdSelect.appendChild(option);
    }
    ppdLabel.appendChild(ppdSelect);

    const scaleLabel = document.createElement('label');
    scaleLabel.style.cssText = 'display:flex;align-items:center;gap:8px;min-height:44px;';
    const scaleBox = document.createElement('input');
    scaleBox.type = 'checkbox';
    scaleBox.id = 'high-res-scale';
    scaleBox.checked = true;
    const scaleText = document.createElement('span');
    scaleText.textContent = 'Scale shape widths and labels as resolution increases';
    scaleLabel.append(scaleBox, scaleText);

    const fileLabel = document.createElement('label');
    fileLabel.style.cssText = 'display:flex;flex-direction:column;gap:4px;margin:8px 0;';
    fileLabel.appendChild(document.createTextNode('File name'));
    const fileInput = document.createElement('input');
    fileInput.type = 'text';
    fileInput.id = 'high-res-filename';
    fileInput.placeholder = 'jsmars-highres.jpg';
    fileInput.setAttribute('aria-label', 'File name');
    fileInput.style.cssText = 'min-height:44px;padding:8px;';
    fileLabel.appendChild(fileInput);

    const note = document.createElement('p');
    note.id = 'high-res-note';
    note.style.margin = '0 0 8px';
    note.textContent = options.length
      ? 'Checked exports at the selected PPD, so shapes and labels grow with the image. Unchecked keeps this JPEG at the current view size. The capture uses the map on screen.'
      : 'This view is already at the highest export step.';

    const status = document.createElement('p');
    status.id = 'high-res-status';
    status.setAttribute('role', 'status');
    status.style.margin = '0 0 12px';

    const ok = document.createElement('button');
    ok.type = 'button';
    ok.id = 'high-res-ok';
    ok.className = 'tool-btn';
    ok.textContent = 'OK';
    ok.disabled = true;
    ok.style.cssText = 'min-width:44px;min-height:44px;margin:0 8px 0 0;';

    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.id = 'high-res-cancel';
    cancel.className = 'tool-btn';
    cancel.textContent = 'Cancel';
    cancel.style.cssText = 'min-width:44px;min-height:44px;';
    cancel.addEventListener('click', close);

    function refreshOk() {
      ok.disabled = !options.length || !fileInput.value.trim();
    }
    fileInput.addEventListener('input', refreshOk);

    ok.addEventListener('click', async () => {
      const filename = ensureJpegName(fileInput.value);
      if (!canExport(filename) || !options.length) return;
      fileInput.value = filename;
      const selected = Number(ppdSelect.value);
      const sized = scaleBox.checked
        ? captureScale(current, selected, size.x, size.y)
        : { scale: 1, capped: false };
      ok.disabled = true;
      status.dataset.scale = String(sized.scale);
      status.textContent = 'Exporting…';
      try {
        await writeJpeg(map, filename, sized.scale);
        const capped = sized.capped ? ' Export size was limited to a 4096 pixel edge.' : '';
        status.textContent = `Export successful.${capped}`;
      } catch (error) {
        status.textContent = 'Export failed. This may be due to CORS restrictions on tile layers.';
        status.dataset.error = error?.message || 'failed';
      }
      refreshOk();
    });

    const actions = document.createElement('div');
    actions.append(ok, cancel);
    dialog.append(title, prompt, ppdLabel, scaleLabel, fileLabel, note, status, actions);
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
    fileInput.focus();
  }

  button.addEventListener('click', open);
  map._jsmarsHighResExport = true;
  return {
    detach() {
      close();
      button.remove();
      delete map._jsmarsHighResExport;
    }
  };
}

/**
 * Queue the command until startup has created the map.
 * No-op on pages that are not the map app.
 */
export function scheduleHighResExport() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => {
    const map = globalThis.window?.jmars?.map;
    if (map) installHighResExport(map);
  };
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
}
