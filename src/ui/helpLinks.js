/**
 * Desktop Help links: JMARS HomePage, JMARS News, and Video Tutorials.
 * The tutorial names are the published JMARS list. Links are https pages
 * on jmars.mars.asu.edu. Names are assigned with textContent.
 */

export const JMARS_HOME_LABEL = 'JMARS HomePage';
export const JMARS_NEWS_LABEL = 'JMARS News';
export const VIDEO_TUTORIALS_LABEL = 'Video Tutorials';
export const ALL_TUTORIALS_LABEL = 'All Video Tutorials';
export const JMARS_HOME_URL = 'https://jmars.mars.asu.edu/';
export const JMARS_NEWS_URL = 'https://jmars.mars.asu.edu/news';
export const ALL_TUTORIALS_URL = 'https://jmars.mars.asu.edu/videotutorials';

/** Published desktop tutorial list (name, tab, URL). */
export const HELP_TUTORIAL_LIST = [
  'JMARS:Login Page\thttp://jmars.mars.asu.edu/j5LoginPage',
  'JMARS Website\thttp://jmars.mars.asu.edu/jmars_website',
  'Layer Manager\thttp://jmars.mars.asu.edu/introLayerManager',
  'Focus Panel\thttp://jmars.mars.asu.edu/focus-panel-settings-feature-1',
  'JMARS Intro: Main Interface\thttp://jmars.mars.asu.edu/j5MainInterface',
  'Info Panel\thttp://jmars.mars.asu.edu/info-panel-updates',
  'How to Query Stamps\thttp://jmars.mars.asu.edu/stampQuery',
  'Search/New layers\thttp://jmars.mars.asu.edu/newLayerDialog',
  'Radial Profile Lines\thttp://jmars.mars.asu.edu/radialProfiles',
  'Adv Shape Layer\thttp://jmars.mars.asu.edu/play-video?videoId=10',
  'Computing Crater Areas\thttp://jmars.mars.asu.edu/video_computingArea',
  'Crater Counting\thttp://jmars.mars.asu.edu/play-video?videoId=8',
  'Custom Maps\thttp://jmars.mars.asu.edu/jmars-5-custom-map-manager',
  'High Resolution Export\thttp://jmars.mars.asu.edu/high-resolution-export',
  'Numeric Profiles\thttp://jmars.mars.asu.edu/profile-lines',
  'Polygon Functions\thttp://jmars.mars.asu.edu/polygonFunctionsVideo',
  'Saving Sessions/Layers\thttp://jmars.mars.asu.edu/saving-sessions-vs-saving-layers',
  'Shape Layer\thttp://jmars.mars.asu.edu/play-video?videoId=9'
].join('\n');

/**
 * @param {string} text
 * @returns {{name: string, href: string}[]}
 */
export function parseTutorialList(text) {
  const items = [];
  for (const line of String(text || '').split(/\r?\n/)) {
    const tab = line.indexOf('\t');
    if (tab < 1) continue;
    const name = line.slice(0, tab).trim();
    let href = line.slice(tab + 1).trim();
    if (!name || !/^https?:\/\/jmars\.mars\.asu\.edu\//i.test(href)) continue;
    href = href.replace(/^http:\/\/jmars\.mars\.asu\.edu/i, 'https://jmars.mars.asu.edu');
    items.push({ name, href });
  }
  return items;
}

const linkStyle = 'display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 12px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;text-decoration:none;cursor:pointer;';

function makeLink(id, label, href) {
  const link = document.createElement('a');
  link.id = id;
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = label;
  link.style.cssText = linkStyle;
  return link;
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installHelpLinks(map) {
  if (!map || map._jsmarsHelpLinks || typeof document === 'undefined') return null;
  const about = document.querySelector('a[href="about.html"]');
  if (!about || !about.parentElement || document.getElementById('jmars-home-link')) return null;

  const home = makeLink('jmars-home-link', JMARS_HOME_LABEL, JMARS_HOME_URL);
  const news = makeLink('jmars-news-link', JMARS_NEWS_LABEL, JMARS_NEWS_URL);

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'video-tutorials-btn';
  button.textContent = VIDEO_TUTORIALS_LABEL;
  button.title = VIDEO_TUTORIALS_LABEL;
  button.setAttribute('aria-label', VIDEO_TUTORIALS_LABEL);
  button.style.cssText = linkStyle;

  const dialog = document.createElement('div');
  dialog.id = 'video-tutorials-dialog';
  dialog.hidden = true;
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'video-tutorials-title');
  dialog.style.cssText = 'position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(2,6,23,.62);';

  const panel = document.createElement('div');
  panel.style.cssText = 'display:flex;flex-direction:column;gap:8px;width:min(420px,100%);max-height:min(640px,86dvh);background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:16px;';

  const title = document.createElement('h2');
  title.id = 'video-tutorials-title';
  title.textContent = VIDEO_TUTORIALS_LABEL;
  title.style.cssText = 'margin:0;font:600 16px/1.3 system-ui,sans-serif;';

  const list = document.createElement('div');
  list.id = 'video-tutorials-list';
  list.style.cssText = 'display:flex;flex-direction:column;gap:6px;overflow:auto;';

  const close = document.createElement('button');
  close.type = 'button';
  close.id = 'video-tutorials-close';
  close.textContent = 'CLOSE';
  close.setAttribute('aria-label', 'Close video tutorials');
  close.style.cssText = 'align-self:flex-end;min-width:44px;min-height:44px;padding:0 16px;border:1px solid #334155;border-radius:4px;background:#1e293b;color:#e2e8f0;font:600 13px/1 system-ui,sans-serif;cursor:pointer;';

  function fillList() {
    list.replaceChildren();
    const all = makeLink('all-video-tutorials-link', ALL_TUTORIALS_LABEL, ALL_TUTORIALS_URL);
    all.style.cssText = `${linkStyle};justify-content:flex-start;`;
    list.appendChild(all);
    for (const item of parseTutorialList(HELP_TUTORIAL_LIST)) {
      const link = makeLink('', item.name, item.href);
      link.removeAttribute('id');
      link.style.cssText = `${linkStyle};justify-content:flex-start;`;
      list.appendChild(link);
    }
  }

  function closeDialog() {
    dialog.hidden = true;
    dialog.style.display = 'none';
    button.focus();
  }

  function openDialog() {
    fillList();
    dialog.hidden = false;
    dialog.style.display = 'flex';
    close.focus();
  }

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

  panel.append(title, list, close);
  dialog.appendChild(panel);
  about.parentElement.insertBefore(home, about.nextSibling);
  about.parentElement.insertBefore(news, home.nextSibling);
  about.parentElement.insertBefore(button, news.nextSibling);
  document.body.appendChild(dialog);
  button.addEventListener('click', openDialog);
  document.addEventListener('keydown', onKeyDown);
  map._jsmarsHelpLinks = true;

  return {
    detach() {
      document.removeEventListener('keydown', onKeyDown);
      home.remove();
      news.remove();
      button.remove();
      dialog.remove();
      delete map._jsmarsHelpLinks;
    }
  };
}

/**
 * Queue installation until startup has finished creating the map.
 * No-op on pages that are not the map app.
 */
export function scheduleHelpLinks() {
  if (typeof document === 'undefined' || !document.getElementById('map')) return;
  setTimeout(() => {
    const map = globalThis.window?.jmars?.map;
    if (map) installHelpLinks(map);
  }, 0);
}
