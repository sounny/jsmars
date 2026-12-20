/**
 * Desktop Help → Report a Problem.
 * Email and a problem description are required. SEND copies the report to
 * the clipboard. The debug summary stays on this machine: no IP lookup.
 */

export const REPORT_LABEL = 'Report a Problem';
export const REPORT_INTRO = 'Got a problem? Describe it below. SEND copies the report to the clipboard so you can paste it into an email.';
export const REPORT_EMAIL_LABEL = 'Email Address';
export const REPORT_EMAIL_REQUIRED = 'Email Address (Email address is required)';
export const REPORT_EMAIL_INVALID = 'Email Address (Invalid email address. Please retype)';
export const REPORT_PROBLEM_LABEL = 'How to Recreate the Problem';
export const REPORT_PROBLEM_REQUIRED = 'How to Recreate the Problem (Problem description is required)';
export const REPORT_SEND = 'SEND';
export const REPORT_COPIED = 'Report copied to the clipboard';
export const REPORT_COPY_FAILED = 'Could not copy the report';

/**
 * @param {string} value
 * @returns {boolean}
 */
export function isReportEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
}

/**
 * @param {string} email
 * @param {boolean} touched
 * @returns {string}
 */
export function reportEmailLabel(email, touched) {
  const text = String(email || '').trim();
  if (!touched && !text) return REPORT_EMAIL_LABEL;
  if (!text) return REPORT_EMAIL_REQUIRED;
  if (!isReportEmail(text)) return REPORT_EMAIL_INVALID;
  return REPORT_EMAIL_LABEL;
}

/**
 * @param {string} problem
 * @param {boolean} touched
 * @returns {string}
 */
export function reportProblemLabel(problem, touched) {
  const text = String(problem || '').trim();
  if (!touched && !text) return REPORT_PROBLEM_LABEL;
  if (!text) return REPORT_PROBLEM_REQUIRED;
  return REPORT_PROBLEM_LABEL;
}

/**
 * @param {{email:string, problem:string, debug:string}} fields
 * @returns {string}
 */
export function buildReport({ email, problem, debug }) {
  return [
    'Report a Problem',
    `Email: ${String(email || '').trim()}`,
    '',
    'How to Recreate the Problem',
    String(problem || '').trim(),
    '',
    'Debugging Information',
    String(debug || '').trim()
  ].join('\n');
}

/**
 * @param {{body?:string, lat?:number, lng?:number, zoom?:number, when?:Date, userAgent?:string, language?:string, screen?:string}} info
 * @returns {string}
 */
export function reportDebugText(info = {}) {
  const when = info.when instanceof Date ? info.when : new Date();
  const lat = Number(info.lat);
  const lng = Number(info.lng);
  const center = Number.isFinite(lat) && Number.isFinite(lng)
    ? `${lat.toFixed(3)}, ${lng.toFixed(3)}`
    : 'n/a';
  return [
    `Report started: ${when.toISOString()}`,
    '===========JSMARS Info=============',
    `Current Body: ${info.body || 'n/a'}`,
    `Center: ${center}`,
    `Zoom: ${Number.isFinite(Number(info.zoom)) ? info.zoom : 'n/a'}`,
    '========Browser========',
    `User Agent: ${info.userAgent || 'n/a'}`,
    `Language: ${info.language || 'n/a'}`,
    `Screen: ${info.screen || 'n/a'}`
  ].join('\n');
}

function currentDebug(map) {
  const center = map && typeof map.getCenter === 'function' ? map.getCenter() : null;
  return reportDebugText({
    body: globalThis.window?.jmars?.currentBody || 'mars',
    lat: center?.lat,
    lng: center?.lng,
    zoom: map && typeof map.getZoom === 'function' ? map.getZoom() : undefined,
    userAgent: globalThis.navigator?.userAgent,
    language: globalThis.navigator?.language,
    screen: globalThis.screen ? `${screen.width}x${screen.height}` : 'n/a'
  });
}

