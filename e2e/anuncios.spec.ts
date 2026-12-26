/**
 * Ads and their notice (change add-monetization, task group 2), on the test build with ads on
 * (`scripts/build-anuncios.ts`). Google is replaced by a fake.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { preparar } from './anuncios-falsos.ts';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const PME = 'perfil=tech&receita=23.456%2C00&uf=SP&regimeAtual=simples&prolabore=1.621%2C00&folha=0&custos=2.000%2C00&compras=500%2C00&iss=2&clientes=empresas&regimeCliente=presumido';

const aviso = (page: Page) => page.locator('.aviso-anuncios');
const anuncios = (page: Page) => page.locator('[data-anuncio]:visible');
const cheios = (page: Page) => page.locator('.anuncio-falso');

test.describe('the notice', () => {
  test('First visit: two personalized ads, the reason for them and the way to donate', async ({ page }) => {
    const pedidos = await preparar(page);
    await page.goto('/');
    await expect(cheios(page)).toHaveCount(2);
    expect(pedidos.length).toBeGreaterThan(0);
    await expect(aviso(page)).toContainText('para manter o projeto em pé');
    expect(await aviso(page).evaluate((e) => getComputedStyle(e).position)).toBe('static');
    await aviso(page).getByRole('link', { name: 'Faça uma doação' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Apoie o projeto' })).toBeVisible();
    await expect(page.locator('#conteudo')).toContainText('Usamos anúncios para manter o projeto em pé.');
  });

  test('pages without ads load nothing from the ad network', async ({ page }) => {
    const pedidos = await preparar(page);
    for (const p of ['/apoie/', '/contato/', '/privacidade/']) {
      await page.goto(p);
      await page.waitForLoadState('load');
      await page.waitForTimeout(700);
    }
    expect(pedidos).toEqual([]);
    await expect(aviso(page)).toHaveCount(0);
  });

  for (const tema of ['light', 'dark'] as const) {
    test(`axe: the notice and the ad spaces (${tema})`, async ({ page }) => {
      await page.addInitScript((t) => { localStorage.setItem('calculanf-theme', t); }, tema);
      await preparar(page);
      await page.goto('/');
      await expect(cheios(page)).toHaveCount(2);
      await page.evaluate(readFileSync(axePath, 'utf8'));
      const violacoes = await page.evaluate(async () => {
        const r = await (window as unknown as { axe: { run: (c: unknown, o: unknown) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }> } })
          .axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
        return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
      });
      expect(violacoes).toEqual([]);
    });
  }
});

test.describe('the ads', () => {
  test('every page: at most two spaces, none inside a calculator, none on contact and legal pages', async ({ page }) => {
    const pasta = 'dist-anuncios';
    const paginas = readdirSync(pasta, { recursive: true, encoding: 'utf8' }).map((p) => p.replaceAll('\\', '/')).filter((p) => p.endsWith('.html'));
    expect(paginas.length).toBeGreaterThan(15);
    expect(existsSync(join(pasta, 'index.html'))).toBe(true);
    for (const p of paginas) {
      const r = await page.evaluate((html) => {
        const d = new DOMParser().parseFromString(html, 'text/html');
        return { total: d.querySelectorAll('[data-anuncio]').length, dentro: d.querySelectorAll('astro-island [data-anuncio], form [data-anuncio]').length };
      }, readFileSync(join(pasta, p), 'utf8'));
      expect(r.total, p).toBeLessThanOrEqual(2);
      expect(r.dentro, p).toBe(0);
      if (/^(contato|sobre|termos|privacidade|cookies|licencas|apoie|assistente|404)/.test(p)) expect(r.total, p).toBe(0);
    }
  });

  test('Slow ad network: the calculator is usable before any ad', async ({ page }) => {
    await preparar(page, { atraso: 15_000 });
    await page.goto('/simulador-pme/');
    await page.locator('#conteudo astro-island:not([ssr])').first().waitFor({ state: 'attached' });
    await page.locator('#conteudo').getByLabel('Quanto você fatura por mês?').fill('10.000,00');
    await expect(page.locator('#conteudo').getByLabel('Quanto você fatura por mês?')).toHaveValue('10.000,00');
    await expect(cheios(page)).toHaveCount(0);
  });

  for (const [nome, script] of [['Ad blocked', null], ['Ad loaded', undefined]] as const) {
    test(`${nome}: the content does not move`, async ({ page }) => {
      const erros: string[] = [];
      page.on('pageerror', (e) => { erros.push(e.message); });
      const pedidos = await preparar(page, { script });
      await page.goto('/');
      const alturas = (): Promise<number[]> => page.locator('[data-anuncio]').evaluateAll((es) => es.map((e) => e.getBoundingClientRect().height));
      const antes = await alturas();
      expect(Math.min(...antes)).toBeGreaterThan(90);
      await expect.poll(() => pedidos.length).toBeGreaterThan(0);
      await page.waitForTimeout(500);
      expect(await alturas()).toEqual(antes);
      expect(erros).toEqual([]);
    });
  }

  test('Result screen and scrolling: no ad is fixed, inside the result or near a button', async ({ page }) => {
    await preparar(page);
    // A reload: the answers are kept and the address is clean.
    await page.goto(`/simulador-pme/#${PME}`);
    await expect(page.locator('#resultado-titulo')).toBeVisible({ timeout: 30_000 });
    await page.reload();
    await expect(page.locator('#resultado-titulo')).toBeVisible({ timeout: 30_000 });
    await expect(cheios(page)).toHaveCount(2);
    const r = await page.evaluate(() => {
      const caixas = [...document.querySelectorAll('.anuncio__bloco')];
      const fixos = caixas.filter((c) => { for (let e: Element | null = c; e !== null; e = e.parentElement) if (['fixed', 'sticky'].includes(getComputedStyle(e).position)) return true; return false; }).length;
      const botoes = [...document.querySelectorAll('#conteudo :is(button, a.botao, a.botao-sec)')].map((b) => b.getBoundingClientRect()).filter((b) => b.width > 1 && b.height > 1);
      const distancia = Math.min(...caixas.flatMap((c) => { const a = c.getBoundingClientRect(); return botoes.map((b) => Math.max(b.top - a.bottom, a.top - b.bottom, b.left - a.right, a.left - b.right)); }));
      return { fixos, distancia, noResultado: document.querySelectorAll('.comparativo [data-anuncio]').length, largura: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    expect(r.fixos).toBe(0);
    expect(r.noResultado).toBe(0);
    expect(r.distancia).toBeGreaterThanOrEqual(32);
    expect(r.largura).toBeLessThanOrEqual(0);
  });

  test('Continha is never over an ad', async ({ page }) => {
    await preparar(page);
    await page.goto('/');
    await page.locator('astro-island:not([ssr]) .continha__botao').waitFor({ state: 'attached' });
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < total; y += 150) {
      await page.evaluate((v) => { window.scrollTo({ top: v, behavior: 'instant' }); }, y);
      await page.evaluate(() => new Promise((f) => { requestAnimationFrame(() => requestAnimationFrame(f)); }));
      const cobre = await page.evaluate(() => {
        const b = document.querySelector('.continha__botao');
        if (b === null || getComputedStyle(b).visibility === 'hidden') return false;
        const c = b.getBoundingClientRect();
        return [...document.querySelectorAll('.anuncio__bloco')].some((a) => { const r = a.getBoundingClientRect(); return r.top < c.bottom && r.bottom > c.top && r.left < c.right && r.right > c.left; });
      });
      expect(cobre, `rolagem ${String(y)}`).toBe(false);
    }
  });

  test('Moving between pages: the next page opens directly', async ({ page }) => {
    await preparar(page);
    await page.goto('/');
    await expect(cheios(page)).toHaveCount(2);
    await page.locator('.ladrilhos a[href="/comparativo"]').click();
    await expect(page).toHaveURL(/\/comparativo\/?$/);
    await expect(page.locator('h1')).toBeInViewport();
  });

  test('Printing: no ads and no notice', async ({ page }) => {
    await preparar(page);
    await page.goto('/');
    await expect(cheios(page)).toHaveCount(2);
    await page.emulateMedia({ media: 'print' });
    await expect(anuncios(page)).toHaveCount(0);
    await expect(aviso(page)).toBeHidden();
  });
});

test.describe('nothing typed reaches the ad network', () => {
  const PAGINAS: [string, string][] = [
    ['/comparativo/', 'atividade=servicos-geral&valor=23.456%2C00&uf=SP'],
    ['/simulador-pme/', PME],
    ['/simulador-empresa/', 'receita=23.456.000%2C00&uf=SP'],
    ['/calculadora-itens/', 'busca=zqmarcador'],
  ];
  const PROIBIDO = /23\.456|receita|valor=|op=|busca|zqmarcador|11222333000181|11\.222\.333/i;

  for (const [pagina, respostas] of PAGINAS) {
    test(`Shared link opened: ${pagina} shows no ads in that view, and a reload shows them clean`, async ({ page }) => {
      const pedidos = await preparar(page);
      await page.goto(`${pagina}#${respostas}`);
      await expect.poll(() => new URL(page.url()).hash).toBe('');
      await page.waitForTimeout(1500);
      expect(pedidos).toEqual([]);
      await expect(anuncios(page)).toHaveCount(0);
      await page.reload();
      await expect(cheios(page)).toHaveCount(2);
      await expect.poll(() => pedidos.length).toBeGreaterThanOrEqual(3);
      for (const p of pedidos) expect(decodeURIComponent(p)).not.toMatch(PROIBIDO);
    });
  }

  test('Ad request inspected: amounts and CNPJ typed with ads on the page', async ({ page }) => {
    const pedidos = await preparar(page);
    await page.goto('/simulador-pme/');
    await expect(cheios(page)).toHaveCount(2);
    await page.locator('#conteudo').getByLabel('Quanto você fatura por mês?').fill('23.456,00');
    await page.getByText('Preencher com meu CNPJ (opcional)').click();
    await page.getByLabel('CNPJ', { exact: true }).fill('11.222.333/0001-81');
    await page.waitForTimeout(500);
    expect(page.url()).not.toMatch(PROIBIDO);
    await page.goto('/calculadora-itens/');
    await expect.poll(() => pedidos.length).toBeGreaterThanOrEqual(6);
    for (const p of pedidos) expect(decodeURIComponent(p)).not.toMatch(PROIBIDO);
  });
});
