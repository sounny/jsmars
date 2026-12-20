/**
 * Desktop Options → Installer Settings → Check for Updates Schedule.
 * The five choices match install4j UpdateSchedule labels, in the same
 * order as the desktop dialog. Opening the page is the check: the browser
 * loads the current JSMARS shell. Nothing is installed.
 */

export const UPDATE_SCHEDULES = [
  { id: 'daily', label: 'Daily', intervalMs: 24 * 60 * 60 * 1000 },
  { id: 'monthly', label: 'Monthly', intervalMs: 30 * 24 * 60 * 60 * 1000 },
  { id: 'never', label: 'Never', intervalMs: null },
  { id: 'every-start', label: 'On every start', intervalMs: 0 },
  { id: 'weekly', label: 'Weekly', intervalMs: 7 * 24 * 60 * 60 * 1000 }
];

export const DEFAULT_UPDATE_SCHEDULE = 'daily';
export const UPDATE_SCHEDULE_STORAGE_KEY = 'jsmars.updateSchedule';
export const UPDATE_CHECK_STORAGE_KEY = 'jsmars.updateCheckAt';
export const UPDATE_SCHEDULE_TITLE = 'Check for updates';
export const UPDATE_SCHEDULE_PROMPT = 'Check for updates schedule';

/**
 * @param {string} id
 * @returns {string}
 */
export function normalizeSchedule(id) {
  return UPDATE_SCHEDULES.some((item) => item.id === id) ? id : DEFAULT_UPDATE_SCHEDULE;
}

/**
 * A check is due when the saved schedule's interval has elapsed.
 * Never is never due. On every start is always due. Monthly is 30 days.
 * @param {string} scheduleId
 * @param {number|null} lastCheckAt
 * @param {number} now
 * @returns {boolean}
 */
export function isUpdateCheckDue(scheduleId, lastCheckAt, now) {
  const schedule = UPDATE_SCHEDULES.find((item) => item.id === normalizeSchedule(scheduleId));
  if (schedule.id === 'never' || schedule.intervalMs == null) return false;
  if (schedule.intervalMs === 0) return true;
  if (lastCheckAt == null || !Number.isFinite(lastCheckAt)) return true;
  return now - lastCheckAt >= schedule.intervalMs;
}

function readStorage(key) {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    globalThis.localStorage?.setItem(key, value);
  } catch {
    /* private mode or a blocked store */
  }
}

/**
 * @returns {string}
 */
export function readUpdateSchedule() {
  return normalizeSchedule(readStorage(UPDATE_SCHEDULE_STORAGE_KEY));
}

/**
 * @returns {number|null}
 */
