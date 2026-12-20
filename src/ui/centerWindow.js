/**
 * Desktop map menu item "Center Window".
 * Right-click a point, then choose Center Window. The point becomes the
 * view center and the zoom stays where it is.
 */

/**
 * @param {{lat:number, lng:number}|null} latlng
 * @param {number} zoom
 * @returns {{lat:number, lng:number, zoom:number}|null}
 */
export function centerWindowTarget(latlng, zoom) {
  const lat = Number(latlng?.lat);
  const lng = Number(latlng?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const nextZoom = Number(zoom);
  return {
    lat: Math.max(-90, Math.min(90, lat)),
    lng,
    zoom: Number.isFinite(nextZoom) ? nextZoom : 0
  };
}

/**
 * @param {L.Map} map
 * @returns {{detach: Function}|null}
 */
export function installCenterWindow(map) {
  if (!map || typeof map.on !== 'function' || typeof map.getContainer !== 'function') return null;
  if (map._jsmarsCenterWindow) return null;

  const container = map.getContainer();
  const menu = document.createElement('div');
  menu.id = 'center-window-menu';
  menu.setAttribute('role', 'menu');
  menu.style.cssText = [
    'position:absolute',
    'z-index:1200',
    'display:none',
    'background:#1e293b',
    'border:1px solid #475569',
    'border-radius:4px',
    'min-width:168px',
    'box-shadow:0 2px 8px rgba(0,0,0,0.45)'
  ].join(';');

  const item = document.createElement('button');
  item.type = 'button';
  item.id = 'center-window-btn';
  item.setAttribute('role', 'menuitem');
  item.textContent = 'Center Window';
  item.style.cssText = [
    'display:block',
    'width:100%',
    'min-height:44px',
    'text-align:left',
    'padding:8px 12px',
    'background:transparent',
    'color:#f8fafc',
    'border:0',
    'cursor:pointer',
    'font:13px/1.2 sans-serif'
  ].join(';');
  menu.appendChild(item);
  container.appendChild(menu);

  let point = null;

  function hide() {
    menu.style.display = 'none';
    point = null;
  }

  function show(latlng, containerPoint) {
    point = latlng;
    menu.style.display = 'block';
    const width = menu.offsetWidth || 168;
    const height = menu.offsetHeight || 44;
    const size = typeof map.getSize === 'function' ? map.getSize() : { x: container.clientWidth, y: container.clientHeight };
    const left = Math.max(0, Math.min(containerPoint.x, Math.max(0, size.x - width)));
    const top = Math.max(0, Math.min(containerPoint.y, Math.max(0, size.y - height)));
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
    item.focus();
  }

  function onContextMenu(event) {
    if (!event?.latlng || !event.containerPoint) return;
    if (event.originalEvent) event.originalEvent.preventDefault();
    show(event.latlng, event.containerPoint);
  }

  function onChoose(event) {
    event.preventDefault();
    event.stopPropagation();
    const target = centerWindowTarget(point, map.getZoom());
    hide();
    if (!target) return;
    map.setView([target.lat, target.lng], target.zoom, { animate: false });
  }

  function onKeyDown(event) {
    if (event.key === 'Escape' && menu.style.display !== 'none') hide();
  }

  function onPointerDown(event) {
    if (menu.style.display === 'none') return;
    if (menu.contains(event.target)) return;
    hide();
  }

  map.on('contextmenu', onContextMenu);
  item.addEventListener('click', onChoose);
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('pointerdown', onPointerDown, true);
  map._jsmarsCenterWindow = true;

  return {
    detach() {
      map.off('contextmenu', onContextMenu);
      item.removeEventListener('click', onChoose);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown, true);
      menu.remove();
      map._jsmarsCenterWindow = false;
    }
  };
}
