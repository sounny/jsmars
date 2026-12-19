/**
 * Desktop "Sync 3D to Main View".
 * The globe looks at the 2D map center. Camera distance stays as it is.
 */

/**
 * @param {{lat?: number, lng?: number, zoom?: number}|null} mapView
 * @param {{heightMeters?: number, zoom?: number}|null} [cameraView]
 * @returns {{lat: number, lng: number, heightMeters?: number, zoom?: number}|null}
 */
export function sync3dTarget(mapView, cameraView) {
  const lat = Number(mapView?.lat);
  const lng = Number(mapView?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const target = {
    lat: Math.max(-90, Math.min(90, lat)),
    lng
  };
  const height = Number(cameraView?.heightMeters);
  if (Number.isFinite(height) && height > 0) {
    target.heightMeters = height;
  } else if (Number.isFinite(Number(mapView?.zoom))) {
    target.zoom = Number(mapView.zoom);
  }
  return target;
}
