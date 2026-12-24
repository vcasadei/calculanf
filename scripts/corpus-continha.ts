/**
 * Development only, for the corpus of Continha's sentences (task group 7):
 * - `node scripts/corpus-continha.ts revisar <rascunho.jsonl> <saida.jsonl>` runs `entender` on each
 *   drafted sentence and writes it with what Continha answers today, for the line-by-line check;
 * - `node scripts/corpus-continha.ts juntar <revisado.jsonl>` adds the checked lines to
 *   `src/assistente/entendimento/corpus.json` (a sentence already there is replaced).
 * Needs the official database (`npm run data:build`) for the municipality list.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import initSqlJs from 'sql.js';
import { entender } from '../src/assistente/entendimento/entender.ts';
import { dadosDoNavegador } from '../src/assistente/entendimento/navegador.ts';
import { resumir, type LinhaCorpus } from './lib/corpus-continha.ts';
import { listarMunicipios } from './lib/municipios.ts';

const CORPUS = 'src/assistente/entendimento/corpus.json';
const HOJE = '2026-12-24';

const ler = (arquivo: string): LinhaCorpus[] => readFileSync(arquivo, 'utf8').split('\n').filter((l) => l.trim() !== '').map((l) => JSON.parse(l) as LinhaCorpus);

const [comando, entrada, saida] = process.argv.slice(2);
if (comando === 'revisar' && entrada !== undefined && saida !== undefined) {
  const SQL = await initSqlJs();
  const municipios = listarMunicipios(new SQL.Database(readFileSync(process.env['CALCULANF_DB'] ?? 'data/calculadora.db')));
  const dados = dadosDoNavegador(municipios, null, HOJE);
  const linhas = ler(entrada).map((l) => ({ frase: l.frase, etiquetas: l.etiquetas, esperado: resumir(entender(l.frase, dados)) }));
  writeFileSync(saida, linhas.map((l) => JSON.stringify(l)).join('\n') + '\n');
} else if (comando === 'juntar' && entrada !== undefined) {
  const atual = JSON.parse(readFileSync(CORPUS, 'utf8')) as LinhaCorpus[];
  const novas = ler(entrada);
  const frases = new Set(novas.map((l) => l.frase));
  writeFileSync(CORPUS, JSON.stringify([...atual.filter((l) => !frases.has(l.frase)), ...novas], null, 1) + '\n');
} else {
  console.error('Uso: node scripts/corpus-continha.ts revisar <rascunho.jsonl> <saida.jsonl> | juntar <revisado.jsonl>');
  process.exitCode = 1;
}