async function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  return false;
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installReportProblem(map) {
  if (!map || map._jsmarsReportProblem || typeof document === 'undefined') return null;
  const about = document.querySelector('a[href="about.html"]');
  if (!about || !about.parentElement || document.getElementById('report-problem-btn')) return null;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'report-problem-btn';
  button.textContent = REPORT_LABEL;
  button.title = REPORT_LABEL;
  button.setAttribute('aria-label', REPORT_LABEL);
  button.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 12px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  const dialog = document.createElement('div');
  dialog.id = 'report-problem-dialog';
  dialog.hidden = true;
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'report-problem-title');
  dialog.style.cssText = 'position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(2,6,23,.62);';

  const panel = document.createElement('div');
  panel.style.cssText = 'display:flex;flex-direction:column;gap:8px;width:min(520px,100%);max-height:min(640px,86dvh);overflow:auto;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:16px;';

  const title = document.createElement('h2');
  title.id = 'report-problem-title';
  title.textContent = REPORT_LABEL;
  title.style.cssText = 'margin:0;font:600 16px/1.3 system-ui,sans-serif;';

  const intro = document.createElement('p');
  intro.textContent = REPORT_INTRO;
  intro.style.cssText = 'margin:0;font:13px/1.4 system-ui,sans-serif;color:#cbd5e1;';

  const emailLabel = document.createElement('label');
  emailLabel.id = 'report-email-label';
  emailLabel.htmlFor = 'report-email';
  emailLabel.textContent = REPORT_EMAIL_LABEL;
  emailLabel.style.cssText = 'font:600 13px/1.3 system-ui,sans-serif;';

  const email = document.createElement('input');
  email.type = 'email';
  email.id = 'report-email';
  email.autocomplete = 'email';
  email.style.cssText = 'min-height:44px;padding:0 8px;border:1px solid #334155;border-radius:4px;background:#020617;color:#f8fafc;font:13px/1 system-ui,sans-serif;';

  const problemLabel = document.createElement('label');
  problemLabel.id = 'report-problem-label';
  problemLabel.htmlFor = 'report-problem-text';
  problemLabel.textContent = REPORT_PROBLEM_LABEL;
  problemLabel.style.cssText = 'font:600 13px/1.3 system-ui,sans-serif;';

  const problem = document.createElement('textarea');
  problem.id = 'report-problem-text';
  problem.rows = 4;
  problem.style.cssText = 'min-height:88px;padding:8px;border:1px solid #334155;border-radius:4px;background:#020617;color:#f8fafc;font:13px/1.4 system-ui,sans-serif;resize:vertical;';

  const debugLabel = document.createElement('div');
  debugLabel.textContent = 'Debugging Information';
  debugLabel.style.cssText = 'font:600 13px/1.3 system-ui,sans-serif;';

  const debug = document.createElement('textarea');
  debug.id = 'report-debug';
  debug.readOnly = true;
  debug.rows = 6;
  debug.style.cssText = 'min-height:96px;padding:8px;border:1px solid #334155;border-radius:4px;background:#020617;color:#94a3b8;font:12px/1.4 ui-monospace,monospace;resize:vertical;';

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;';

  const send = document.createElement('button');
  send.type = 'button';
  send.id = 'report-send-btn';
  send.textContent = REPORT_SEND;
  send.disabled = true;
  send.style.cssText = 'min-width:44px;min-height:44px;padding:0 16px;border:1px solid #334155;border-radius:4px;background:#1d4ed8;color:#fff;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  const close = document.createElement('button');
  close.type = 'button';
  close.id = 'report-close-btn';
  close.textContent = 'CLOSE';
  close.setAttribute('aria-label', 'Close report');
  close.style.cssText = 'min-width:44px;min-height:44px;padding:0 16px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  const status = document.createElement('div');
  status.id = 'report-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.style.cssText = 'min-height:1.2em;color:#86efac;font:12px/1.4 system-ui,sans-serif;';

  let emailTouched = false;
  let problemTouched = false;

  function refresh() {
    emailLabel.textContent = reportEmailLabel(email.value, emailTouched);
    problemLabel.textContent = reportProblemLabel(problem.value, problemTouched);
    send.disabled = !(isReportEmail(email.value) && problem.value.trim());
  }

  function closeDialog() {
    dialog.hidden = true;
    dialog.style.display = 'none';
    button.focus();
  }

  function openDialog() {
    debug.value = currentDebug(map);
    status.textContent = '';
    refresh();
    dialog.hidden = false;
    dialog.style.display = 'flex';
    email.focus();
  }

  email.addEventListener('input', () => {
    emailTouched = true;
    refresh();
  });
  problem.addEventListener('input', () => {
    problemTouched = true;
    refresh();
  });
  send.addEventListener('click', async () => {
    if (send.disabled) return;
    const report = buildReport({
      email: email.value,
      problem: problem.value,
      debug: debug.value
    });
    try {
      const copied = await copyText(report);
      status.textContent = copied ? REPORT_COPIED : REPORT_COPY_FAILED;
    } catch {
      status.textContent = REPORT_COPY_FAILED;
    }
  });
  close.addEventListener('click', closeDialog);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog();
  });

  function onKeyDown(event) {
    if (event.key === 'Escape' && !dialog.hidden) {
      event.preventDefault();
      closeDialog();
    }
  }

  panel.append(title, intro, emailLabel, email, problemLabel, problem, debugLabel, debug, actions, status);
  actions.append(send, close);
  dialog.appendChild(panel);
  about.parentElement.insertBefore(button, about.nextSibling);
  document.body.appendChild(dialog);
  button.addEventListener('click', openDialog);
  document.addEventListener('keydown', onKeyDown);
  map._jsmarsReportProblem = true;

  return {
    detach() {
      document.removeEventListener('keydown', onKeyDown);
      button.remove();
      dialog.remove();
      delete map._jsmarsReportProblem;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleReportProblem() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installReportProblem(map);
  }, 0);
}
