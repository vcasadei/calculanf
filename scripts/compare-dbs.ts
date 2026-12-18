import { readFileSync } from 'node:fs';
import initSqlJs from 'sql.js';
import { compareDatabases } from './lib/compare-databases.ts';

const [expectedPath, actualPath] = process.argv.slice(2);
if (expectedPath === undefined || actualPath === undefined) {
  console.error('Uso: node scripts/compare-dbs.ts <banco-flyway.db> <banco-node.db>');
  process.exit(2);
}
const SQL = await initSqlJs();
const expected = new SQL.Database(readFileSync(expectedPath));
const actual = new SQL.Database(readFileSync(actualPath));
const differences = compareDatabases(expected, actual);
for (const d of differences.slice(0, 50)) console.error(`${d.table}: ${d.detail}`);
if (differences.length > 0) {
  console.error(`${String(differences.length)} diferença(s) entre os bancos.`);
  process.exitCode = 1;
} else {
  console.log('Bancos iguais (exceto as datas de montagem em VERSAO_BASE_DADO).');
}
