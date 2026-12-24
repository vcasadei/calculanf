/**
 * `node scripts/assistente-palavras.ts tabela` writes docs/assistente-palavras.md from the reviewed list and the drafts;
 * `node scripts/assistente-palavras.ts aprovar <id>...` moves approved drafts into the reviewed list.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import type { ArquivoPalavras } from '../src/assistente/entendimento/negocio.ts';
import { aprovarPalavras, tabelaPalavras } from './lib/assistente-palavras.ts';

const RASCUNHO = 'src/assistente/palavras-rascunho.json';
const REVISADO = 'src/assistente/palavras.json';
const DOCS = 'docs/assistente-palavras.md';

const [comando, ...ids] = process.argv.slice(2);
const rascunho = JSON.parse(readFileSync(RASCUNHO, 'utf8')) as ArquivoPalavras;
const revisadoAtual = JSON.parse(readFileSync(REVISADO, 'utf8')) as ArquivoPalavras;

if (comando === 'tabela') {
  writeFileSync(DOCS, tabelaPalavras(revisadoAtual, rascunho));
} else if (comando === 'aprovar' && ids.length > 0) {
  const r = aprovarPalavras(revisadoAtual, rascunho, ids);
  writeFileSync(REVISADO, JSON.stringify(r.revisado, null, 2) + '\n');
  writeFileSync(RASCUNHO, JSON.stringify(r.rascunho, null, 2) + '\n');
  writeFileSync(DOCS, tabelaPalavras(r.revisado, r.rascunho));
} else {
  console.error('Uso: node scripts/assistente-palavras.ts tabela | aprovar <id>...');
  process.exitCode = 1;
}
