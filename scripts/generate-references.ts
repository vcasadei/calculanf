import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { expandQueries, listFixtures, normalizeBody, queryFileName, toReference, type Reference } from './lib/references.ts';

/** Runs per fixture, to catch inputs the official API answers differently on each run. */
const RUNS = 5;
/** Extra runs for a fixture that showed more than one answer, to collect the other answers. */
const EXTRA_RUNS_WHEN_VARYING = 20;

/**
 * Sends every fixture to the official API and stores each full response as a reference.
 * Usage: node scripts/generate-references.ts <api-base-url> <upstream-checkout> <upstream-commit> <out-dir>
 */
const [apiBase, upstream, commit, outDir] = process.argv.slice(2);
if (apiBase === undefined || upstream === undefined || commit === undefined || outDir === undefined) {
  console.error('Uso: node scripts/generate-references.ts <url-da-api> <checkout-da-receita> <commit> <pasta-de-saida>');
  process.exit(2);
}

const write = (path: string, reference: Reference): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(reference, null, 2)}\n`);
};

const fixtures = listFixtures([join(upstream, 'src', 'test', 'resources', 'entradas'), join('tests', 'parity', 'fixtures')]);
let failures = 0;
for (const { root, path } of fixtures) {
  const origin = root.startsWith('tests') ? 'calculanf' : 'receita';
  const input = readFileSync(join(root, path));
  const post = () =>
    fetch(`${apiBase}/calculadora/regime-geral`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: input,
    });
  const reference = await toReference(`${origin}/${path}`, commit, await post());
  const seen = new Set([JSON.stringify(normalizeBody(reference.body))]);
  for (let run = 1; run < RUNS + (reference.alternatives === undefined ? 0 : EXTRA_RUNS_WHEN_VARYING); run++) {
    const other = await toReference(reference.request, commit, await post());
    const key = JSON.stringify(normalizeBody(other.body));
    if (!seen.has(key)) {
      seen.add(key);
      (reference.alternatives ??= []).push(other.body);
    }
  }
  if (reference.status >= 500) failures++;
  reference.input = input.toString('utf8');
  write(join(outDir, 'regime-geral', origin, path), reference);
}

const config = JSON.parse(readFileSync(join('tests', 'parity', 'dados-abertos.json'), 'utf8')) as { datas: string[]; consultas: string[] };
const queries = expandQueries(config.consultas, config.datas);
for (const query of queries) {
  const response = await fetch(`${apiBase}/calculadora/dados-abertos/${query}`, { headers: { accept: 'application/json' } });
  const reference = await toReference(query, commit, response);
  if (reference.status >= 500) failures++;
  write(join(outDir, 'dados-abertos', queryFileName(query)), reference);
}

writeFileSync(
  join(outDir, 'manifest.json'),
  `${JSON.stringify({ upstreamCommit: commit, generatedAt: new Date().toISOString(), regimeGeral: fixtures.length, dadosAbertos: queries.length }, null, 2)}\n`,
);
console.log(`${String(fixtures.length)} fixtures e ${String(queries.length)} consultas de dados abertos gravadas em ${outDir}.`);
if (failures > 0) {
  console.error(`${String(failures)} resposta(s) com erro interno (5xx).`);
  process.exitCode = 1;
}
