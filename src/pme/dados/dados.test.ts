import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DadosInvalidosError, valorEm, type ValorLegal } from '../../comparativo/dados.ts';
import { validarDadosPme } from '../dados.ts';
import { ARQUIVOS_DADOS_PME, dadosPmeOficiais } from './index.ts';
import diretos from './diretos.json' with { type: 'json' };
import pessoa from './pessoa.json' with { type: 'json' };
import versao from './versao.json' with { type: 'json' };

const pasta = new URL('./', import.meta.url);
const ler = (nome: string): string => readFileSync(new URL(nome, pasta), 'utf8').replace(/\r\n/g, '\n');

function hash(conteudos: readonly string[]): string {
  const h = createHash('sha256');
  for (const c of conteudos) h.update(c);
  return h.digest('hex');
}

type Bruto = Record<string, unknown>;
const bruto = (): Bruto => structuredClone({ versao: 'x', diretos, pessoa });
const at = (o: unknown, ...k: (string | number)[]): Bruto => k.reduce<unknown>((a, c) => (a as Bruto)[c], o) as Bruto;

function erro(mudar: (b: Bruto) => void): string {
  const b = bruto();
  mudar(b);
  try {
    validarDadosPme(b);
  } catch (e) {
    expect(e).toBeInstanceOf(DadosInvalidosError);
    return (e as Error).message;
  }
  throw new Error('aceitou dados inválidos');
}

describe('approved data of the small business simulator', () => {
  it('the version covers the current files: change a file, bump versao.json and the CHANGELOG', () => {
    expect(hash(ARQUIVOS_DADOS_PME.map(ler)), 'os dados mudaram: crie uma versão nova em versao.json e registre no CHANGELOG.md').toBe(versao.sha256);
    expect(ler('CHANGELOG.md')).toContain(versao.versao);
  });

  const d = dadosPmeOficiais();

  it('reads the surveyed 2026 values', () => {
    const em = (s: readonly ValorLegal[]) => valorEm(s, '2026-07-01')?.valor.toPlainString();
    expect(em(d.diretos.irpj)).toBe('0.15');
    expect(em(d.diretos.csll)).toBe('0.09');
    expect(em(d.diretos.tetoInss)).toBe('8475.55');
    expect(em(d.pessoa.dependente)).toBe('189.59');
    expect(em(d.pessoa.descontoSimplificado)).toBe('607.20');
    expect(d.pessoa.irpfMensal[0]?.faixas.map((f) => f.aliquota.toPlainString())).toEqual(['0', '0.075', '0.15', '0.225', '0.275']);
    expect(d.pessoa.reducao[0]?.constante.toPlainString()).toBe('978.62');
  });

  it('the INSS ceiling ends with 2026, so 2027 repeats it with a notice', () => {
    expect(valorEm(d.diretos.tetoInss, '2027-07-01')).toBeNull();
  });

  it('every value has an https source', () => {
    const texto = ler('diretos.json') + ler('pessoa.json');
    const urls = [...texto.matchAll(/"url": "([^"]+)"/g)].map((m) => m[1] ?? '');
    expect(urls.length).toBeGreaterThan(15);
    for (const u of urls) expect(u.startsWith('https://')).toBe(true);
  });
});

describe('validarDadosPme', () => {
  it('rejects a value without a source link', () => {
    expect(erro((b) => { at(b, 'diretos', 'irpj', 0, 'fonte').url = 'http://x'; })).toContain('diretos.irpj[0].fonte.url');
  });

  it('rejects brackets out of order or an open bracket before the last', () => {
    expect(erro((b) => { at(b, 'pessoa', 'irpfMensal', 0, 'faixas', 1).ate = '100'; })).toContain('ordem crescente');
    expect(erro((b) => { at(b, 'pessoa', 'irpfMensal', 0, 'faixas', 1).ate = null; })).toContain('só a última faixa');
    expect(erro((b) => { at(b, 'pessoa', 'irpfMensal', 0).faixas = []; })).toContain('não tem faixas');
  });

  it('rejects overlapping tables and an empty list', () => {
    expect(erro((b) => { const t = at(b, 'pessoa', 'irpfMensal') as unknown as Bruto[]; t.push(structuredClone(t[0] as Bruto)); })).toContain('se sobrepõem');
    expect(erro((b) => { at(b, 'pessoa').reducao = []; })).toContain('a lista está vazia');
  });

  it('rejects a reduction whose phase-out ends before the exemption', () => {
    expect(erro((b) => { at(b, 'pessoa', 'reducao', 0).faseAte = '4000'; })).toContain('maior que isencaoAte');
  });
});
