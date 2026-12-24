import { describe, expect, it } from 'vitest';
import { normalizar, tokenizar } from './texto.ts';

describe('normalizar', () => {
  it('removes accents and lowercases', () => {
    expect(normalizar('Faturo R$ 20.000,00/mês.')).toBe('faturo r$ 20.000,00/mes.');
  });

  it('handles São Paulo', () => {
    expect(normalizar('São Paulo')).toBe('sao paulo');
  });

  it('handles already lowercase without accents', () => {
    expect(normalizar('abc')).toBe('abc');
  });
});

describe('tokenizar', () => {
  it('Faturo R$ 20.000,00/mês. → faturo, r$, 20.000,00, /, mes, .', () => {
    const tokens = tokenizar('Faturo R$ 20.000,00/mês.');
    expect(tokens.map((t) => t.texto)).toEqual(['faturo', 'r$', '20.000,00', '/', 'mes', '.']);
    // Verify original slices
    const get = (i: number) => {
      const t = tokens.at(i);
      if (t === undefined) throw new Error('Index ' + String(i) + ' out of bounds');
      return t;
    };
    expect('Faturo R$ 20.000,00/mês.'.slice(get(0).inicio, get(0).fim)).toBe('Faturo');
    expect('Faturo R$ 20.000,00/mês.'.slice(get(1).inicio, get(1).fim)).toBe('R$');
    expect('Faturo R$ 20.000,00/mês.'.slice(get(2).inicio, get(2).fim)).toBe('20.000,00');
    expect('Faturo R$ 20.000,00/mês.'.slice(get(3).inicio, get(3).fim)).toBe('/');
    expect('Faturo R$ 20.000,00/mês.'.slice(get(4).inicio, get(4).fim)).toBe('mês');
    expect('Faturo R$ 20.000,00/mês.'.slice(get(5).inicio, get(5).fim)).toBe('.');
  });

  it('15k → 15, k', () => {
    const tokens = tokenizar('15k');
    expect(tokens.map((t) => t.texto)).toEqual(['15', 'k']);
  });

  it('20mil → 20, mil', () => {
    const tokens = tokenizar('20mil');
    expect(tokens.map((t) => t.texto)).toEqual(['20', 'mil']);
  });

  it('Pró-labore → pro-labore', () => {
    const tokens = tokenizar('Pró-labore');
    expect(tokens.map((t) => t.texto)).toEqual(['pro-labore']);
  });

  it('São Paulo → sao, paulo', () => {
    const tokens = tokenizar('São Paulo');
    expect(tokens.map((t) => t.texto)).toEqual(['sao', 'paulo']);
  });

  it('margem de 30% → margem, de, 30, %', () => {
    const tokens = tokenizar('margem de 30%');
    expect(tokens.map((t) => t.texto)).toEqual(['margem', 'de', '30', '%']);
  });

  it('30 por cento → 30, por, cento', () => {
    const tokens = tokenizar('30 por cento');
    expect(tokens.map((t) => t.texto)).toEqual(['30', 'por', 'cento']);
  });

  it('ignores spaces and other symbols', () => {
    const tokens = tokenizar('  faturo  ');
    expect(tokens.map((t) => t.texto)).toEqual(['faturo']);
  });

  it('handles punctuation tokens', () => {
    const tokens = tokenizar('gasto ; custo !');
    expect(tokens.map((t) => t.texto)).toEqual(['gasto', ';', 'custo', '!']);
  });
});
