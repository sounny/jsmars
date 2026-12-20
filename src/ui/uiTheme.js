/**
 * Desktop Options → UI Theme.
 * Dark mode and Light mode are saved for the next reload, matching the
 * desktop confirm-and-restart behavior. The map imagery is unchanged.
 */

export const UI_THEME_LABEL = 'UI Theme';
export const UI_THEME_STORAGE_KEY = 'jsmars.uiTheme';
export const UI_THEME_PENDING_KEY = 'jsmars.uiThemePending';
export const THEME_DARK = 'dark';
export const THEME_LIGHT = 'light';
export const THEME_DARK_LABEL = 'Dark mode';
export const THEME_LIGHT_LABEL = 'Light mode';

const LIGHT_STYLE_ID = 'jsmars-ui-theme';

const LIGHT_STYLE = `
html[data-theme="light"] body {
  background: #f6f3ee !important;
  color: #1c1917;
}
html[data-theme="light"] #controls {
  background: #fffdf8 !important;
  color: #1c1917 !important;
  border-color: #d6d3d1 !important;
}
html[data-theme="light"] .accordion-header,
html[data-theme="light"] .control-header,
html[data-theme="light"] .layer-section-header,
html[data-theme="light"] .tool-category-header {
  background: #e7e5e4 !important;
  color: #1c1917 !important;
}
html[data-theme="light"] .accordion-content,
html[data-theme="light"] .layer-section-content,
html[data-theme="light"] .map-options-container {
  background: #fffdf8 !important;
  color: #1c1917 !important;
}
html[data-theme="light"] .tool-btn,
html[data-theme="light"] #sidebar-toggle {
  background: #f5f5f4 !important;
  color: #1c1917 !important;
  border: 1px solid #a8a29e !important;
}
html[data-theme="light"] #status-bar {
  background: #fafaf9 !important;
  color: #1c1917 !important;
  border-color: #d6d3d1 !important;
}
html[data-theme="light"] .mobile-sheet-handle-wrap,
html[data-theme="light"] .mobile-sheet-pill {
  background: #e7e5e4 !important;
  color: #1c1917 !important;
}
html[data-theme="light"] .jsmars-theme-dialog {
  background: #fffdf8;
  color: #1c1917;
  border-color: #d6d3d1;
}
`;

/**
 * @param {string} value
 * @returns {'dark'|'light'}
 */
export function normalizeTheme(value) {
  return String(value || '').toLowerCase() === THEME_LIGHT ? THEME_LIGHT : THEME_DARK;
}

/**
 * A pending choice wins on the next reload. An empty pending value keeps
 * the theme already in effect.
 * @param {string} applied
 * @param {string} pending
 * @returns {'dark'|'light'}
 */
export function themeToApply(applied, pending) {
  if (pending == null || pending === '') return normalizeTheme(applied);
  return normalizeTheme(pending);
}

/**
 * @param {'dark'|'light'} theme
 * @returns {string}
 */
export function confirmMessage(theme) {
  const name = normalizeTheme(theme) === THEME_LIGHT ? 'light' : 'dark';
  return `Do you want to switch to JMARS '${name}' UI mode?\nNote: you will need to reload JSMARS for '${name}' mode to take effect.`;
}

/**
 * @param {'dark'|'light'} theme
 * @returns {string}
 */
export function pendingNotice(theme) {
  const name = normalizeTheme(theme) === THEME_LIGHT ? 'light mode' : 'dark mode';
  return `Next time you reload JSMARS, ${name} will take effect.`;
}

function readKey(key) {
  try {
    return globalThis.localStorage?.getItem(key) ?? '';
  } catch {
    return '';
  }
}

function writeKey(key, value) {
  try {
    globalThis.localStorage?.setItem(key, value);
  } catch {
    /* private mode or a blocked store */
  }
}

function removeKey(key) {
  try {
    globalThis.localStorage?.removeItem(key);
  } catch {
    /* private mode or a blocked store */
  }
}

function ensureStyle(doc) {
  if (doc.getElementById(LIGHT_STYLE_ID)) return;
  const style = doc.createElement('style');
  style.id = LIGHT_STYLE_ID;
  style.textContent = LIGHT_STYLE;
  (doc.head || doc.documentElement).appendChild(style);
}

/**
 * Promote a saved pending theme and paint the chrome for this load.
 * @param {Document} [doc]
 * @returns {'dark'|'light'}
 */
export function applyStoredTheme(doc = globalThis.document) {
  if (!doc?.documentElement) return THEME_DARK;
  const applied = themeToApply(readKey(UI_THEME_STORAGE_KEY), readKey(UI_THEME_PENDING_KEY));
  writeKey(UI_THEME_STORAGE_KEY, applied);
  removeKey(UI_THEME_PENDING_KEY);
  doc.documentElement.dataset.theme = applied;
  ensureStyle(doc);
  return applied;
}

