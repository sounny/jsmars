/**
 * Desktop Options → Set Default Web Browser.
 * The desktop dialog stores a program command with a %URL% placeholder.
 * A web page cannot start another program, so this stores where links
 * open: a new tab, or this tab.
 */

export const BROWSER_PREF_TITLE = 'Webbrowser Preference';
export const BROWSER_PREF_LABEL = 'Set Default Web Browser';
export const BROWSER_PREF_NOTE = 'JSMARS opens links in this browser. A web page cannot start another program, so the desktop %URL% command is not used.';
export const BROWSER_PREF_STORAGE_KEY = 'jsmars.webBrowser';
export const BROWSER_NEW_TAB = 'new-tab';
export const BROWSER_THIS_TAB = 'this-tab';

/**
 * @param {string} value
 * @returns {'new-tab'|'this-tab'}
 */
export function normalizeBrowserTarget(value) {
  return value === BROWSER_THIS_TAB ? BROWSER_THIS_TAB : BROWSER_NEW_TAB;
}

/**
 * True when a click on this href should stay in the current tab.
 * Hash-only links, javascript URLs, and the current page stay with the browser.
 * @param {string} preference
 * @param {string} href
 * @param {string} pageUrl
 * @returns {boolean}
 */
export function linkOpensInThisTab(preference, href, pageUrl) {
  if (normalizeBrowserTarget(preference) !== BROWSER_THIS_TAB) return false;
  if (typeof href !== 'string') return false;
  const trimmed = href.trim();
  if (!trimmed || trimmed.startsWith('#') || /^javascript:/i.test(trimmed)) return false;
  let url;
  let page;
  try {
    page = new URL(pageUrl);
    url = new URL(trimmed, page);
  } catch {
    return false;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
  if (url.origin === page.origin && url.pathname === page.pathname && url.search === page.search) return false;
  return true;
}

function readPreference() {
  try {
    return normalizeBrowserTarget(globalThis.localStorage?.getItem(BROWSER_PREF_STORAGE_KEY));
  } catch {
    return BROWSER_NEW_TAB;
  }
}

function writePreference(value) {
  try {
    globalThis.localStorage?.setItem(BROWSER_PREF_STORAGE_KEY, normalizeBrowserTarget(value));
  } catch {
    /* private mode or a blocked store */
  }
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installDefaultBrowser(map) {
  if (!map || map._jsmarsDefaultBrowser || typeof document === 'undefined') return null;
  const container = document.querySelector('.map-options-container');
  if (!container || document.getElementById('default-browser-btn')) return null;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'default-browser-btn';
  button.className = 'tool-btn';
  button.textContent = BROWSER_PREF_LABEL;
  button.title = 'Choose whether links open in a new tab or this tab';
  button.setAttribute('aria-label', BROWSER_PREF_LABEL);
  button.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;margin-top:8px;padding:0 12px;';

  const dialog = document.createElement('div');
  dialog.id = 'default-browser-dialog';
  dialog.hidden = true;
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'default-browser-title');
  dialog.style.cssText = 'position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(2,6,23,.62);';

  const panel = document.createElement('div');
  panel.style.cssText = 'display:flex;flex-direction:column;gap:8px;width:min(460px,100%);background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:16px;';

  const title = document.createElement('h2');
  title.id = 'default-browser-title';
  title.textContent = BROWSER_PREF_TITLE;
  title.style.cssText = 'margin:0;font:600 16px/1.3 system-ui,sans-serif;';

  const note = document.createElement('p');
  note.id = 'default-browser-note';
  note.textContent = BROWSER_PREF_NOTE;
  note.style.cssText = 'margin:0;font:13px/1.4 system-ui,sans-serif;color:#cbd5e1;';

  const choices = document.createElement('div');
  choices.id = 'default-browser-choices';
  choices.setAttribute('role', 'radiogroup');
  choices.setAttribute('aria-label', 'Where links open');

  const radios = [
    [BROWSER_NEW_TAB, 'New tab'],
    [BROWSER_THIS_TAB, 'This tab']
  ].map(([value, label]) => {
    const row = document.createElement('label');
    row.style.cssText = 'display:flex;align-items:center;gap:8px;min-height:44px;font:14px/1.3 system-ui,sans-serif;cursor:pointer;';
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'default-browser';
    radio.value = value;
    radio.style.cssText = 'width:18px;height:18px;';
    const text = document.createElement('span');
    text.textContent = label;
    row.append(radio, text);
    choices.appendChild(row);
    return radio;
  });

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;';
  const ok = document.createElement('button');
  ok.type = 'button';
  ok.id = 'default-browser-ok';
  ok.textContent = 'OK';
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.id = 'default-browser-clear';
  clear.textContent = 'CLEAR';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.id = 'default-browser-cancel';
  cancel.textContent = 'CANCEL';
  for (const item of [ok, clear, cancel]) {
    item.style.cssText = 'min-width:44px;min-height:44px;padding:0 16px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';
  }
  ok.style.background = '#1d4ed8';
  ok.style.color = '#fff';

  function paint(value) {
    const selected = normalizeBrowserTarget(value);
    for (const radio of radios) radio.checked = radio.value === selected;
  }

  function selected() {
    return radios.find((radio) => radio.checked)?.value || BROWSER_NEW_TAB;
  }

  function closeDialog() {
    dialog.hidden = true;
    dialog.style.display = 'none';
    button.focus();
  }

  function openDialog() {
    paint(readPreference());
    dialog.hidden = false;
    dialog.style.display = 'flex';
    (radios.find((radio) => radio.checked) || radios[0]).focus();
  }

  function onClick(event) {
    const link = event.target?.closest?.('a[href]');
    if (!link || link.hasAttribute('download')) return;
    const href = link.getAttribute('href');
    if (!linkOpensInThisTab(readPreference(), href, globalThis.location?.href || '')) return;
    event.preventDefault();
    const url = new URL(href, globalThis.location.href);
    globalThis.location.assign(url.href);
  }

  ok.addEventListener('click', () => {
    writePreference(selected());
    closeDialog();
  });
  clear.addEventListener('click', () => paint(BROWSER_NEW_TAB));
  cancel.addEventListener('click', closeDialog);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog();
  });

  function onKeyDown(event) {
    if (event.key === 'Escape' && !dialog.hidden) {
      event.preventDefault();
      closeDialog();
    }
  }

  actions.append(ok, clear, cancel);
  panel.append(title, note, choices, actions);
  dialog.appendChild(panel);
  container.appendChild(button);
  document.body.appendChild(dialog);
  button.addEventListener('click', openDialog);
  document.addEventListener('click', onClick, true);
  document.addEventListener('keydown', onKeyDown);
  map._jsmarsDefaultBrowser = true;

  return {
    detach() {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKeyDown);
      button.remove();
      dialog.remove();
      delete map._jsmarsDefaultBrowser;
    }
  };
}

/**
 * Queue the preference until startup has created the map.
 * No-op on pages that are not the map app.
 */
export function scheduleDefaultBrowser() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installDefaultBrowser(map);
  }, 0);
}
