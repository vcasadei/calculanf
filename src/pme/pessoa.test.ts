import { Big } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { dadosPmeOficiais } from './dados/index.ts';
import { Leitor } from './diretos.ts';
import { anual, irpfProlabore, lucroDistribuido } from './pessoa.ts';

const dados = dadosPmeOficiais();
const l = () => new Leitor('2026-07-01');

describe('income tax on pró-labore (spec owner-income)', () => {
  it('Pró-labore up to R$ 5.000,00 in 2026: zero, by the Lei 15.270/2025 reduction (Receita example 3)', () => {
    const r = irpfProlabore(dados, l(), Big('5000'), Big('550'), 0);
    expect(r.simplificado).toBe(true);
    expect([r.base, r.imposto, r.reducao, r.valor].map((v) => v.toPlainString())).toEqual(['4392.80', '312.89', '312.89', '0.00']);
    expect(r.passos.at(-1)?.fonte.artigo).toContain('15.270');
  });

  it('the reduction uses the gross income (Receita example 4: R$ 6.000,00 → R$ 382,88)', () => {
    const r = irpfProlabore(dados, l(), Big('6000'), Big('649.60'), 0);
    expect([r.imposto, r.reducao, r.valor].map((v) => v.toPlainString())).toEqual(['562.63', '179.75', '382.88']);
  });

  it('Pró-labore in the top bracket: INSS at the ceiling deducted, 27,5% and its deduction, no reduction', () => {
    const r = irpfProlabore(dados, l(), Big('11600'), Big('932.31'), 0);
    expect([r.base, r.valor].map((v) => v.toPlainString())).toEqual(['10667.69', '2024.88']);
    expect(r.passos.map((p) => p.rotulo)).toEqual(['Deduções: INSS do sócio e dependentes', 'IRPF pela tabela mensal']);
  });

  it('Optional deductions: R$ 189,59 per dependent', () => {
    const r = irpfProlabore(dados, l(), Big('8000'), Big('880'), 2);
    expect([r.base, r.valor].map((v) => v.toPlainString())).toEqual(['6740.82', '945.00']);
  });

  it('a small pró-labore pays nothing and never a negative tax', () => {
    expect(irpfProlabore(dados, l(), Big('1621'), Big('178.31'), 0).valor.compareTo(Big(0))).toBe(0);
  });

  it('before 2026 there is no reduction', () => {
    expect(irpfProlabore(dados, new Leitor('2025-07-01'), Big('5000'), Big('550'), 0).reducao.toPlainString()).toBe('0');
  });
});

describe('distributed profit', () => {
  const presumido = { regime: 'presumido' as const, lucroPresumido: Big('64000'), tributos: Big('20000') };

  it('Distribution under the thresholds: R$ 25.000,00 a month, R$ 440.000,00 a year, no tax', () => {
    const r = lucroDistribuido(dados, l(), Big('25000'), presumido, Big('440000'));
    expect(r.retencao.toPlainString()).toBe('0');
    expect(r.avisos).toEqual([]);
  });

  it('Monthly distribution above the threshold: 10% on the whole month, offset in the yearly return', () => {
    const r = lucroDistribuido(dados, l(), Big('60000'), presumido, Big('780000'));
    expect(r.retencao.toPlainString()).toBe('6000.00');
    expect(r.avisos).toEqual(['lucro-acima-do-isento', 'retencao-dividendos', 'irpfm-possivel']);
    expect(r.passos.at(-1)?.rotulo).toContain('compensável');
  });

  it('Company without full bookkeeping: above the exempt limit (presumed profit minus all taxes) it warns', () => {
    const r = lucroDistribuido(dados, l(), Big('10000'), { regime: 'presumido', lucroPresumido: Big('9600'), tributos: Big('3000') }, Big('150000'));
    expect(r.isento.toPlainString()).toBe('6600');
    expect(r.avisos).toEqual(['lucro-acima-do-isento']);
  });

  it('Simples: presumption minus the IRPJ share of the DAS (Receita example: R$ 6.224,00)', () => {
    const r = lucroDistribuido(dados, l(), Big('5000'), { regime: 'simples', receita: Big('80000'), presuncao: Big('0.08'), irpjDoDas: Big('176') }, Big('60000'));
    expect(r.isento.toPlainString()).toBe('6224.00');
    expect(r.avisos).toEqual([]);
  });

  it('a loss pays nothing and is flagged', () => {
    const r = lucroDistribuido(dados, l(), Big('-100'), presumido, Big('0'));
    expect(r.lucro.toPlainString()).toBe('0');
    expect(r.avisos).toEqual(['prejuizo']);
  });

  it('anual is 12 months', () => {
    expect(anual(Big('10')).toPlainString()).toBe('120');
  });
});
