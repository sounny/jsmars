/**
 * Desktop crater chart colors from ThemeChart.
 * The measured series uses the highlight gold. Tick labels are white at 12px.
 */

export const CSFD_PLOT_COLOR = '#f9c062';
export const CSFD_TICK_COLOR = '#ffffff';
export const CSFD_TICK_FONT_PX = 12;

export function defaultCsfdChartStyle() {
  return {
    plot: CSFD_PLOT_COLOR,
    tick: CSFD_TICK_COLOR,
    fontPx: CSFD_TICK_FONT_PX
  };
}
