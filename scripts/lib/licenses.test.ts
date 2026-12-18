/** Scenario "Notices available" at the file level: LICENSES/ holds every notice the site must show. */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const PASTA = 'LICENSES';
// Line endings depend on the git checkout, so compare text with LF only.
const lf = (texto: string) => texto.replaceAll('\r\n', '\n');
const ler = (arquivo: string) => lf(readFileSync(join(PASTA, arquivo), 'utf8'));
const pacote = JSON.parse(readFileSync('package.json', 'utf8')) as { dependencies: Record<string, string> };

describe('license notices', () => {
  it('includes the Receita repository MIT notice', () => {
    const aviso = ler('receita-federal-calculadora-rtc.txt');
    expect(aviso).toMatch(/^MIT License/);
    expect(aviso).toContain('Copyright (c) 2026 Receita Federal do Brasil');
  });

  it.each(Object.keys(pacote.dependencies))('includes the notice of the bundled library %s, identical to the installed one', (nome) => {
    expect(existsSync(join(PASTA, `${nome}.txt`))).toBe(true);
    expect(ler(`${nome}.txt`)).toBe(lf(readFileSync(join('node_modules', nome, 'LICENSE'), 'utf8')));
    expect(ler('README.md')).toContain(`${nome}.txt`);
  });

  it('includes the GPL-2.0 with Classpath Exception notice of bigdecimal.js', () => {
    const aviso = ler('bigdecimal.js.txt');
    expect(aviso).toContain('GNU General Public License');
    expect(aviso).toContain('CLASSPATH');
  });

  it('includes the SQLite notice, compiled into sql.js', () => {
    expect(ler('sqlite.txt')).toContain('public domain');
  });
});