function appliedTheme() {
  return normalizeTheme(readKey(UI_THEME_STORAGE_KEY) || globalThis.document?.documentElement?.dataset?.theme);
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installUiTheme(map) {
  if (!map || map._jsmarsUiTheme || typeof document === 'undefined') return null;
  if (document.getElementById('ui-theme-open')) return null;
  const host = document.querySelector('.map-options-container');
  if (!host) return null;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'ui-theme-open';
  button.className = 'tool-btn';
  button.textContent = UI_THEME_LABEL;
  button.title = 'Choose Dark mode or Light mode. The choice takes effect on the next reload.';
  button.setAttribute('aria-label', UI_THEME_LABEL);
  button.style.cssText = 'min-width:44px;min-height:44px;margin:8px;';
  host.insertBefore(button, host.firstChild);

  let backdrop = null;

  function close() {
    backdrop?.remove();
    backdrop = null;
    button.focus();
  }

  function open() {
    if (backdrop) return;
    const applied = appliedTheme();
    const pending = normalizeTheme(readKey(UI_THEME_PENDING_KEY));
    const hasPending = readKey(UI_THEME_PENDING_KEY) !== '';

    backdrop = document.createElement('div');
    backdrop.id = 'ui-theme-backdrop';
    backdrop.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:4500;display:flex;align-items:center;justify-content:center;padding:16px;';

    const dialog = document.createElement('div');
    dialog.className = 'jsmars-theme-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'ui-theme-title');
    dialog.style.cssText = 'width:min(420px,100%);background:#111827;color:#e5e7eb;border:1px solid #334155;border-radius:8px;padding:16px;box-shadow:0 12px 40px rgba(0,0,0,.45);';

    const title = document.createElement('h2');
    title.id = 'ui-theme-title';
    title.textContent = UI_THEME_LABEL;
    title.style.margin = '0 0 8px';

    const intro = document.createElement('p');
    intro.textContent = 'The choice takes effect the next time you reload JSMARS. Map imagery stays the same.';
    intro.style.margin = '0 0 12px';

    const field = document.createElement('fieldset');
    field.style.cssText = 'border:1px solid #334155;border-radius:6px;margin:0 0 12px;padding:8px 12px;';
    const legend = document.createElement('legend');
    legend.textContent = 'Theme';
    field.appendChild(legend);

    const status = document.createElement('p');
    status.id = 'ui-theme-status';
    status.setAttribute('role', 'status');
    status.style.margin = '0 0 12px';
    status.textContent = hasPending ? pendingNotice(pending) : '';

    const reload = document.createElement('button');
    reload.type = 'button';
    reload.id = 'ui-theme-reload';
    reload.className = 'tool-btn';
    reload.textContent = 'Reload';
    reload.style.cssText = 'min-width:44px;min-height:44px;margin:0 8px 0 0;';
    reload.hidden = !hasPending;
    reload.addEventListener('click', () => globalThis.location?.reload());

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.id = 'ui-theme-close';
    closeBtn.className = 'tool-btn';
    closeBtn.textContent = 'Close';
    closeBtn.style.cssText = 'min-width:44px;min-height:44px;';
    closeBtn.addEventListener('click', close);

    function select(theme) {
      const input = field.querySelector(`input[value="${theme}"]`);
      if (input) input.checked = true;
    }

    function choose(theme) {
      const current = appliedTheme();
      if (theme === current) {
        removeKey(UI_THEME_PENDING_KEY);
        status.textContent = '';
        reload.hidden = true;
        return;
      }
      const accepted = globalThis.confirm(confirmMessage(theme));
      if (!accepted) {
        select(current);
        return;
      }
      writeKey(UI_THEME_PENDING_KEY, theme);
      status.textContent = pendingNotice(theme);
      reload.hidden = false;
    }

    for (const [value, label] of [[THEME_DARK, THEME_DARK_LABEL], [THEME_LIGHT, THEME_LIGHT_LABEL]]) {
      const row = document.createElement('label');
      row.style.cssText = 'display:flex;align-items:center;gap:8px;min-height:44px;cursor:pointer;';
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'ui-theme';
      input.value = value;
      input.checked = value === applied;
      input.addEventListener('change', () => {
        if (input.checked) choose(value);
      });
      const text = document.createElement('span');
      text.textContent = label;
      row.appendChild(input);
      row.appendChild(text);
      field.appendChild(row);
    }

    const actions = document.createElement('div');
    actions.append(reload, closeBtn);
    dialog.append(title, intro, field, status, actions);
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
    closeBtn.focus();
  }

  button.addEventListener('click', open);
  map._jsmarsUiTheme = true;
  return {
    detach() {
      close();
      button.remove();
      delete map._jsmarsUiTheme;
    }
  };
}

/**
 * Queue the command until startup has created the map.
 * No-op on pages that are not the map app.
 */
export function scheduleUiTheme() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installUiTheme(map);
  }, 0);
}
