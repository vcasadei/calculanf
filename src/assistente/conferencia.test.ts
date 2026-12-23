import { describe, expect, it } from 'vitest';
import { acrescimos } from './conferencia.ts';

describe('acrescimos', () => {
  it('accepts an answer whose numbers and months are in the excerpt', () => {
    expect(acrescimos('Começa em janeiro de 2027, com 0,9%.', 'A CBS começa em Janeiro de 2027 com alíquota de 0,9% e o IBS…')).toEqual([]);
  });

  it('flags a number, a percentage or a month the excerpt does not have', () => {
    expect(acrescimos('A alíquota é 26,5% desde março de 2026.', 'A alíquota de referência será definida em 2026.')).toEqual(['26,5', 'março']);
  });

  it('ignores a trailing period after a number', () => {
    expect(acrescimos('Vale a partir de 2033.', 'a partir de 2033')).toEqual([]);
  });
});
