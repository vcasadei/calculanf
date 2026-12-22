import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { anoDaTransicao } from '../transicao.ts';
import { valorEm } from '../dados.ts';
import { ARQUIVOS_DADOS, dadosOficiais } from './index.ts';
import versao from './versao.json' with { type: 'json' };

const pasta = new URL('./', import.meta.url);
const ler = (nome: string): string => readFileSync(new URL(nome, pasta), 'utf8').replace(/\r\n/g, '\n');

/** SHA-256 of the data files, in order, with Unix line ends (so a Windows checkout gives the same hash). */
function hashDados(conteudos: readonly string[]): string {
  const h = createHash('sha256');
  for (const c of conteudos) h.update(c);
  return h.digest('hex');
}

describe('approved legal data (spec legacy-vs-new-comparison, data files)', () => {
  const conteudos = ARQUIVOS_DADOS.map(ler);

  it('the version covers the current files: change a file, bump versao.json and the CHANGELOG', () => {
    expect(hashDados(conteudos), 'os dados mudaram: crie uma versão nova em versao.json e registre no CHANGELOG.md').toBe(versao.sha256);
    expect(ler('CHANGELOG.md')).toContain(versao.versao);
  });

  it('Senate fixes the rates: changing a rate changes the hash, so a new version is required and shown', () => {
    const mudado = conteudos.map((c, i) => (i === 0 ? c.replace('"0.105"', '"0.110"') : c));
    expect(hashDados(mudado)).not.toBe(versao.sha256);
    expect(dadosOficiais().versao).toBe(versao.versao);
  });

  const dados = dadosOficiais();

  it('validates, with every year 2026–2033 and every value linked to its source', () => {
    expect(dados.transicao.map((t) => t.ano)).toEqual([2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]);
    for (const t of dados.transicao) for (const f of t.fundamentos) expect(f.url).toMatch(/^https:\/\//);
  });

  it('2026 reads the official tables; 2027 CBS is 10,5% − 0,1 point by law; 2033 adds up to the 26,5% ceiling', () => {
    expect(anoDaTransicao(dados, 2026).aliquotas).toBeNull();
    const a27 = anoDaTransicao(dados, 2027).aliquotas;
    expect([a27?.cbs.valor.toPlainString(), a27?.cbs.tipo, a27?.ibsEstadual.valor.toPlainString()]).toEqual(['0.104', 'lei', '0.0005']);
    expect(anoDaTransicao(dados, 2028).aliquotas?.cbs.tipo).toBe('referencia');
    const a33 = anoDaTransicao(dados, 2033).aliquotas;
    expect(a33?.cbs.valor.add(a33.ibsEstadual.valor).add(a33.ibsMunicipal.valor).toPlainString()).toBe('0.265');
    expect(anoDaTransicao(dados, 2030).fatorIcmsIss.toPlainString()).toBe('0.8');
    expect(anoDaTransicao(dados, 2033).fatorIcmsIss.toPlainString()).toBe('0');
  });

  it('ICMS: 26 states (MT is typed by the visitor), the general poverty-fund surcharge in RJ, AL and SE', () => {
    expect(Object.keys(dados.icms)).toHaveLength(26);
    expect(dados.icms.MT).toBeUndefined();
    expect(valorEm(dados.icms.RJ ?? [], '2026-07-01')?.valor.toPlainString()).toBe('0.22');
    expect(valorEm(dados.icms.AL ?? [], '2026-03-01')?.valor.toPlainString()).toBe('0.2');
    expect(valorEm(dados.icms.AL ?? [], '2026-07-01')?.valor.toPlainString()).toBe('0.215');
    expect(valorEm(dados.icms.SP ?? [], '2027-07-01')).toBeNull();
  });

  it('legacy rates', () => {
    const l = dados.legado;
    expect([l.pisCumulativo, l.cofinsCumulativo, l.pisNaoCumulativo, l.cofinsNaoCumulativo, l.issMinimo, l.issMaximo].map((s) => s[0]?.valor.toPlainString()))
      .toEqual(['0.0065', '0.03', '0.0165', '0.076', '0.02', '0.05']);
  });
});
