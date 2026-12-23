import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findFloatingPoint } from '../engine/sem-ponto-flutuante.test.ts';

describe('no floating point in the invoice item calculator', () => {
  it('src/itens uses no parseFloat, Number( or Math.', () => {
    const dir = join(import.meta.dirname);
    const offenders = readdirSync(dir)
      .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))
      .flatMap((f) => findFloatingPoint(readFileSync(join(dir, f), 'utf8')).map((m) => `${f}: ${m}`));
    expect(offenders).toEqual([]);
  });
});
