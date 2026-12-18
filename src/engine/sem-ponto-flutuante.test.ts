import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const FORBIDDEN = [/\bparseFloat\s*\(/, /\bNumber\s*\(/, /\bMath\./];

/**
 * Lists the forbidden floating-point constructs found in a source text.
 * @param source - TypeScript source.
 * @returns The matching snippets.
 */
export function findFloatingPoint(source: string): string[] {
  return FORBIDDEN.flatMap((pattern) => source.match(new RegExp(pattern.source, 'g')) ?? []);
}

describe('no floating point in the engine', () => {
  it('finds a planted example', () => {
    expect(findFloatingPoint('const x = Number("1.1") + Math.round(2) + parseFloat("3");')).toHaveLength(3);
  });

  it('src/engine uses no parseFloat, Number( or Math.', () => {
    const dir = join(import.meta.dirname);
    const offenders = readdirSync(dir)
      .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))
      .flatMap((f) => findFloatingPoint(readFileSync(join(dir, f), 'utf8')).map((m) => `${f}: ${m}`));
    expect(offenders).toEqual([]);
  });
});
