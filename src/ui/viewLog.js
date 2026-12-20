/**
 * Desktop Help → View Log.
 * Keeps a bounded session log and shows it in a read-only dialog titled
 * "Log content as of <time>". When the log grows past the cap, the oldest
 * quarter is dropped, matching the desktop file logger's drop fraction.
 */

export const VIEW_LOG_LABEL = 'View Log';
export const VIEW_LOG_TITLE = 'View the session log';
export const VIEW_LOG_CLOSE = 'CLOSE';
export const VIEW_LOG_START = 'JSMARS session log started';
export const LOG_MAX_LINES = 200;
export const LOG_DROP_FRACTION = 4;

/**
 * @param {Date|number|string} date
 * @returns {string}
 */
export function logDialogTitle(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return 'Log content as of';
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  return `Log content as of ${stamp}`;
}

/**
 * @param {Date} [date]
 * @returns {string}
 */
export function logStamp(date = new Date()) {
  const title = logDialogTitle(date);
  return title.replace(/^Log content as of /, '');
}

/**
 * @param {unknown} message
 * @param {Date} [date]
 * @returns {string}
 */
export function formatLogLine(message, date = new Date()) {
  const text = String(message == null ? '' : message).replace(/\s+/g, ' ').trim();
  return `${logStamp(date)} ${text}`.trim();
}

/**
 * Drop the oldest quarter once the line count passes the cap.
 * @param {string[]} lines
 * @param {number} [max]
 * @param {number} [dropFraction]
 * @returns {string[]}
 */
export function trimLogLines(lines, max = LOG_MAX_LINES, dropFraction = LOG_DROP_FRACTION) {
  const next = Array.isArray(lines) ? lines.map((line) => String(line)) : [];
  const limit = Number.isFinite(max) && max > 0 ? Math.floor(max) : LOG_MAX_LINES;
  if (next.length <= limit) return next;
  const fraction = Number.isFinite(dropFraction) && dropFraction > 0 ? dropFraction : LOG_DROP_FRACTION;
  const drop = Math.max(1, Math.floor(limit / fraction));
  return next.slice(drop);
}

/**
 * @param {string[]} lines
 * @param {unknown} line
 * @param {number} [max]
 * @param {number} [dropFraction]
 * @returns {string[]}
 */
export function appendLogLine(lines, line, max = LOG_MAX_LINES, dropFraction = LOG_DROP_FRACTION) {
  const base = Array.isArray(lines) ? lines : [];
  return trimLogLines(base.concat(String(line)), max, dropFraction);
}

function stringifyArg(value) {
  if (typeof value === 'string') return value;
  if (value instanceof Error) return value.message || String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function, lines: () => string[]}|null}
 */
export function installViewLog(map) {
  if (!map || map._jsmarsViewLog || typeof document === 'undefined') return null;
  const about = document.querySelector('a[href="about.html"]');
  if (!about || !about.parentElement || document.getElementById('view-log-btn')) return null;

  let lines = [];
  let writing = false;

  function push(message, date = new Date()) {
    if (writing) return;
    writing = true;
    try {
      lines = appendLogLine(lines, formatLogLine(message, date));
    } finally {
      writing = false;
    }
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'view-log-btn';
  button.textContent = VIEW_LOG_LABEL;
  button.title = VIEW_LOG_TITLE;
  button.setAttribute('aria-label', VIEW_LOG_LABEL);
  button.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 12px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  const dialog = document.createElement('div');
  dialog.id = 'view-log-dialog';
  dialog.hidden = true;
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'view-log-title');
  dialog.style.cssText = 'position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(2,6,23,.62);';

  const panel = document.createElement('div');
  panel.style.cssText = 'display:flex;flex-direction:column;width:min(800px,100%);max-height:min(600px,80dvh);background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;overflow:hidden;';

  const title = document.createElement('h2');
  title.id = 'view-log-title';
  title.style.cssText = 'margin:0;padding:12px 16px;font:600 16px/1.3 system-ui,sans-serif;';

  const text = document.createElement('textarea');
  text.id = 'view-log-text';
  text.readOnly = true;
  text.setAttribute('aria-label', 'Log content');
  text.style.cssText = 'flex:1;min-height:160px;margin:0 16px;padding:8px;resize:none;border:1px solid #334155;border-radius:4px;background:#020617;color:#e2e8f0;font:13px/1.4 ui-monospace,monospace;';

  const close = document.createElement('button');
  close.type = 'button';
  close.id = 'view-log-close';
  close.textContent = VIEW_LOG_CLOSE;
  close.setAttribute('aria-label', 'Close log');
  close.style.cssText = 'align-self:flex-end;min-width:44px;min-height:44px;margin:12px 16px;padding:0 16px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  panel.appendChild(title);
  panel.appendChild(text);
  panel.appendChild(close);
  dialog.appendChild(panel);

  function closeLog() {
    dialog.hidden = true;
    dialog.style.display = 'none';
    button.focus();
  }

  function openLog() {
    title.textContent = logDialogTitle(new Date());
    text.value = lines.join('\n');
    dialog.hidden = false;
    dialog.style.display = 'flex';
    close.focus();
  }

  function onKeyDown(event) {
    if (event.key === 'Escape' && !dialog.hidden) {
      event.preventDefault();
      closeLog();
    }
  }

  function onError(event) {
    push(`error: ${event.message || 'unknown error'}`);
  }

  function onRejection(event) {
    const reason = event.reason instanceof Error ? event.reason.message : stringifyArg(event.reason);
    push(`unhandledrejection: ${reason}`);
  }

  function onBodyChanged(event) {
    const body = event.detail && event.detail.body ? event.detail.body : 'unknown';
    push(`body ${body}`);
  }

  const originalError = console.error.bind(console);
  const originalWarn = console.warn.bind(console);
  console.error = (...args) => {
    push(`error: ${args.map(stringifyArg).join(' ')}`);
    originalError(...args);
  };
  console.warn = (...args) => {
    push(`warn: ${args.map(stringifyArg).join(' ')}`);
    originalWarn(...args);
  };

  button.addEventListener('click', openLog);
  close.addEventListener('click', closeLog);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeLog();
  });
  document.addEventListener('keydown', onKeyDown);
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  document.addEventListener('jmars:body-changed', onBodyChanged);

  about.parentElement.insertBefore(button, about.nextSibling);
  document.body.appendChild(dialog);
  push(VIEW_LOG_START);
  map._jsmarsViewLog = true;

  return {
    lines() { return lines.slice(); },
    detach() {
      console.error = originalError;
      console.warn = originalWarn;
      button.remove();
      dialog.remove();
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
      document.removeEventListener('jmars:body-changed', onBodyChanged);
      delete map._jsmarsViewLog;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleViewLog() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installViewLog(map);
  }, 0);
}
