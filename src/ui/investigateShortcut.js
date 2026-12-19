/**
 * Desktop Tools menu starts Investigate with Ctrl+Shift+C.
 * The same shortcut toggles the existing Investigate Point button.
 */

/**
 * @param {KeyboardEvent|{ctrlKey?: boolean, metaKey?: boolean, shiftKey?: boolean, key?: string, target?: {tagName?: string, isContentEditable?: boolean}}} event
 * @returns {boolean}
 */
export function isInvestigateShortcut(event) {
  if (!event) return false;
  const ctrl = Boolean(event.ctrlKey || event.metaKey);
  const key = String(event.key || '').toLowerCase();
  if (!ctrl || !event.shiftKey || key !== 'c') return false;
  const tag = event.target?.tagName ? String(event.target.tagName).toLowerCase() : '';
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return false;
  if (event.target?.isContentEditable) return false;
  if (typeof document !== 'undefined' && document.body?.classList?.contains('lsp-open')) return false;
  return true;
}

/**
 * Toggle the existing Investigate Point control.
 * @returns {boolean}
 */
export function toggleInvestigateTool() {
  const button = document.getElementById('investigate-tool-btn');
  if (!button) return false;
  button.click();
  return true;
}

function addHelpRow() {
  const modal = document.getElementById('keyboard-help-modal');
  if (!modal || modal.querySelector('[data-investigate-shortcut]')) return;
  const tools = [...modal.querySelectorAll('.shortcut-section')].find((section) => {
    const heading = section.querySelector('h3');
    return heading && heading.textContent === 'Tools';
  });
  if (!tools) return;
  const row = document.createElement('div');
  row.className = 'shortcut-row';
  row.dataset.investigateShortcut = '1';
  const keys = document.createElement('kbd');
  keys.textContent = 'Ctrl+Shift+C';
  const label = document.createElement('span');
  label.textContent = 'Investigate point';
  row.appendChild(keys);
  row.appendChild(label);
  const exportRow = [...tools.querySelectorAll('.shortcut-row')].find((item) => (item.textContent || '').includes('Export map'));
  if (exportRow) tools.insertBefore(row, exportRow);
  else tools.appendChild(row);
}

let installed = false;

function onKeyDown(event) {
  if (!isInvestigateShortcut(event)) return;
  event.preventDefault();
  toggleInvestigateTool();
}

/**
 * @returns {boolean}
 */
export function installInvestigateShortcut() {
  if (installed) return true;
  if (!document.getElementById('investigate-tool-btn') || !document.getElementById('map')) return false;
  installed = true;
  const button = document.getElementById('investigate-tool-btn');
  button.style.minHeight = '44px';
  button.style.display = 'inline-flex';
  button.style.alignItems = 'center';
  button.style.justifyContent = 'center';
  button.style.boxSizing = 'border-box';
  document.addEventListener('keydown', onKeyDown);
  addHelpRow();
  return true;
}

export function scheduleInvestigateShortcut() {
  let tries = 0;
  const tick = () => {
    if (installInvestigateShortcut()) {
      addHelpRow();
      return;
    }
    tries += 1;
    if (tries < 50) window.setTimeout(tick, 200);
  };
  window.setTimeout(tick, 0);
}
