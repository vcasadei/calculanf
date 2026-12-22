import { describe, expect, it } from 'vitest';
import { formaDoBotao, QUANTAS_FORMAS } from './formas.ts';

describe('formaDoBotao', () => {
  it('gives the same label the same shape, whatever the spaces around it', () => {
    expect(formaDoBotao('Copiar link')).toBe(formaDoBotao('  Copiar link '));
  });

  it('stays within the defined shapes', () => {
    for (const r of ['Anterior', 'Próxima', 'Formulário', 'Uma pergunta por vez', 'Imprimir', '']) {
      const n = formaDoBotao(r);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(QUANTAS_FORMAS);
    }
  });

  it('never repeats the shape of the button before it', () => {
    for (const r of ['Anterior', 'Próxima', 'Imprimir', 'Copiar link', 'Tentar de novo']) {
      const n = formaDoBotao(r);
      const outra = formaDoBotao(r, n);
      expect(outra).not.toBe(n);
      expect(outra).toBeGreaterThanOrEqual(1);
      expect(outra).toBeLessThanOrEqual(QUANTAS_FORMAS);
    }
  });

  it('spreads common labels over several shapes', () => {
    const rotulos = ['Anterior', 'Próxima', 'Formulário', 'Uma pergunta por vez', 'Imprimir', 'Copiar link', 'Tentar de novo', 'Ver resultado'];
    expect(new Set(rotulos.map((r) => formaDoBotao(r))).size).toBeGreaterThanOrEqual(3);
  });
});
