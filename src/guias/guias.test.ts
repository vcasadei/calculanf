import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { calcularDoBanco } from '../../scripts/lib/numeros-guias.ts';
import { dadosOficiais } from '../comparativo/dados/index.ts';
import { perguntasComparativo } from '../comparativo/perguntas.ts';
import { decodificarRespostas, validar, type Pergunta } from '../lib/simulador.ts';
import { perguntasPme } from '../pme/perguntas.ts';
import { esquemaGuia } from './esquema.ts';
import snapshot from './numeros.json' with { type: 'json' };
import { ATIVIDADES_GUIAS, guiasMudados, preencherNumeros, soUsados, type NumerosGuias } from './numeros.ts';
import { dataBr, publicado } from './publicados.ts';

const NUMEROS: NumerosGuias = snapshot;
const BANCO = process.env['CALCULANF_DB'] ?? 'data/calculadora.db';
const PASTA = 'src/content/guides';
const COMPLETO = {
  title: 'Guia', description: 'Um guia', grupo: 'pergunta', publicado: '2026-12-26', revisado: '2026-12-27',
  fontes: [{ norma: 'LC 214/2025', artigo: 'art. 1º', url: 'https://www.planalto.gov.br/' }], simulador: { pagina: '/comparativo' },
};

describe('guide fields', () => {
  it('accepts a complete guide, published by default', () => {
    expect(esquemaGuia.parse(COMPLETO).rascunho).toBe(false);
  });
  for (const campo of Object.keys(COMPLETO)) it(`requires ${campo}`, () => { expect(esquemaGuia.safeParse({ ...COMPLETO, [campo]: undefined }).success).toBe(false); });
  it.each([
    ['no source', { fontes: [] }], ['a review before the publication', { revisado: '2026-12-01' }], ['an activity guide without the activity', { grupo: 'atividade' }],
    ['an unknown field', { autor: 'x' }], ['a date in another format', { publicado: '26/12/2026' }],
  ])('refuses %s', (_n, mudanca) => { expect(esquemaGuia.safeParse({ ...COMPLETO, ...mudanca }).success).toBe(false); });
});

describe('what is published', () => {
  const atividade = esquemaGuia.parse({ ...COMPLETO, grupo: 'atividade', atividade: 'restaurante' });
  it('not a draft', () => { expect(publicado(esquemaGuia.parse({ ...COMPLETO, rascunho: true }), NUMEROS)).toBe(false); });
  it('an activity only with its treatment, example and legal basis', () => {
    expect(publicado(atividade, NUMEROS)).toBe(true);
    expect(publicado(atividade, { ...NUMEROS, atividades: {} })).toBe(false);
  });
  it('dates in the Brazilian format', () => { expect(dataBr('2026-12-26')).toBe('26/12/2026'); });
});

describe('numbers', () => {
  it('fill the marks, and an unknown mark fails the build', () => {
    expect(preencherNumeros('<p>{{ cbs }} e {{cbs}}</p>', { cbs: '10,4%' })).toBe('<p>10,4% e 10,4%</p>');
    expect(() => preencherNumeros('{{nada}}', {})).toThrow('nada');
    expect(() => preencherNumeros('{{constructor}}', {})).toThrow('constructor');
  });
  it('only the numbers written in the guide are kept', () => {
    const n: NumerosGuias = { ...NUMEROS, guias: { a: { x: '1', y: '2' }, b: { x: '1' } } };
    expect(soUsados(n, { a: 'vale {{ x }}' }).guias).toEqual({ a: { x: '1' }, b: {} });
  });
  it('a changed rate lists its guide for review', () => {
    const novo = structuredClone(NUMEROS);
    (novo.guias['reforma-tributaria'] ?? {}).cbs2027 = '9%';
    delete novo.atividades['restaurante'];
    expect(guiasMudados(NUMEROS, novo)).toEqual(['reforma-tributaria', 'restaurante']);
    expect(guiasMudados(NUMEROS, structuredClone(NUMEROS))).toEqual([]);
  });
  it.skipIf(!existsSync(BANCO))('numeros.json is what the official database gives today (else: node scripts/numeros-guias.ts --gravar, and review the guides listed)', async () => {
    const agora = await calcularDoBanco(BANCO);
    expect(guiasMudados(NUMEROS, agora)).toEqual([]);
    expect(NUMEROS).toEqual(agora);
  });
});

describe('the guides in the repository', () => {
  const dados = dadosOficiais();
  const semMunicipios = (): [] => [];
  const PERGUNTAS: Record<string, Pergunta[]> = { '/simulador-pme': perguntasPme(semMunicipios, dados), '/comparativo': perguntasComparativo(semMunicipios, dados, []) };
  for (const arquivo of readdirSync(PASTA)) {
    const fonte = readFileSync(`${PASTA}/${arquivo}`, 'utf8');
    const [, topo = '', corpo = ''] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(fonte.replaceAll('\r', '')) ?? [];
    it(`${arquivo}: amounts and percentages are calculated, never typed`, () => {
      expect(topo).not.toBe('');
      expect(/R\$\s*\d|\d\s*%/.exec(corpo)?.[0]).toBeUndefined();
      expect(() => preencherNumeros(corpo, NUMEROS.guias[arquivo.replace('.md', '')] ?? {})).not.toThrow();
    });
    it(`${arquivo}: is a full text, with its own numbers and every source used in it linked`, () => {
      expect(corpo.split(/\s+/).length).toBeGreaterThanOrEqual(600);
      expect(NUMEROS.guias).toHaveProperty([arquivo.replace('.md', '')]);
      const fontes = [...topo.matchAll(/^ {4}url: '([^']+)'$/gm)].map((m) => m[1]);
      for (const [, url] of corpo.matchAll(/^\[[\w-]+\]: (\S+)$/gm)) expect(fontes).toContain(url);
    });
    it(`${arquivo}: the simulator understands the answers of its link`, () => {
      const pagina = /^ {2}pagina: (\S+)$/m.exec(topo)?.[1] ?? '';
      const respostas = /^ {2}respostas: '?([^'\n]+)'?$/m.exec(topo)?.[1];
      if (respostas === undefined) return;
      const perguntas = PERGUNTAS[pagina];
      if (perguntas === undefined) throw new Error(`${pagina} não aceita respostas de guia`);
      const lidas = decodificarRespostas(respostas, perguntas);
      expect(Object.keys(lidas)).toEqual([...new URLSearchParams(respostas).keys()]);
      for (const p of perguntas) if (lidas[p.id] !== undefined) expect(validar(p, lidas[p.id] ?? '', lidas), p.id).toBeNull();
    });
    it(`${arquivo}: its activity exists`, () => {
      const id = /^atividade: (\S+)$/m.exec(topo)?.[1];
      if (id !== undefined) expect(ATIVIDADES_GUIAS).toHaveProperty(id);
    });
  }
});
