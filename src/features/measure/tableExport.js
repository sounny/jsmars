/**
 * Desktop table export from ExportTableAction.
 * The measurement table is written as tab-separated text with a header row.
 * Blank action columns are left out. Tabs and line breaks inside a cell become spaces.
 */

export function cellExportText(value) {
  return String(value ?? '').replace(/[\t\r\n]+/g, ' ').trim();
}

/**
 * @param {string[]} headers
 * @param {string[][]} rows
 * @returns {string}
 */
export function formatTabTable(headers, rows) {
  const line = (cells) => cells.map(cellExportText).join('\t');
  const body = Array.isArray(rows) ? rows : [];
  return [line(headers), ...body.map(line)].join('\n') + '\n';
}

/**
 * Read a rendered HTML table the way the desktop exporter reads a JTable.
 * @param {HTMLTableElement} table
 * @returns {{headers: string[], rows: string[][]}|null}
 */
export function readHtmlTable(table) {
  const headRow = table?.tHead?.rows?.[0];
  if (!headRow) return null;
  const headers = [...headRow.cells].map(cell => cellExportText(cell.textContent));
  const keep = headers.map(header => header.length > 0);
  const keptHeaders = headers.filter((_, index) => keep[index]);
  if (!keptHeaders.length) return null;
  const rows = [...(table.tBodies[0]?.rows || [])].map(row => {
    return [...row.cells].filter((_, index) => keep[index]).map(cell => {
      const field = cell.querySelector('input, textarea');
      return cellExportText(field ? field.value : cell.textContent);
    });
  });
  return { headers: keptHeaders, rows };
}

function downloadText(filename, text) {
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Add the tab-export button beside the measurement CSV export.
 * @param {ParentNode} [root]
 * @returns {HTMLButtonElement|null}
 */
export function installMeasurementTableExport(root = document) {
  const csv = root.querySelector?.('#measure-export-csv-btn') || root.getElementById?.('measure-export-csv-btn');
  const row = csv?.parentElement;
  if (!row || row.parentElement?.querySelector('#measure-export-tab-btn')) {
    return row?.parentElement?.querySelector('#measure-export-tab-btn') || null;
  }

  const wrap = document.createElement('div');
  wrap.style.cssText = 'display:flex; gap:5px; margin-bottom:5px;';

  const button = document.createElement('button');
  button.id = 'measure-export-tab-btn';
  button.type = 'button';
  button.className = 'tool-btn';
  button.style.cssText = 'flex:1; font-size:11px;';
  button.textContent = 'Export Table (.tab)';

  const status = document.createElement('div');
  status.id = 'measure-export-tab-status';
  status.style.cssText = 'font-size:11px; color:#94a3b8; margin:-2px 0 6px;';

  button.addEventListener('click', () => {
    const table = (root.querySelector?.('#measure-table-container table')
      || document.getElementById('measure-table-container')?.querySelector('table'));
    const parsed = table ? readHtmlTable(table) : null;
    if (!parsed) {
      status.textContent = 'Unable to export table.';
      return;
    }
    const filename = 'jsmars_measurements.tab';
    downloadText(filename, formatTabTable(parsed.headers, parsed.rows));
    status.textContent = `Table export successful. ${filename}`;
  });

  wrap.appendChild(button);
  row.insertAdjacentElement('afterend', status);
  row.insertAdjacentElement('afterend', wrap);
  return button;
}

export function watchMeasurementTableExport() {
  if (typeof document === 'undefined') return;
  installMeasurementTableExport(document);
}
