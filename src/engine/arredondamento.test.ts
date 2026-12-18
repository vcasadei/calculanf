import { Big } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import {
  arredondarAliquota,
  arredondarAliquotaPublicada,
  arredondarValorFiscal,
  dividir,
  formatarAliquota,
  formatarMoeda,
  formatarQuantidade,
  fracaoParaPercentual,
  multiplicar,
  percentualParaFracao,
  ratearValorFiscal,
  subtrair,
  totalizar,
} from './arredondamento.ts';

const s = (v: { toPlainString(): string } | null) => v?.toPlainString() ?? null;

describe('exact arithmetic', () => {
  it('multiplies, subtracts and adds without rounding, null-safe', () => {
    expect(s(multiplicar(Big('247.30'), Big('0.084')))).toBe('20.77320');
    expect(s(subtrair(Big('1'), Big('0.0001')))).toBe('0.9999');
    expect(multiplicar(null, Big('1'))).toBeNull();
    expect(subtrair(Big('1'), null)).toBeNull();
    expect(s(totalizar([Big('0.12'), Big('0.12'), Big('20.77')]))).toBe('21.01');
    expect(s(totalizar([]))).toBe('0');
  });

  it('divides with 34 significant digits, HALF_EVEN', () => {
    expect(s(dividir(Big('1'), Big('3')))).toBe('0.3333333333333333333333333333333333');
    expect(s(dividir(Big('2'), Big('3')))).toBe('0.6666666666666666666666666666666667');
    expect(dividir(null, Big('3'))).toBeNull();
    expect(() => dividir(Big('1'), Big('0'))).toThrow();
  });

  it('moves between percentage points and fractions exactly', () => {
    expect(s(percentualParaFracao(Big('1.25')))).toBe('0.0125');
    expect(s(fracaoParaPercentual(Big('0.006132')))).toBe('0.6132');
    expect(percentualParaFracao(null)).toBeNull();
    expect(fracaoParaPercentual(null)).toBeNull();
  });
});

describe('published numbers', () => {
  it('Half-even rounding: an exact half cent goes to the even neighbor', () => {
    expect(s(arredondarValorFiscal(Big('2.345')))).toBe('2.34');
    expect(s(arredondarValorFiscal(Big('2.355')))).toBe('2.36');
    expect(s(arredondarValorFiscal(Big('2.3451')))).toBe('2.35');
    expect(arredondarValorFiscal(null)).toBeNull();
  });

  it('rounds published rates to 4 places and layout rates to the given places', () => {
    expect(s(arredondarAliquotaPublicada(Big('1.68393793783894')))).toBe('1.6839');
    expect(arredondarAliquotaPublicada(null)).toBeNull();
    expect(s(arredondarAliquota(Big('0.125'), 2))).toBe('0.12');
    expect(s(arredondarAliquota(Big('0.125'), null))).toBe('0.125');
  });

  it('splits a value into parts that add up to the rounded total', () => {
    const partes = ratearValorFiscal([Big('0.333'), Big('0.333'), Big('0.334')]).map((p) => p.toPlainString());
    expect(partes).toEqual(['0.33', '0.33', '0.34']);
    const empate = ratearValorFiscal([Big('0.005'), Big('0.005')]).map((p) => p.toPlainString());
    expect(empate).toEqual(['0.01', '0.00']);
    const centavo = ratearValorFiscal([Big('0.015'), Big('0.015')]).map((p) => p.toPlainString());
    expect(centavo).toEqual(['0.02', '0.01']);
  });
});

describe('presentation', () => {
  it('formats money with exactly 2 places', () => {
    expect(formatarMoeda(Big('804.37'))).toBe('804.37');
    expect(formatarMoeda(Big('200'))).toBe('200.00');
  });

  it('Trailing zeros preserved: rates keep 2 to 4 places', () => {
    expect(formatarAliquota(Big('0.2080'))).toBe('0.208');
    expect(formatarAliquota(Big('0.2000'))).toBe('0.20');
    expect(formatarAliquota(Big('60.0000'))).toBe('60.00');
    expect(formatarAliquota(Big('0.9000'))).toBe('0.90');
    expect(formatarAliquota(Big('1.68393793783894'))).toBe('1.6839');
  });

  it('formats quantities as integers when possible', () => {
    expect(formatarQuantidade(Big('1000'))).toBe('1000');
    expect(formatarQuantidade(Big('1000.000'))).toBe('1000');
    expect(formatarQuantidade(Big('55.55'))).toBe('55.5500');
    expect(formatarQuantidade(Big('1E+3'))).toBe('1000');
  });
});
