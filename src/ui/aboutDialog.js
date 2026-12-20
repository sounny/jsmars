/**
 * Desktop Help → About.
 * The dialog stays on the map. The Java build's line counts are not repeated
 * here; this is the browser client, and the About page has the project description.
 */

export const ABOUT_LABEL = 'About';
export const ABOUT_VERSION = '0.14.0';
export const ABOUT_ACRONYM = [
  ['J', 'avaScript'],
  ['M', 'ission-planning and'],
  ['A', 'nalysis for'],
  ['R', 'emote'],
  ['S', 'ensing']
];

/**
 * @param {string} [version]
 * @returns {string}
 */
export function aboutVersionLine(version = ABOUT_VERSION) {
  return `Your version number is: ${version}`;
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installAboutDialog(map) {
  if (!map || map._jsmarsAbout || typeof document === 'undefined') return null;
  if (document.getElementById('about-jsmars')) return null;
  const host = document.querySelector('.map-options-container');
  if (!host) return null;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'about-jsmars';
  button.className = 'tool-btn';
  button.textContent = ABOUT_LABEL;
  button.title = 'About JSMARS';
  button.setAttribute('aria-label', 'About JSMARS');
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
    backdrop = document.createElement('div');
    backdrop.id = 'about-backdrop';
    backdrop.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:4500;display:flex;align-items:center;justify-content:center;padding:16px;';

    const dialog = document.createElement('div');
    dialog.id = 'about-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'about-title');
    dialog.style.cssText = 'width:min(420px,100%);background:#111827;color:#e5e7eb;border:1px solid #334155;border-radius:8px;padding:16px;box-shadow:0 12px 40px rgba(0,0,0,.45);';

    const title = document.createElement('h2');
    title.id = 'about-title';
    title.textContent = 'About JSMARS';
    title.style.margin = '0 0 8px';

    const acronym = document.createElement('div');
    for (const [letter, rest] of ABOUT_ACRONYM) {
      const row = document.createElement('p');
      row.style.margin = '0';
      const strong = document.createElement('strong');
      strong.textContent = letter;
      row.append(strong, document.createTextNode(rest));
      acronym.appendChild(row);
    }

    const credit = document.createElement('p');
    credit.style.margin = '12px 0';
    credit.textContent = 'JSMARS is a browser client inspired by JMARS, a product of the ASU Mars Space Flight Facility Scientific Software Team.';

    const version = document.createElement('p');
    version.id = 'about-version';
    version.style.margin = '0 0 12px';
    version.textContent = aboutVersionLine();

    const page = document.createElement('a');
    page.id = 'about-page-link';
    page.href = 'about.html';
    page.target = '_blank';
    page.rel = 'noopener noreferrer';
    page.textContent = 'Open the About page';
    page.style.cssText = 'display:inline-flex;align-items:center;min-height:44px;margin-bottom:12px;';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.id = 'about-close';
    closeBtn.className = 'tool-btn';
    closeBtn.textContent = 'Close';
    closeBtn.style.cssText = 'min-width:44px;min-height:44px;';
    closeBtn.addEventListener('click', close);

    dialog.append(title, acronym, credit, version, page, closeBtn);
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
  map._jsmarsAbout = true;
  return {
    detach() {
      close();
      button.remove();
      delete map._jsmarsAbout;
    }
  };
}

/**
 * Queue the command until startup has created the map.
 * No-op on pages that are not the map app.
 */
export function scheduleAboutDialog() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  const run = () => {
    const map = globalThis.window?.jmars?.map;
    if (map) installAboutDialog(map);
  };
  if (globalThis.window?.jmars?.map) run();
  else setTimeout(run, 0);
}
