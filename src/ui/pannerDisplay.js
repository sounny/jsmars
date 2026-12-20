/**
 * Desktop panner view rectangle from PannerGlass.paintComponent.
 * The main view is drawn in red with a hairline stroke and no fill.
 */

export const DEFAULT_PANNER_COLOR = '#ff0000';
export const DEFAULT_PANNER_WEIGHT = 1;
export const DEFAULT_PANNER_FILL_OPACITY = 0;

export function pannerRectStyle() {
  return {
    color: DEFAULT_PANNER_COLOR,
    weight: DEFAULT_PANNER_WEIGHT,
    fill: false,
    fillOpacity: DEFAULT_PANNER_FILL_OPACITY
  };
}
