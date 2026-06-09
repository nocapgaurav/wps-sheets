/**
 * Minimal RFC-4180-ish CSV parser. Handles:
 *   - Comma-separated cells
 *   - Quoted strings (with embedded commas + escaped quotes via "")
 *   - CRLF / LF / CR line endings
 *   - Trailing newline at end of file
 *
 * Returns a rectangular grid (each row padded to maxCols). Errors are not
 * thrown — malformed rows are best-effort recovered.
 */

export function parseCsv(text: string, delimiter = ","): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  let i = 0;

  while (i < text.length) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        // Escaped quote: "" → literal "
        if (text[i + 1] === '"') {
          cell += '"';
          i += 2;
          continue;
        }
        // Closing quote
        inQuotes = false;
        i += 1;
        continue;
      }
      cell += ch;
      i += 1;
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
      i += 1;
      continue;
    }
    if (ch === delimiter) {
      row.push(cell);
      cell = "";
      i += 1;
      continue;
    }
    if (ch === "\n" || ch === "\r") {
      row.push(cell);
      cell = "";
      rows.push(row);
      row = [];
      // Swallow \r\n as a single newline
      if (ch === "\r" && text[i + 1] === "\n") i += 2;
      else i += 1;
      continue;
    }
    cell += ch;
    i += 1;
  }
  // Flush final cell/row (no trailing newline)
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  // Drop a final fully-empty row (Excel always appends one)
  if (rows.length > 1 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === "") {
    rows.pop();
  }
  // Pad to rectangular
  let maxCols = 0;
  for (const r of rows) maxCols = Math.max(maxCols, r.length);
  for (const r of rows) while (r.length < maxCols) r.push("");
  return rows;
}

/**
 * Detect supported formats from filename. We accept .csv natively;
 * .xlsx/.xls/.et show a friendly "convert to CSV" message in the UI
 * since we haven't installed the xlsx parser yet.
 */
export function detectFormat(filename: string): "csv" | "xlsx" | "xls" | "et" | "unknown" {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".csv")) return "csv";
  if (lower.endsWith(".xlsx")) return "xlsx";
  if (lower.endsWith(".xls")) return "xls";
  if (lower.endsWith(".et")) return "et";
  return "unknown";
}
