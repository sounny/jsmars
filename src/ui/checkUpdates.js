/**
 * Desktop Help → Check for Updates.
 * CONTINUE reloads the page, which is how a browser app picks up a new
 * version. The dialog warns to save work first. It does not claim an
 * installer will restart JMARS.
 */

export const CHECK_UPDATES_LABEL = 'Check for Updates';
export const CHECK_UPDATES_LINES = [
  'Reloading applies the latest JSMARS page.',
  'If you have work you would like to save in a session or layer file,',
  'make sure to save your work before reloading.'
];
export const CHECK_CONTINUE = 'CONTINUE';
export const CHECK_CANCEL = 'CANCEL';

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installCheckUpdates(map) {
  if (!map || map._jsmarsCheckUpdates || typeof document === 'undefined') return null;
  const about = document.querySelector('a[href="about.html"]');
  if (!about || !about.parentElement || document.getElementById('check-updates-btn')) return null;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'check-updates-btn';
  button.textContent = CHECK_UPDATES_LABEL;
  button.title = CHECK_UPDATES_LABEL;
  button.setAttribute('aria-label', CHECK_UPDATES_LABEL);
  button.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 12px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  const dialog = document.createElement('div');
  dialog.id = 'check-updates-dialog';
  dialog.hidden = true;
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'check-updates-title');
  dialog.style.cssText = 'position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(2,6,23,.62);';

  const panel = document.createElement('div');
  panel.style.cssText = 'display:flex;flex-direction:column;gap:8px;width:min(460px,100%);background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:16px;';

  const title = document.createElement('h2');
  title.id = 'check-updates-title';
  title.textContent = CHECK_UPDATES_LABEL;
  title.style.cssText = 'margin:0;font:600 16px/1.3 system-ui,sans-serif;';

  const copy = document.createElement('div');
  copy.id = 'check-updates-copy';
  for (const line of CHECK_UPDATES_LINES) {
    const paragraph = document.createElement('p');
    paragraph.textContent = line;
    paragraph.style.cssText = 'margin:0;font:13px/1.4 system-ui,sans-serif;color:#cbd5e1;';
    copy.appendChild(paragraph);
  }

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;';

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.id = 'check-updates-cancel';
  cancel.textContent = CHECK_CANCEL;
  cancel.style.cssText = 'min-width:44px;min-height:44px;padding:0 16px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  const proceed = document.createElement('button');
  proceed.type = 'button';
  proceed.id = 'check-updates-continue';
  proceed.textContent = CHECK_CONTINUE;
  proceed.style.cssText = 'min-width:44px;min-height:44px;padding:0 16px;border:1px solid #334155;border-radius:4px;background:#1d4ed8;color:#fff;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  function closeDialog() {
    dialog.hidden = true;
    dialog.style.display = 'none';
    button.focus();
  }

  function openDialog() {
    dialog.hidden = false;
    dialog.style.display = 'flex';
    cancel.focus();
  }

  cancel.addEventListener('click', closeDialog);
  proceed.addEventListener('click', () => {
    globalThis.location.reload();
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

  actions.append(cancel, proceed);
  panel.append(title, copy, actions);
  dialog.appendChild(panel);
  about.parentElement.insertBefore(button, about.nextSibling);
  document.body.appendChild(dialog);
  button.addEventListener('click', openDialog);
  document.addEventListener('keydown', onKeyDown);
  map._jsmarsCheckUpdates = true;

  return {
    detach() {
      document.removeEventListener('keydown', onKeyDown);
      button.remove();
      dialog.remove();
      delete map._jsmarsCheckUpdates;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleCheckUpdates() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installCheckUpdates(map);
  }, 0);
}
