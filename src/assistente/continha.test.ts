import { describe, expect, it } from 'vitest';
import { ANIMACOES, DESCRICOES, proximaAnimacao, type EstadoContinha } from './continha.ts';

const estados = Object.keys(ANIMACOES) as EstadoContinha[];

describe('proximaAnimacao', () => {
  it('has three animations and a description for each of the six states', () => {
    expect(estados).toHaveLength(6);
    for (const e of estados) {
      expect(new Set(ANIMACOES[e]).size).toBe(3);
      expect(DESCRICOES[e]).toMatch(/^Continha/);
    }
  });

  it('draws among the three when nothing played before', () => {
    expect(proximaAnimacao('pronta', null, () => 0)).toBe('a1');
    expect(proximaAnimacao('pronta', null, () => 0.5)).toBe('a2');
    expect(proximaAnimacao('pronta', null, () => 0.99)).toBe('a3');
  });

  it('never repeats the last animation', () => {
    for (const e of estados) {
      for (const ultima of ANIMACOES[e]) {
        for (const r of [0, 0.3, 0.6, 0.999]) expect(proximaAnimacao(e, ultima, () => r)).not.toBe(ultima);
      }
    }
  });

  it('stays in range when the draw returns 1', () => {
    expect(proximaAnimacao('achei', 'e1', () => 1)).toBe('e3');
  });

  it('ignores a last animation of another state', () => {
    expect(proximaAnimacao('naosei', 'a1', () => 0)).toBe('f1');
  });

  it('uses Math.random by default', () => {
    expect(ANIMACOES.pensando).toContain(proximaAnimacao('pensando', null));
  });
});
