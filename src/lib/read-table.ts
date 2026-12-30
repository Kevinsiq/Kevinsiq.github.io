/** Lee un .xlsx o .csv en el navegador, sin subirlo. */
import { parseCsv, type Table } from './checkup';

/** Los CSV de Excel en español suelen venir en Windows-1252, no en UTF-8. */
function decode(buffer: ArrayBuffer) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder('windows-1252').decode(buffer);
  }
}

export async function readTable(file: File, trim = true): Promise<Table> {
  const buffer = await file.arrayBuffer();
  if (!/\.xlsx$/i.test(file.name)) return parseCsv(decode(buffer));
  const { default: readExcel } = await import('read-excel-file/universal-single-thread');
  const sheets = await readExcel(buffer, { trim });
  // La hoja con más filas suele ser la de los datos.
  return sheets.map((s) => s.data as Table).sort((a, b) => b.length - a.length)[0] ?? [];
}
