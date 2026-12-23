import { describe, expect, it } from 'vitest';
import { badgeCobertura, badgeParidade, badgeVersao } from './badges.ts';

describe('README badges', () => {
  it('coverage: lines and branches, green only when both reach 90%', () => {
    expect(badgeCobertura({ total: { lines: { pct: 98.04 }, branches: { pct: 92.68 } } })).toEqual({ schemaVersion: 1, label: 'cobertura', message: '98,0% linhas · 92,7% ramos', color: 'brightgreen' });
    expect(badgeCobertura({ total: { lines: { pct: 95 }, branches: { pct: 89.9 } } }).color).toBe('red');
  });

  it('parity: the count of the check-parity output; red on any difference, grey without a count', () => {
    expect(badgeParidade('...\n553/553 respostas iguais às da API oficial.\n')).toMatchObject({ message: '553/553', color: 'brightgreen' });
    expect(badgeParidade('FALHA x\n552/553 respostas iguais às da API oficial.')).toMatchObject({ message: '552/553', color: 'red' });
    expect(badgeParidade('erro')).toMatchObject({ message: 'sem dados', color: 'lightgrey' });
  });

  it('deployed version: short commit and the Brazilian date; malformed input fails', () => {
    expect(badgeVersao('4bbe646a1b2c3d', '2026-12-23T18:00:00Z')).toMatchObject({ label: 'deploy', message: '4bbe646 · 23/12/2026' });
    expect(() => badgeVersao('xyz', '2026-12-23')).toThrow(RangeError);
    expect(() => badgeVersao('4bbe646', 'ontem')).toThrow(RangeError);
  });
});
