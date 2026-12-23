/**
 * `node scripts/assistente-base.ts tabela` writes docs/assistente-base.md from the drafts;
 * `node scripts/assistente-base.ts aprovar <id>...` moves approved drafts into the base.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import type { Entrada } from '../src/assistente/busca.ts';
import { aprovar, tabelaRevisao, type ArquivoBase } from './lib/assistente-base.ts';

const BASE = 'src/assistente/base.json';
const RASCUNHOS = 'src/assistente/rascunhos.json';
const linhas = (es: readonly Entrada[]): string => es.map((e) => `    ${JSON.stringify(e)}`).join(',\n');

const [comando, ...ids] = process.argv.slice(2);
const rascunhos = (JSON.parse(readFileSync(RASCUNHOS, 'utf8')) as { entradas: Entrada[] }).entradas;
if (comando === 'tabela') {
  writeFileSync('docs/assistente-base.md', `${tabelaRevisao(rascunhos)}\n`);
} else if (comando === 'aprovar' && ids.length > 0) {
  const base = JSON.parse(readFileSync(BASE, 'utf8')) as ArquivoBase;
  const r = aprovar(base, rascunhos, ids);
  writeFileSync(BASE, `{\n  "versao": ${JSON.stringify(r.base.versao)},\n  "entradas": [\n${linhas(r.base.entradas)}\n  ]\n}\n`);
  writeFileSync(RASCUNHOS, `{\n  "entradas": [\n${linhas(r.rascunhos)}\n  ]\n}\n`);
  writeFileSync('docs/assistente-base.md', `${tabelaRevisao(r.rascunhos)}\n`);
} else {
  console.error('Uso: node scripts/assistente-base.ts tabela | aprovar <id>...');
  process.exitCode = 1;
}
