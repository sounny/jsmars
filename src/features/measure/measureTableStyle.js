/**
 * Desktop table metrics from ThemeProvider and ThemeFont.
 * Rows are 28px and 13px, with an alternate row color.
 * The selected row uses the theme selection color.
 */

export const TABLE_ROW_HEIGHT = 28;
export const TABLE_FONT_SIZE = 13;
export const TABLE_ROW_BACKGROUND = 'rgb(38, 50, 56)';
export const TABLE_ALT_ROW_BACKGROUND = 'rgb(120, 144, 156)';
export const TABLE_SELECTION_BACKGROUND = 'rgb(126, 132, 153)';
export const TABLE_TEXT = 'rgb(255, 255, 255)';

/**
 * Background for a measurement row.
 * @param {number} index
 * @param {boolean} selected
 * @returns {string}
 */
export function measureRowBackground(index, selected) {
  if (selected) return TABLE_SELECTION_BACKGROUND;
  return index % 2 === 1 ? TABLE_ALT_ROW_BACKGROUND : TABLE_ROW_BACKGROUND;
}
