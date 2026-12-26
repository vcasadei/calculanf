/**
 * The privacy texts follow the ads switch (change add-monetization, task 4.2). Reads the built
 * pages: `dist/` (the live site) and `dist-anuncios/` (the test build with ads on).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { SITE } from '../src/lib/anuncios.ts';
import { FRASES_SEM_ANUNCIOS } from '../src/lib/textos-privacidade.ts';

/** What a page says: the text people read, the meta description, and the raw HTML for links and codes. */
interface Pagina { caminho: string; texto: string; html: string }

/** Every page of a build, read by the browser's own HTML parser. */
async function paginas(page: Page, pasta: string): Promise<Pagina[]> {
  const arquivos = readdirSync(pasta, { recursive: true, encoding: 'utf8' }).filter((p) => p.endsWith('.html'));
  const lidas: Pagina[] = [];
  for (const p of arquivos) {
    const r = await page.evaluate((fonte) => {
      const d = new DOMParser().parseFromString(fonte, 'text/html');
      for (const e of d.querySelectorAll('script, style')) e.remove();
      const descricao = d.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';
      return { texto: `${d.title} ${descricao} ${d.body.textContent}`.replace(/\s+/g, ' '), html: d.body.innerHTML };
    }, readFileSync(join(pasta, p), 'utf8'));
    lidas.push({ caminho: p.replaceAll('\\', '/'), ...r });
  }
  return lidas;
}
const achar = (todas: Pagina[], pagina: string): Pagina => {
  const p = todas.find((x) => x.caminho === `${pagina}/index.html`);
  if (p === undefined) throw new Error(`página ausente: ${pagina}`);
  return p;
};

test('with ads on, no page keeps a promise that ads would break', async ({ page }) => {
  const todas = await paginas(page, 'dist-anuncios');
  expect(todas.length).toBeGreaterThan(15);
  for (const { caminho, texto } of todas) expect(FRASES_SEM_ANUNCIOS.exec(texto)?.[0], caminho).toBeUndefined();
});

test('with ads on, the cookies and privacy pages list the cookies and link to Google', async ({ page }) => {
  const todas = await paginas(page, 'dist-anuncios');
  for (const c of ['__gads', '__gpi', '__eoi', 'IDE', 'test_cookie']) expect(achar(todas, 'cookies').html).toContain(`<code>${c}</code>`);
  const privacidade = achar(todas, 'privacidade');
  for (const l of ['https://policies.google.com/technologies/partner-sites', 'https://adssettings.google.com', 'href="/apoie"']) expect(privacidade.html).toContain(l);
  for (const t of ['conseguiria ler o que está nela', 'para manter o projeto em pé']) expect(privacidade.texto).toContain(t);
});

test('while ads are off, the site keeps its texts', async ({ page }) => {
  test.skip(SITE.ligados, 'ads are on');
  const todas = await paginas(page, 'dist');
  expect(achar(todas, 'privacidade').texto).toContain('nunca saem do seu navegador');
  expect(achar(todas, 'cookies').texto).toContain('apenas cookies essenciais');
  for (const { caminho, texto } of todas) expect(/AdSense|Usamos anúncios/.exec(texto)?.[0], caminho).toBeUndefined();
});
