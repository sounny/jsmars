/**
 * Desktop panner view rectangle from PannerGlass.paintComponent.
 * The main view is drawn in red with a hairline stroke and no fill.
 */

export const MINIMAP_VIEW_COLOR = '#ff0000';
export const MINIMAP_VIEW_WEIGHT = 1;
export const MINIMAP_VIEW_FILL_OPACITY = 0;

export function minimapViewRectOptions() {
  return {
    color: MINIMAP_VIEW_COLOR,
    weight: MINIMAP_VIEW_WEIGHT,
    opacity: 1,
    fill: false,
    fillOpacity: MINIMAP_VIEW_FILL_OPACITY
  };
}
