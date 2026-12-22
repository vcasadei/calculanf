/**
 * Checks the built site (`npm run build` first): every internal link, stylesheet, script and
 * image of every page exists in `dist/`, and no inline script carries template-literal debris.
 * A layout that linked to CSS Astro never built shipped the whole site unstyled.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const DIST = 'dist';

function paginas(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) return paginas(caminho);
    return nome.endsWith('.html') ? [caminho] : [];
  });
}

/** True when an internal URL resolves to a file of the built site. */
function existe(url: string): boolean {
  const caminho = decodeURIComponent(url.split(/[?#]/)[0] ?? '');
  const alvo = join(DIST, caminho);
  return existsSync(alvo) && (statSync(alvo).isFile() || existsSync(join(alvo, 'index.html')));
}

describe.skipIf(!existsSync(DIST))('built site', () => {
  const lista = paginas(DIST);

  it('has pages', () => {
    expect(lista.length).toBeGreaterThan(0);
  });

  it.each(lista)('%s links only to files that exist', (pagina) => {
    const html = readFileSync(pagina, 'utf8');
    const urls = [...html.matchAll(/\b(?:href|src)="(\/[^"]*)"/g)].map((m) => m[1] ?? '').filter((u) => !u.startsWith('//'));
    expect(urls.filter((u) => !existe(u))).toEqual([]);
  });

  it.each(lista)('%s has no broken inline script', (pagina) => {
    const html = readFileSync(pagina, 'utf8');
    const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1] ?? '');
    for (const s of scripts) expect(s.trimStart().startsWith('{`')).toBe(false);
  });
});

describe.skipIf(!existsSync(DIST))('built text', () => {
  it.each(paginas(DIST))('%s keeps the space between a word and a link', (pagina) => {
    const html = readFileSync(pagina, 'utf8');
    expect(html.match(/[\p{L},]<a [^>]*>[^<]{0,30}/gu) ?? []).toEqual([]);
  });
});
