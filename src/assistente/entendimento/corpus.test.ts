/**
 * The corpus of Continha's sentences (task group 7): every sentence must still give the answer
 * checked by hand, the corpus must cover every tag and outcome, and a 300-character sentence must
 * be understood within the 20 ms budget. Needs the official database for the municipality list,
 * like the other database tests (they run in the CI `parity` job).
 */
import { existsSync, readFileSync } from 'node:fs';
import initSqlJs from 'sql.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { lacunasCorpus, resumir, type LinhaCorpus } from '../../../scripts/lib/corpus-continha.ts';
import { listarMunicipios } from '../../../scripts/lib/municipios.ts';
import corpus from './corpus.json' with { type: 'json' };
import { entender, type DadosEntender } from './entender.ts';
import { dadosDoNavegador } from './navegador.ts';

const banco = process.env['CALCULANF_DB'] ?? 'data/calculadora.db';
/** The day the expected answers were checked: the Simples limit in force on it. */
const HOJE = '2026-12-24';
const linhas = corpus as LinhaCorpus[];

describe('corpus coverage', () => {
  it('has at least 300 sentences, none repeated', () => {
    expect(linhas.length).toBeGreaterThanOrEqual(300);
    expect(new Set(linhas.map((l) => l.frase)).size).toBe(linhas.length);
  });

  it('covers every tag and every outcome', () => {
    expect(lacunasCorpus(linhas)).toEqual([]);
  });
});

describe.skipIf(!existsSync(banco))('corpus sentences', () => {
  let dados: DadosEntender;
  beforeAll(async () => {
    const SQL = await initSqlJs();
    dados = dadosDoNavegador(listarMunicipios(new SQL.Database(readFileSync(banco))), null, HOJE);
  });

  // The test name is the sentence; on failure Vitest shows the expected and the obtained fields.
  it.each(linhas)('$frase', (l) => {
    expect(resumir(entender(l.frase, dados))).toEqual(l.esperado);
  });

  it('understands a 300-character sentence within 20 ms', () => {
    const base = 'Loja de roupas em Curitiba, vendo 80 mil por mês, compro 45 mil de mercadoria e pago 12 mil de salários; estou no Simples e só vendo para consumidor final, ';
    const frase = base.repeat(3).slice(0, 300);
    expect(frase.length).toBe(300);
    for (let i = 0; i < 5; i++) entender(frase, dados);
    const tempos: number[] = [];
    for (let i = 0; i < 21; i++) {
      const inicio = performance.now();
      entender(frase, dados);
      tempos.push(performance.now() - inicio);
    }
    tempos.sort((a, b) => a - b);
    expect(tempos[10]).toBeLessThan(20);
  });
});
