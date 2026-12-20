/**
 * Desktop Options → Network Settings.
 * The browser already uses the system proxy, so this dialog does not store
 * a proxy host, username, or password. TEST CONNECTION checks whether
 * Google and the JMARS app server can be contacted.
 */

export const NETWORK_SETTINGS_TITLE = 'JMARS Network Settings';
export const NETWORK_SETTINGS_HEADING = 'JMARS Optional Proxy Settings';
export const NETWORK_PROXY_NOTE = 'This browser uses the system proxy. JSMARS does not store a proxy host, username, or password.';
export const NETWORK_TEST_LABEL = 'TEST CONNECTION';
export const NETWORK_PROCEED_LABEL = 'PROCEED';
export const NETWORK_RESULTS_HEADING = 'Connection Test Results';
export const GOOGLE_TEST_URL = 'https://www.google.com/';
export const JMARS_TEST_URL = 'https://appserver.mars.asu.edu/';
export const NETWORK_TEST_TIMEOUT_MS = 10000;

const SUCCESS = 'The test was successful. Please continue to JMARS.';
const OFFLINE = 'Failed attempt to contact Google and JMARS servers. Please verify that you have an Internet connection.';
const JMARS_DOWN = 'There appears to be a problem with the JMARS servers. You may see limited functionality in JMARS until the JMARS servers are reachable. To alert the JMARS team of the issue, send an email to help@jmars.asu.edu';
const GOOGLE_DOWN = 'Google could not be reached. The JMARS server answered.';

/**
 * Desktop result sentences for the two hosts this page can actually test.
 * A reachability check is not a signed-in JMARS session.
 * @param {boolean} googleOk
 * @param {boolean} jmarsOk
 * @returns {string}
 */
export function networkTestMessage(googleOk, jmarsOk) {
  if (googleOk && jmarsOk) return SUCCESS;
  if (!googleOk && !jmarsOk) return OFFLINE;
  if (googleOk && !jmarsOk) return JMARS_DOWN;
  return GOOGLE_DOWN;
}

/**
 * A resolved no-cors response counts as reachable. A throw, including a
 * timeout, counts as unreachable.
 * @param {string} url
 * @param {typeof fetch} [fetchImpl]
 * @param {number} [timeoutMs]
 * @returns {Promise<boolean>}
 */
export async function probeHost(url, fetchImpl = globalThis.fetch, timeoutMs = NETWORK_TEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    await fetchImpl(url, { mode: 'no-cors', cache: 'no-store', signal: controller.signal });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installNetworkSettings(map) {
  if (!map || map._jsmarsNetworkSettings || typeof document === 'undefined') return null;
  const container = document.querySelector('.map-options-container');
  if (!container || document.getElementById('network-settings-btn')) return null;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'network-settings-btn';
  button.className = 'tool-btn';
  button.textContent = 'Network Settings';
  button.title = 'Test whether Google and the JMARS server can be reached';
  button.setAttribute('aria-label', 'Network Settings');
  button.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;margin-top:8px;padding:0 12px;';

  const dialog = document.createElement('div');
  dialog.id = 'network-settings-dialog';
  dialog.hidden = true;
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'network-settings-title');
  dialog.style.cssText = 'position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(2,6,23,.62);';

  const panel = document.createElement('div');
  panel.style.cssText = 'display:flex;flex-direction:column;gap:8px;width:min(480px,100%);background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:16px;';

  const title = document.createElement('h2');
  title.id = 'network-settings-title';
  title.textContent = NETWORK_SETTINGS_TITLE;
  title.style.cssText = 'margin:0;font:600 16px/1.3 system-ui,sans-serif;';

  const heading = document.createElement('p');
  heading.id = 'network-settings-heading';
  heading.textContent = NETWORK_SETTINGS_HEADING;
  heading.style.cssText = 'margin:0;font:600 14px/1.4 system-ui,sans-serif;';

  const note = document.createElement('p');
  note.id = 'network-settings-note';
  note.textContent = NETWORK_PROXY_NOTE;
  note.style.cssText = 'margin:0;font:13px/1.4 system-ui,sans-serif;color:#cbd5e1;';

  const resultsTitle = document.createElement('h3');
  resultsTitle.id = 'network-settings-results-title';
  resultsTitle.textContent = NETWORK_RESULTS_HEADING;
  resultsTitle.hidden = true;
  resultsTitle.style.cssText = 'margin:0;font:600 14px/1.3 system-ui,sans-serif;';

  const result = document.createElement('p');
  result.id = 'network-settings-result';
  result.setAttribute('role', 'status');
  result.setAttribute('aria-live', 'polite');
  result.style.cssText = 'margin:0;font:13px/1.4 system-ui,sans-serif;color:#e2e8f0;';

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;';

  const test = document.createElement('button');
  test.type = 'button';
  test.id = 'network-settings-test';
  test.textContent = NETWORK_TEST_LABEL;
  test.style.cssText = 'min-width:44px;min-height:44px;padding:0 16px;border:1px solid #334155;border-radius:4px;background:#1d4ed8;color:#fff;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  const proceed = document.createElement('button');
  proceed.type = 'button';
  proceed.id = 'network-settings-proceed';
  proceed.textContent = NETWORK_PROCEED_LABEL;
  proceed.style.cssText = 'min-width:44px;min-height:44px;padding:0 16px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  function closeDialog() {
    dialog.hidden = true;
    dialog.style.display = 'none';
    button.focus();
  }

  function openDialog() {
    dialog.hidden = false;
    dialog.style.display = 'flex';
    test.focus();
  }

  test.addEventListener('click', async () => {
    test.disabled = true;
    result.textContent = 'Testing connection…';
    resultsTitle.hidden = false;
    const [googleOk, jmarsOk] = await Promise.all([
      probeHost(GOOGLE_TEST_URL),
      probeHost(JMARS_TEST_URL)
    ]);
    result.textContent = networkTestMessage(googleOk, jmarsOk);
    result.dataset.google = googleOk ? '1' : '0';
    result.dataset.jmars = jmarsOk ? '1' : '0';
    test.disabled = false;
  });
  proceed.addEventListener('click', closeDialog);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog();
  });

  function onKeyDown(event) {
    if (event.key === 'Escape' && !dialog.hidden) {
      event.preventDefault();
      closeDialog();
    }
  }

  actions.append(test, proceed);
  panel.append(title, heading, note, resultsTitle, result, actions);
  dialog.appendChild(panel);
  container.appendChild(button);
  document.body.appendChild(dialog);
  button.addEventListener('click', openDialog);
  document.addEventListener('keydown', onKeyDown);
  map._jsmarsNetworkSettings = true;

  return {
    detach() {
      document.removeEventListener('keydown', onKeyDown);
      button.remove();
      dialog.remove();
      delete map._jsmarsNetworkSettings;
    }
  };
}

/**
 * Queue the dialog until startup has created the map.
 * No-op on pages that are not the map app.
 */
export function scheduleNetworkSettings() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installNetworkSettings(map);
  }, 0);
}
