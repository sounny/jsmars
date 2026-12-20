/**
 * Desktop File → Save Session As...
 * Asks for a file name and downloads the same session JSON as Save Session.
 * A name already used in this browser asks before it is replaced.
 */

import { SessionManager } from './SessionManager.js';

export const SAVE_SESSION_AS_LABEL = 'Save Session As...';
export const SESSION_NAMES_KEY = 'jsmars.sessionFileNames';

/**
 * @param {string} name
 * @returns {string}
 */
export function ensureSessionName(name) {
  const trimmed = String(name || '').trim().replace(/[\\/]/g, '');
  if (!trimmed) return '';
  return /\.json$/i.test(trimmed) ? trimmed : `${trimmed}.json`;
}

/**
 * @param {string} name
 * @param {string[]} previousNames
 * @returns {boolean}
 */
export function shouldConfirmReplace(name, previousNames) {
  const next = ensureSessionName(name);
  return Boolean(next) && Array.isArray(previousNames) && previousNames.includes(next);
}

/**
 * @param {string} name
 * @returns {string}
 */
export function replaceMessage(name) {
  return `A session named ${ensureSessionName(name)} was already saved from this browser. Replace it?`;
}

let pendingName = null;
let patched = false;

function patchDownload() {
  if (patched) return;
  const original = SessionManager.prototype.downloadFile;
  SessionManager.prototype.downloadFile = function downloadFile(filename, content) {
    const name = pendingName || filename;
    pendingName = null;
    return original.call(this, name, content);
  };
  patched = true;
}

function readNames() {
  try {
    const raw = globalThis.localStorage?.getItem(SESSION_NAMES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((name) => typeof name === 'string') : [];
  } catch {
    return [];
  }
}

function rememberName(name) {
  const names = readNames().filter((item) => item !== name);
  names.push(name);
  try {
    globalThis.localStorage?.setItem(SESSION_NAMES_KEY, JSON.stringify(names));
  } catch {
    /* private mode or a blocked store */
  }
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installSaveSessionAs(map) {
  if (!map || map._jsmarsSaveSessionAs || typeof document === 'undefined') return null;
  if (document.getElementById('save-session-as')) return null;
  const saveButton = document.getElementById('session-save-btn');
  if (!saveButton) return null;
  patchDownload();

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'save-session-as';
  button.className = 'tool-btn';
  button.textContent = SAVE_SESSION_AS_LABEL;
  button.title = 'Download the current session under a file name you choose';
  button.setAttribute('aria-label', SAVE_SESSION_AS_LABEL);
  button.style.cssText = 'min-width:44px;min-height:44px;margin-top:8px;';
  saveButton.insertAdjacentElement('afterend', button);

  const current = document.createElement('p');
  current.id = 'save-session-as-current';
  current.setAttribute('role', 'status');
  current.style.cssText = 'margin:6px 0 0;font-size:12px;';
  button.insertAdjacentElement('afterend', current);

  let backdrop = null;

  function close() {
    backdrop?.remove();
    backdrop = null;
    button.focus();
  }

  function showCurrent(name) {
    current.textContent = name ? `Current session file: ${name}` : '';
    button.dataset.filename = name || '';
  }

  function open() {
    if (backdrop) return;
    backdrop = document.createElement('div');
    backdrop.id = 'save-session-as-backdrop';
    backdrop.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:4500;display:flex;align-items:center;justify-content:center;padding:16px;';

    const dialog = document.createElement('div');
    dialog.id = 'save-session-as-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'save-session-as-title');
    dialog.style.cssText = 'width:min(440px,100%);background:#111827;color:#e5e7eb;border:1px solid #334155;border-radius:8px;padding:16px;box-shadow:0 12px 40px rgba(0,0,0,.45);';

    const title = document.createElement('h2');
    title.id = 'save-session-as-title';
    title.textContent = 'Save Session As';
    title.style.margin = '0 0 8px';

    const label = document.createElement('label');
    label.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
    label.appendChild(document.createTextNode('File name'));
    const input = document.createElement('input');
    input.type = 'text';
    input.id = 'save-session-as-filename';
    input.placeholder = 'gale-crater.json';
    input.setAttribute('aria-label', 'File name');
    input.style.cssText = 'min-height:44px;padding:8px;';
    label.appendChild(input);

    const note = document.createElement('p');
    note.id = 'save-session-as-note';
    note.style.margin = '8px 0';
    note.textContent = 'The session downloads in this browser. A name you have already used asks before it is replaced.';

    const ok = document.createElement('button');
    ok.type = 'button';
    ok.id = 'save-session-as-ok';
    ok.className = 'tool-btn';
    ok.textContent = 'Save';
    ok.disabled = true;
    ok.style.cssText = 'min-width:44px;min-height:44px;margin:0 8px 0 0;';

    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.id = 'save-session-as-cancel';
    cancel.className = 'tool-btn';
    cancel.textContent = 'Cancel';
    cancel.style.cssText = 'min-width:44px;min-height:44px;';
    cancel.addEventListener('click', close);

    input.addEventListener('input', () => {
      ok.disabled = !input.value.trim();
    });

    ok.addEventListener('click', () => {
      const filename = ensureSessionName(input.value);
      if (!filename) return;
      if (shouldConfirmReplace(filename, readNames())) {
        const accepted = globalThis.confirm(replaceMessage(filename));
        if (!accepted) return;
      }
      pendingName = filename;
      saveButton.click();
      if (pendingName) pendingName = null;
      rememberName(filename);
      showCurrent(filename);
      close();
    });

    const actions = document.createElement('div');
    actions.style.marginTop = '12px';
    actions.append(ok, cancel);
    dialog.append(title, label, note, actions);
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
    input.focus();
  }

  button.addEventListener('click', open);
  map._jsmarsSaveSessionAs = true;
  return {
    detach() {
      close();
      button.remove();
      current.remove();
      delete map._jsmarsSaveSessionAs;
    }
  };
}

/**
 * Queue the command until startup has created the map.
 * No-op on pages that are not the map app.
 */
export function scheduleSaveSessionAs() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => {
    const map = globalThis.window?.jmars?.map;
    if (map) installSaveSessionAs(map);
  };
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
}
