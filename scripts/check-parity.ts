import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import initSqlJs from 'sql.js';
import { createEngine } from '../src/engine/index.ts';
import { compareWithReference, readReferences, referenceInput } from './lib/parity.ts';

/**
 * Runs the engine on every regime-geral reference and reports the differences.
 * Usage: node scripts/check-parity.ts <references-dir> [database] [upstream-checkout]
 * The upstream checkout is only needed for references generated before they carried their input.
 */
const [refsDir, database = join('data', 'calculadora.db'), upstream] = process.argv.slice(2);
if (refsDir === undefined) {
  console.error('Uso: node scripts/check-parity.ts <pasta-de-referencias> [banco] [checkout-da-receita]');
  process.exit(2);
}

const engine = createEngine({ sqlJs: await initSqlJs(), database: readFileSync(database) });
let failures = 0;
const references = readReferences(join(refsDir, 'regime-geral'));
for (const reference of references) {
  let result;
  try {
    result = compareWithReference(reference, engine.calcularRegimeGeral(referenceInput(reference, upstream)));
  } catch (e) {
    result = { request: reference.request, ok: false, difference: `exception: ${e instanceof Error ? (e.stack ?? e.message) : String(e)}` };
  }
  if (!result.ok) {
    failures++;
    console.log(`FALHA ${result.request}\n  ${result.difference ?? ''}`);
  }
}
console.log(`${String(references.length - failures)}/${String(references.length)} respostas iguais às da API oficial.`);
process.exit(failures === 0 ? 0 : 1);
