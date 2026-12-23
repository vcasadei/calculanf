/**
 * Usage analytics (change add-usage-analytics, task 2.2): no cookie or storage from analytics, no
 * request with typed values or the URL fragment, and the site works with the providers blocked.
 */
import { expect, test, type Page } from '@playwright/test';

/** A fake Umami that records what the site hands to it. */
const UMAMI_FALSO = 'window.__eventos = []; window.umami = { track: function (n, d) { window.__eventos.push([n, d]); } };';
const HASH = '#perfil=tech&receita=20.000%2C00&uf=SP&regimeAtual=simples&prolabore=1.621%2C00&folha=0&custos=2.000%2C00&compras=500%2C00&iss=2&clientes=empresas&regimeCliente=presumido';

async function simular(page: Page): Promise<void> {
  await page.goto(`/simulador-pme/${HASH}`);
  await expect(page.locator('#resultado-titulo')).toBeVisible({ timeout: 30_000 });
}

test.describe('medição anônima', () => {
  test('one simulation event with allowed values only, no cookie, no storage, nothing typed sent', async ({ page, context }) => {
    const pedidos: string[] = [];
    page.on('request', (r) => { pedidos.push(`${r.url()} ${r.postData() ?? ''}`); });
    await page.route('https://cloud.umami.is/script.js', (r) => r.fulfill({ contentType: 'text/javascript', body: UMAMI_FALSO }));
    await simular(page);
    await page.waitForTimeout(3500);
    const eventos = await page.evaluate(() => (window as unknown as { __eventos: [string, Record<string, string>][] }).__eventos);
    expect(eventos).toEqual([['simulacao', { modo: 'formulario', calculadora: 'pme', perfil: 'tech', categoria: expect.stringMatching(/^(mei|simples-dentro|simples-fora|presumido)$/) as unknown as string }]]);
    expect(await context.cookies()).toEqual([]);
    const chaves = await page.evaluate(() => Object.keys(localStorage).filter((k) => !k.startsWith('calculanf-')));
    expect(chaves).toEqual([]);
    expect(pedidos.filter((p) => p.includes('20.000') || p.includes('receita=') || p.includes('1.621'))).toEqual([]);
  });

  test('"Não sei" sends the question id only', async ({ page }) => {
    await page.route('https://cloud.umami.is/script.js', (r) => r.fulfill({ contentType: 'text/javascript', body: UMAMI_FALSO }));
    await page.goto(`/simulador-pme/${HASH.replace('prolabore=1.621%2C00&', '')}`);
    await page.locator('astro-island:not([ssr])').first().waitFor({ state: 'attached', timeout: 30_000 });
    await page.locator('.campo').filter({ hasText: 'Quanto você tira de pró-labore por mês?' }).locator('.campo__naosei-botao').click();
    await page.getByRole('button', { name: /^Continuar sem saber/ }).first().click();
    const eventos = await page.evaluate(() => (window as unknown as { __eventos: [string, Record<string, string>][] }).__eventos);
    const naoSei = eventos.filter(([n]) => n === 'nao-sei');
    expect(naoSei).toHaveLength(1);
    expect(Object.keys(naoSei[0]?.[1] ?? {}).sort()).toEqual(['calculadora', 'pergunta']);
    expect(naoSei[0]?.[1]).toEqual({ calculadora: 'pme', pergunta: 'prolabore' });
  });

  test('the site works with the analytics providers blocked', async ({ page }) => {
    await page.route(/cloud\.umami\.is|cloudflareinsights\.com/, (r) => r.abort());
    await simular(page);
    await expect(page.locator('.pme__destaque')).toBeVisible();
  });
});
