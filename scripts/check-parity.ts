import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import initSqlJs from 'sql.js';
import { createEngine } from '../src/engine/index.ts';
import { compareWithReference, readReferences } from './lib/parity.ts';

/**
 * Runs the engine on every regime-geral reference and reports the differences.
 * Usage: node scripts/check-parity.ts <references-dir> <upstream-checkout> [database]
 */
const [refsDir, upstream, database = join('data', 'calculadora.db')] = process.argv.slice(2);
if (refsDir === undefined || upstream === undefined) {
  console.error('Uso: node scripts/check-parity.ts <pasta-de-referencias> <checkout-da-receita> [banco]');
  process.exit(2);
}

const engine = createEngine({ sqlJs: await initSqlJs(), database: readFileSync(database) });
const roots: Record<string, string> = {
  receita: join(upstream, 'src', 'test', 'resources', 'entradas'),
  calculanf: join('tests', 'parity', 'fixtures'),
};
let failures = 0;
const references = readReferences(join(refsDir, 'regime-geral'));
for (const reference of references) {
  const [origin = '', ...rest] = reference.request.split('/');
  const input = readFileSync(join(roots[origin] ?? '', ...rest), 'utf8');
  let result;
  try {
    result = compareWithReference(reference, engine.calcularRegimeGeral(input));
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
