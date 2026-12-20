/**
 * Desktop KRC chart colors from ThemeChart.
 * The plotted series uses the highlight gold. Tick labels are white at 12px.
 */

export const KRC_PLOT_COLOR = '#f9c062';
export const KRC_TICK_COLOR = '#ffffff';
export const KRC_TICK_FONT_PX = 12;

export function defaultKrcChartStyle() {
  return {
    plot: KRC_PLOT_COLOR,
    tick: KRC_TICK_COLOR,
    fontPx: KRC_TICK_FONT_PX
  };
}
