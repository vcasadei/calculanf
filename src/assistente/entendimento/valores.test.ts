import { Big, type BigDecimal } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { tokenizar } from './texto.ts';
import { lerValores } from './valores.ts';

const eq = (a: BigDecimal, b: BigDecimal): boolean => a.compareTo(b) === 0;

const first = <T>(arr: readonly T[]): T => {
  const v = arr.at(0);
  if (v === undefined) throw new Error('Empty array');
  return v;
};

const get = <T>(arr: readonly T[], i: number): T => {
  const v = arr.at(i);
  if (v === undefined) throw new Error('Index ' + String(i) + ' out of bounds');
  return v;
};

describe('lerValores', () => {
  it('20 mil → dinheiro 20000', () => {
    const valores = lerValores(tokenizar('20 mil'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(r.tipo).toBe('dinheiro');
    expect(eq(r.valor, Big(20000))).toBe(true);
  });

  it('20k → 20000', () => {
    const valores = lerValores(tokenizar('20k'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(eq(r.valor, Big(20000))).toBe(true);
  });

  it('20 mil reais → 20000, slice = 20 mil reais', () => {
    const valores = lerValores(tokenizar('20 mil reais'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(eq(r.valor, Big(20000))).toBe(true);
    expect('20 mil reais'.slice(r.inicio, r.fim)).toBe('20 mil reais');
  });

  it('R$ 20.000 → 20000, slice = R$ 20.000', () => {
    const valores = lerValores(tokenizar('R$ 20.000'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(eq(r.valor, Big(20000))).toBe(true);
    expect('R$ 20.000'.slice(r.inicio, r.fim)).toBe('R$ 20.000');
  });

  it('R$ 20.000,00 → 20000.00 (numeric)', () => {
    const valores = lerValores(tokenizar('R$ 20.000,00'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(eq(r.valor, Big(20000))).toBe(true);
  });

  it('20.000 → 20000', () => {
    const valores = lerValores(tokenizar('20.000'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(eq(r.valor, Big(20000))).toBe(true);
  });

  it('1,2 milhão → 1200000', () => {
    const valores = lerValores(tokenizar('1,2 milhão'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(eq(r.valor, Big(1200000))).toBe(true);
  });

  it('1.2 mi → 1200000', () => {
    const valores = lerValores(tokenizar('1.2 mi'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(eq(r.valor, Big(1200000))).toBe(true);
  });

  it('1,5 mi → 1500000', () => {
    const valores = lerValores(tokenizar('1,5 mi'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(eq(r.valor, Big(1500000))).toBe(true);
  });

  it('vinte mil → 20000', () => {
    const valores = lerValores(tokenizar('vinte mil'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(eq(r.valor, Big(20000))).toBe(true);
  });

  it('um milhão e meio → 1500000', () => {
    const valores = lerValores(tokenizar('um milhão e meio'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(eq(r.valor, Big(1500000))).toBe(true);
  });

  it('cento e vinte mil → 120000', () => {
    const valores = lerValores(tokenizar('cento e vinte mil'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(eq(r.valor, Big(120000))).toBe(true);
  });

  it('dois milhões e trezentos mil → 2300000', () => {
    const valores = lerValores(tokenizar('dois milhões e trezentos mil'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(eq(r.valor, Big(2300000))).toBe(true);
  });

  it('duzentos e cem → 300 (cobre ramo cem)', () => {
    const valores = lerValores(tokenizar('duzentos e cem'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(eq(r.valor, Big(300))).toBe(true);
  });

  it('duzentos e cento → 300 (cobre ramo cento)', () => {
    const valores = lerValores(tokenizar('duzentos e cento'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(eq(r.valor, Big(300))).toBe(true);
  });

  it('margem de 30% → percentual 30', () => {
    const valores = lerValores(tokenizar('margem de 30%'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(r.tipo).toBe('percentual');
    expect(eq(r.valor, Big(30))).toBe(true);
  });

  it('30 por cento → percentual 30', () => {
    const valores = lerValores(tokenizar('30 por cento'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(r.tipo).toBe('percentual');
    expect(eq(r.valor, Big(30))).toBe(true);
  });

  it('600 por mês → 600', () => {
    const valores = lerValores(tokenizar('600 por mês'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(eq(r.valor, Big(600))).toBe(true);
  });

  it('tenho 2 sócios e um empregado → nenhum', () => {
    const valores = lerValores(tokenizar('tenho 2 sócios e um empregado'));
    expect(valores).toHaveLength(0);
  });

  it('como fica em 2033? → nenhum', () => {
    const valores = lerValores(tokenizar('como fica em 2033?'));
    expect(valores).toHaveLength(0);
  });

  it('nos últimos 12 meses → nenhum', () => {
    const valores = lerValores(tokenizar('nos últimos 12 meses'));
    expect(valores).toHaveLength(0);
  });

  it('faturo 20 mil por mês, uns 500 mil por ano → 20000 e 500000', () => {
    const valores = lerValores(tokenizar('faturo 20 mil por mês, uns 500 mil por ano'));
    expect(valores).toHaveLength(2);
    expect(eq(get(valores, 0).valor, Big(20000))).toBe(true);
    expect(eq(get(valores, 1).valor, Big(500000))).toBe(true);
  });

  it('100abc → dinheiro 100 (token separa digitos de letras)', () => {
    const valores = lerValores(tokenizar('100abc'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(r.tipo).toBe('dinheiro');
    expect(eq(r.valor, Big(100))).toBe(true);
  });

  it('30 por cento % → percentual 30 (ramo used.has j)', () => {
    const valores = lerValores(tokenizar('30 por cento %'));
    expect(valores).toHaveLength(1);
    const r = first(valores);
    expect(r.tipo).toBe('percentual');
    expect(eq(r.valor, Big(30))).toBe(true);
  });
});
