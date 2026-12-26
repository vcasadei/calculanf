/**
 * The privacy texts follow the ads switch (change add-monetization, task 4.2). Reads the built
 * pages: `dist/` (the live site) and `dist-anuncios/` (the test build with ads on).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { SITE } from '../src/lib/anuncios.ts';
import { FRASES_SEM_ANUNCIOS } from '../src/lib/textos-privacidade.ts';

/** Every page of a build: its path and its text, meta description included. */
function paginas(pasta: string): [string, string][] {
  return readdirSync(pasta, { recursive: true, encoding: 'utf8' }).filter((p) => p.endsWith('.html')).map((p) => [
    p.replaceAll('\\', '/'),
    readFileSync(join(pasta, p), 'utf8').replace(/<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' '),
  ]);
}
const texto = (pasta: string, pagina: string): string => paginas(pasta).find(([p]) => p === `${pagina}/index.html`)?.[1] ?? '';

test('with ads on, no page keeps a promise that ads would break', () => {
  const todas = paginas('dist-anuncios');
  expect(todas.length).toBeGreaterThan(15);
  for (const [p, t] of todas) expect(FRASES_SEM_ANUNCIOS.exec(t.replace(/<[^>]*>/g, ''))?.[0], p).toBeUndefined();
});

test('with ads on, the cookies and privacy pages list the cookies and link to Google', () => {
  for (const c of ['__gads', '__gpi', '__eoi', 'IDE', 'test_cookie']) expect(texto('dist-anuncios', 'cookies')).toContain(`<code>${c}</code>`);
  const privacidade = texto('dist-anuncios', 'privacidade');
  expect(privacidade).toContain('https://policies.google.com/technologies/partner-sites');
  expect(privacidade).toContain('https://adssettings.google.com');
  expect(privacidade).toContain('conseguiria ler o que está nela');
  expect(privacidade).toContain('para manter o projeto em pé');
  expect(privacidade).toContain('href="/apoie"');
});

test('while ads are off, the site keeps its texts', () => {
  test.skip(SITE.ligados, 'ads are on');
  expect(texto('dist', 'privacidade')).toContain('nunca saem do seu navegador');
  expect(texto('dist', 'cookies')).toContain('apenas cookies essenciais');
  for (const [p, t] of paginas('dist')) expect(/AdSense(?!-)|Usamos anúncios/.exec(t)?.[0], p).toBeUndefined();
});
