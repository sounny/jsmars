/**
 * Desktop MCD chart colors from ThemeChart.
 * Each plotted series uses the highlight gold. Tick labels are white at 12px.
 */

export const MCD_PLOT_COLOR = '#f9c062';
export const MCD_TICK_COLOR = '#ffffff';
export const MCD_TICK_FONT_PX = 12;

export function defaultMcdChartStyle() {
  return {
    plot: MCD_PLOT_COLOR,
    tick: MCD_TICK_COLOR,
    fontPx: MCD_TICK_FONT_PX
  };
}
