/**
 * Neutraliza valores que iniciam com caracteres de fórmula em planilhas
 * (=, +, -, @, tab, CR) antes da exportação CSV.
 */
function sanitizeCsvCell(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  let str =
    typeof raw === 'object' ? JSON.stringify(raw) : String(raw);
  str = str.replace(/\r?\n/g, ' ').trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export interface CsvColumnDef<T> {
  header: string;
  accessor: (row: T) => unknown;
}

export function exportRowsToCsv<T>(
  filename: string,
  columns: CsvColumnDef<T>[],
  rows: T[]
): void {
  const headerLine = columns.map((c) => sanitizeCsvCell(c.header)).join(';');
  const bodyLines = rows.map((row) =>
    columns.map((c) => sanitizeCsvCell(c.accessor(row))).join(';')
  );
  const csvContent = '\uFEFF' + [headerLine, ...bodyLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeFile = filename.replace(/[^a-zA-Z0-9_-]/g, '_');
  link.href = url;
  link.setAttribute('download', `${safeFile}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
