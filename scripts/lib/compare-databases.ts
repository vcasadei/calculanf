import type { Database } from 'sql.js';

/** One difference found between two databases. */
export interface DatabaseDifference {
  table: string;
  detail: string;
}

const IGNORED_TABLES = new Set(['flyway_schema_history']);
const BUILD_TIMESTAMP = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;

function tables(db: Database): string[] {
  const rows = db.exec("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")[0]?.values ?? [];
  return rows.map((r) => String(r[0])).filter((t) => !IGNORED_TABLES.has(t));
}

function columns(db: Database, table: string): string[] {
  const rows = db.exec(`SELECT name, type, "notnull", pk FROM pragma_table_info('${table}') ORDER BY cid`)[0]?.values ?? [];
  return rows.map((r) => r.map(String).join(' '));
}

function rows(db: Database, table: string, columnNames: string[]): string[][] {
  const list = columnNames.map((c) => `"${c}"`).join(', ');
  const result = db.exec(`SELECT ${list} FROM "${table}" ORDER BY ${list}`)[0]?.values ?? [];
  return result.map((r) => r.map((v) => (v instanceof Uint8Array ? Buffer.from(v).toString('hex') : String(v))));
}

/**
 * Whether two cells may differ because upstream scripts write the build time with
 * `datetime('now')` into `VERSAO_BASE_DADO.VRBD_DATA`.
 */
function isBuildTimestamp(table: string, column: string, a: string, b: string): boolean {
  return table === 'VERSAO_BASE_DADO' && column === 'VRBD_DATA' && BUILD_TIMESTAMP.test(a) && BUILD_TIMESTAMP.test(b);
}

/**
 * Compares two SQLite databases table by table and row by row: same tables (except
 * Flyway's history), same columns, same rows. The only cells allowed to differ are the
 * build timestamps of `VERSAO_BASE_DADO`.
 *
 * @param expected - Database built by upstream's Flyway.
 * @param actual - Database built by our Node script.
 * @returns Every difference found; empty when they match.
 */
export function compareDatabases(expected: Database, actual: Database): DatabaseDifference[] {
  const differences: DatabaseDifference[] = [];
  const expectedTables = tables(expected);
  const actualTables = new Set(tables(actual));
  for (const t of expectedTables) if (!actualTables.has(t)) differences.push({ table: t, detail: 'tabela ausente' });
  for (const t of actualTables) if (!expectedTables.includes(t)) differences.push({ table: t, detail: 'tabela a mais' });

  for (const table of expectedTables.filter((t) => actualTables.has(t))) {
    const expectedColumns = columns(expected, table);
    const actualColumns = columns(actual, table);
    if (expectedColumns.join('|') !== actualColumns.join('|')) {
      differences.push({ table, detail: `colunas diferentes: [${expectedColumns.join(', ')}] x [${actualColumns.join(', ')}]` });
      continue;
    }
    const names = expectedColumns.map((c) => c.split(' ')[0] ?? c);
    const expectedRows = rows(expected, table, names);
    const actualRows = rows(actual, table, names);
    if (expectedRows.length !== actualRows.length) {
      differences.push({ table, detail: `${String(expectedRows.length)} linhas x ${String(actualRows.length)} linhas` });
      continue;
    }
    expectedRows.forEach((expectedRow, i) => {
      const actualRow = actualRows[i] ?? [];
      expectedRow.forEach((cell, j) => {
        const other = actualRow[j] ?? '';
        const column = names[j] ?? String(j);
        if (cell !== other && !isBuildTimestamp(table, column, cell, other)) {
          differences.push({ table, detail: `linha ${String(i + 1)}, coluna ${column}: "${cell}" x "${other}"` });
        }
      });
    });
  }
  return differences;
}
