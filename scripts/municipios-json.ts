/**
 * Writes `municipios.json` from the official database (see `scripts/lib/municipios.ts`).
 * Usage: `node scripts/municipios-json.ts <calculadora.db> <municipios.json>`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import initSqlJs from 'sql.js';
import { listarMunicipios } from './lib/municipios.ts';

const [banco, saida] = process.argv.slice(2);
if (banco === undefined || saida === undefined) {
  console.error('uso: node scripts/municipios-json.ts <calculadora.db> <municipios.json>');
  process.exit(2);
}
const SQL = await initSqlJs();
const db = new SQL.Database(readFileSync(banco));
const lista = listarMunicipios(db);
db.close();
writeFileSync(saida, `${JSON.stringify(lista)}\n`);
console.log(`${String(lista.length)} municípios em ${saida}`);