export function readLastUpdateCheck() {
  const raw = readStorage(UPDATE_CHECK_STORAGE_KEY);
  if (raw == null || raw === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

/**
 * Record a check when the schedule says one is due.
 * @param {number} now
 * @returns {boolean} true when a check was recorded
 */
export function recordUpdateCheckIfDue(now) {
  const schedule = readUpdateSchedule();
  const last = readLastUpdateCheck();
  if (!isUpdateCheckDue(schedule, last, now)) return false;
  writeStorage(UPDATE_CHECK_STORAGE_KEY, String(now));
  return true;
}

/**
 * @param {number|null} at
 * @returns {string}
 */
export function formatLastUpdateCheck(at) {
  if (at == null || !Number.isFinite(at)) return 'Last check: not yet';
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return 'Last check: not yet';
  return `Last check: ${date.toLocaleString()}`;
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installUpdateSchedule(map) {
  if (!map || map._jsmarsUpdateSchedule || typeof document === 'undefined') return null;
  const container = document.querySelector('.map-options-container');
  if (!container || document.getElementById('update-schedule-btn')) return null;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'update-schedule-btn';
  button.className = 'tool-btn';
  button.textContent = 'Check for Updates Schedule';
  button.title = 'Choose how often opening JSMARS counts as an update check';
  button.setAttribute('aria-label', 'Check for Updates Schedule');
  button.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;margin-top:8px;padding:0 12px;';

  const dialog = document.createElement('div');
  dialog.id = 'update-schedule-dialog';
  dialog.hidden = true;
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'update-schedule-title');
  dialog.style.cssText = 'position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(2,6,23,.62);';

  const panel = document.createElement('div');
  panel.style.cssText = 'display:flex;flex-direction:column;gap:8px;width:min(420px,100%);background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:16px;';

  const title = document.createElement('h2');
  title.id = 'update-schedule-title';
  title.textContent = UPDATE_SCHEDULE_TITLE;
  title.style.cssText = 'margin:0;font:600 16px/1.3 system-ui,sans-serif;';

  const prompt = document.createElement('p');
  prompt.id = 'update-schedule-prompt';
  prompt.textContent = UPDATE_SCHEDULE_PROMPT;
  prompt.style.cssText = 'margin:0;font:13px/1.4 system-ui,sans-serif;color:#cbd5e1;';

  const choices = document.createElement('div');
  choices.id = 'update-schedule-choices';
  choices.setAttribute('role', 'radiogroup');
  choices.setAttribute('aria-label', UPDATE_SCHEDULE_PROMPT);

  const radios = UPDATE_SCHEDULES.map((item) => {
    const label = document.createElement('label');
    label.style.cssText = 'display:flex;align-items:center;gap:8px;min-height:44px;font:14px/1.3 system-ui,sans-serif;cursor:pointer;';
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'update-schedule';
    radio.value = item.id;
    radio.style.cssText = 'width:18px;height:18px;';
    const text = document.createElement('span');
    text.textContent = item.label;
    label.append(radio, text);
    choices.appendChild(label);
    return radio;
  });

  const note = document.createElement('p');
  note.id = 'update-schedule-note';
  note.textContent = 'Opening this page counts as the check when the schedule says one is due. Monthly is 30 days. This does not install a desktop update.';
  note.style.cssText = 'margin:0;font:12px/1.4 system-ui,sans-serif;color:#94a3b8;';

  const last = document.createElement('p');
  last.id = 'update-schedule-last';
  last.style.cssText = 'margin:0;font:13px/1.4 system-ui,sans-serif;color:#e2e8f0;';

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;';

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.id = 'update-schedule-cancel';
  cancel.textContent = 'CANCEL';
  cancel.style.cssText = 'min-width:44px;min-height:44px;padding:0 16px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  const ok = document.createElement('button');
  ok.type = 'button';
  ok.id = 'update-schedule-ok';
  ok.textContent = 'OK';
  ok.style.cssText = 'min-width:44px;min-height:44px;padding:0 16px;border:1px solid #334155;border-radius:4px;background:#1d4ed8;color:#fff;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  function selectedId() {
    return radios.find((radio) => radio.checked)?.value || DEFAULT_UPDATE_SCHEDULE;
  }

  function paint() {
    const current = readUpdateSchedule();
    for (const radio of radios) radio.checked = radio.value === current;
    const at = readLastUpdateCheck();
    last.textContent = formatLastUpdateCheck(at);
    last.dataset.checkAt = at == null ? '' : String(at);
  }

  function closeDialog() {
    dialog.hidden = true;
    dialog.style.display = 'none';
    button.focus();
  }

  function openDialog() {
    paint();
    dialog.hidden = false;
    dialog.style.display = 'flex';
    (radios.find((radio) => radio.checked) || radios[0]).focus();
  }

  cancel.addEventListener('click', closeDialog);
  ok.addEventListener('click', () => {
    writeStorage(UPDATE_SCHEDULE_STORAGE_KEY, normalizeSchedule(selectedId()));
    closeDialog();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog();
  });

  function onKeyDown(event) {
    if (event.key === 'Escape' && !dialog.hidden) {
      event.preventDefault();
      closeDialog();
    }
  }

  actions.append(cancel, ok);
  panel.append(title, prompt, choices, note, last, actions);
  dialog.appendChild(panel);
  container.appendChild(button);
  document.body.appendChild(dialog);
  button.addEventListener('click', openDialog);
  document.addEventListener('keydown', onKeyDown);
  map._jsmarsUpdateSchedule = true;

  return {
    detach() {
      document.removeEventListener('keydown', onKeyDown);
      button.remove();
      dialog.remove();
      delete map._jsmarsUpdateSchedule;
    }
  };
}

/**
 * Queue the schedule control until startup has created the map.
 * No-op on pages that are not the map app.
 */
export function scheduleUpdateSchedule() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    recordUpdateCheckIfDue(Date.now());
    const map = globalThis.window?.jmars?.map;
    if (map) installUpdateSchedule(map);
  }, 0);
}
