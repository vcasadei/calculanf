import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { collectPortedFiles, parsePorts, PORTED_FOLDERS, type PortedFile } from './ported-files.ts';

describe('parsePorts', () => {
  it('reads full paths, names relative to the previous folder, globs and notes', () => {
    const header = `/**
 * Something.
 * Ports: src/main/java/a/b/One.java,
 * Two.java, sub/Three.java (a note, with a comma),
 * src/main/java/c/*.java
 */
export const x = 1;`;
    expect(parsePorts(header)).toEqual(['src/main/java/a/b/One.java', 'src/main/java/a/b/Two.java', 'src/main/java/a/b/sub/Three.java', 'src/main/java/c/*.java']);
  });

  it('returns nothing without a header', () => {
    expect(parsePorts('/** No ports. */')).toEqual([]);
  });
});

describe('scripts/ported-files.json', () => {
  it('matches the "Ports:" header comments in src/engine and src/data (run npm run ported:update)', () => {
    const stored = JSON.parse(readFileSync('scripts/ported-files.json', 'utf8')) as PortedFile[];
    expect(stored).toEqual(collectPortedFiles(PORTED_FOLDERS));
  });

  it('lists the main calculation services', () => {
    const all = collectPortedFiles(PORTED_FOLDERS).flatMap((f) => f.ports);
    for (const name of ['CalculoCbsIbsService.java', 'CalculoImpostoSeletivoService.java', 'ProcessamentoItemService.java', 'CalculadoraService.java']) {
      expect(all.some((p) => p.endsWith(`/${name}`)), name).toBe(true);
    }
  });
});
