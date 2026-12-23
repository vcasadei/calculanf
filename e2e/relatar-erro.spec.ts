/**
 * "Relatar um erro" end to end (change add-error-report, task 3.1). Turnstile and the forms
 * Worker are replaced by fakes: the test checks what the page sends, not GitHub.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test, type Page } from '@playwright/test';
import versaoComparativo from '../src/comparativo/dados/versao.json' with { type: 'json' };

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const HASH = '#perfil=tech&receita=20.000%2C00&uf=SP&regimeAtual=simples&prolabore=1.621%2C00&folha=0&custos=2.000%2C00&compras=500%2C00&iss=2&clientes=empresas&regimeCliente=presumido';

const TURNSTILE_FALSO = `window.turnstile = { render: function (el, o) { setTimeout(function () { o.callback('tok-teste'); }, 0); return 'w1'; }, reset: function () {} };`;

async function preparar(page: Page, resposta: { status: number; corpo: unknown } = { status: 200, corpo: { ok: true, numero: 123, url: 'https://github.com/vcasadei/calculanf/issues/123' } }): Promise<Record<string, unknown>[]> {
  const enviados: Record<string, unknown>[] = [];
  await page.route('https://challenges.cloudflare.com/turnstile/**', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: TURNSTILE_FALSO }));
  await page.route('**/api/forms', async (r) => {
    enviados.push(r.request().postDataJSON() as Record<string, unknown>);
    await r.fulfill({ status: resposta.status, contentType: 'application/json', body: JSON.stringify(resposta.corpo) });
  });
  return enviados;
}

/** Phones have the entry in the "Sumário" menu; wider screens in the top bar. */
const noCelular = (page: Page): boolean => (page.viewportSize()?.width ?? 0) < 1100;
const relatar = (page: Page) => (noCelular(page) ? page.locator('#sumario button[data-relatar]') : page.locator('.nav__relatar'));
/** The element that keeps the focus after the report closes. */
const origem = (page: Page) => (noCelular(page) ? page.locator('#abrir-menu') : page.locator('.nav__relatar'));

/** Opens the report as a visitor does: on phones, through the menu first. */
async function abrirRelato(page: Page): Promise<void> {
  if (noCelular(page)) await page.locator('#abrir-menu').click();
  await relatar(page).click();
}

/** Opens a page and waits until the report island is hydrated (`client:idle`). */
async function ir(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await page.locator('astro-island:not([ssr]) dialog.relato').waitFor({ state: 'attached' });
}
const folha = (page: Page) => page.getByRole('dialog', { name: 'Relatar um erro' });

test.describe('relatar erro', () => {
  test('Visitor opens the report: the dialog takes the focus, Esc closes it and the focus goes back to the button', async ({ page }) => {
    await preparar(page);
    await ir(page, '/');
    await abrirRelato(page);
    await expect(folha(page)).toBeVisible();
    await expect(page.getByLabel('O que deu errado?')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(folha(page)).toBeHidden();
    await expect(origem(page)).toBeFocused();
    await abrirRelato(page);
    await page.getByRole('button', { name: 'Fechar' }).click();
    await expect(folha(page)).toBeHidden();
  });

  test('Phone and desktop: a bottom sheet up to 90% of the screen on phones', async ({ page }) => {
    await preparar(page);
    await ir(page, '/sobre/');
    await abrirRelato(page);
    await page.waitForTimeout(600);
    const tela = page.viewportSize() ?? { width: 0, height: 0 };
    const caixa = await folha(page).boundingBox();
    expect(caixa).not.toBeNull();
    if (caixa === null) return;
    if (tela.width <= 640) {
      expect(Math.round(caixa.width)).toBe(tela.width);
      expect(caixa.height).toBeLessThanOrEqual(tela.height * 0.9 + 1);
    }
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
  });

  test('Report from a simulation: the page goes without the answers, and the issue link is shown', async ({ page }) => {
    const enviados = await preparar(page);
    await ir(page, `/simulador-pme/${HASH}`);
    await abrirRelato(page);
    await page.getByLabel('O que deu errado?').fill('O total do Simples parece alto');
    await page.getByRole('button', { name: 'Enviar' }).click();
    await expect(page.getByText('Obrigado! Seu relato virou a')).toBeVisible();
    await expect(page.getByRole('link', { name: 'issue #123' })).toHaveAttribute('href', 'https://github.com/vcasadei/calculanf/issues/123');
    expect(enviados).toHaveLength(1);
    expect(enviados[0]).toMatchObject({ acao: 'erro', token: 'tok-teste', problema: 'O total do Simples parece alto', esperado: '', caminho: '/simulador-pme/', respostas: '' });
    expect(Object.keys(enviados[0] ?? {}).sort()).toEqual(['acao', 'caminho', 'esperado', 'largura', 'problema', 'respostas', 'tema', 'token', 'versao']);
  });

  test('Visitor shares the answers: ticking the box adds the fragment', async ({ page }) => {
    const enviados = await preparar(page);
    await ir(page, `/simulador-pme/${HASH}`);
    await abrirRelato(page);
    await page.getByLabel('O que deu errado?').fill('Não aparece o MEI');
    await page.getByLabel('Incluir minhas respostas para reproduzir o erro').check();
    await page.getByRole('button', { name: 'Enviar' }).click();
    await expect(page.getByText('Obrigado! Seu relato virou a')).toBeVisible();
    expect(enviados[0]?.respostas).toBe(HASH.slice(1));
  });

  test('Visitor types an e-mail: the form warns and sends "[removido]" instead', async ({ page }) => {
    const enviados = await preparar(page);
    await ir(page, '/');
    await abrirRelato(page);
    await page.getByLabel('O que deu errado?').fill('me responda em fulana@exemplo.com');
    await expect(page.getByText('Vamos trocar por [removido]')).toBeVisible();
    await page.getByRole('button', { name: 'Enviar' }).click();
    await expect(page.getByText('Obrigado! Seu relato virou a')).toBeVisible();
    expect(enviados[0]?.problema).toBe('me responda em [removido]');
  });

  test('Empty description: the form asks for it and sends nothing; GitHub down keeps the text', async ({ page }) => {
    const enviados = await preparar(page, { status: 502, corpo: { erro: 'Não conseguimos registrar agora. Tente de novo mais tarde.' } });
    await ir(page, '/');
    await abrirRelato(page);
    await expect(page.getByRole('button', { name: 'Enviar' })).toBeEnabled();
    await page.getByRole('button', { name: 'Enviar' }).click();
    await expect(page.getByText('Conte o que deu errado.')).toBeVisible();
    expect(enviados).toEqual([]);
    await page.getByLabel('O que deu errado?').fill('Botão some');
    await page.getByRole('button', { name: 'Enviar' }).click();
    await expect(page.getByText('Não conseguimos registrar agora. Tente de novo mais tarde.')).toBeVisible();
    await expect(page.getByLabel('O que deu errado?')).toHaveValue('Botão some');
  });

  for (const tema of ['light', 'dark'] as const) {
    test(`axe finds no violations with the sheet open (${tema} theme)`, async ({ page }) => {
      await preparar(page);
      await page.addInitScript((t) => { localStorage.setItem('calculanf-theme', t); }, tema);
      await ir(page, '/');
      await abrirRelato(page);
      await page.getByLabel('O que deu errado?').fill('teste fulana@exemplo.com');
      await page.waitForTimeout(600);
      await page.evaluate(readFileSync(axePath, 'utf8')); // evaluate is not subject to the CSP
      const violacoes = await page.evaluate(async () => {
        const r = await (window as unknown as { axe: { run: (c: unknown, o: unknown) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }> } })
          .axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
        return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join(', ')}`);
      });
      expect(violacoes).toEqual([]);
    });
  }

  test('"Como calculamos": versions, sources and a button that opens the report', async ({ page }) => {
    await preparar(page);
    await ir(page, '/como-calculamos/');
    await expect(page.getByRole('heading', { name: 'Como calculamos', level: 1 })).toBeVisible();
    await expect(page.locator('#versao-banco')).not.toHaveText('carregando…');
    await expect(page.getByText(versaoComparativo.versao)).toBeVisible();
    await page.getByRole('button', { name: 'Relatar um erro' }).click();
    await expect(folha(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await page.evaluate(readFileSync(axePath, 'utf8')); // evaluate is not subject to the CSP
    const violacoes = await page.evaluate(async () => {
      const r = await (window as unknown as { axe: { run: (c: unknown, o: unknown) => Promise<{ violations: { id: string }[] }> } })
        .axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
      return r.violations.map((v) => v.id);
    });
    expect(violacoes).toEqual([]);
    await page.goto('/');
    await page.getByRole('link', { name: 'Como calculamos' }).click();
    await expect(page).toHaveURL(/como-calculamos/);
  });

  test('Printing: the sheet does not appear', async ({ page }) => {
    await preparar(page);
    await ir(page, '/');
    await abrirRelato(page);
    await page.emulateMedia({ media: 'print' });
    await expect(folha(page)).toBeHidden();
  });

  test('Phone: the menu entry closes the menu and opens the report', async ({ page }) => {
    await preparar(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await ir(page, '/');
    // Before the menu opens, no report entry shows in the phone's top bar.
    await expect(page.locator('header button[data-relatar]:visible')).toHaveCount(0);
    await page.locator('#abrir-menu').click();
    await expect(page.locator('#sumario')).toBeVisible();
    await page.locator('#sumario').getByRole('button', { name: 'Encontrou um problema?' }).click();
    await expect(folha(page)).toBeVisible();
    await expect(page.locator('#sumario')).toBeHidden();
  });

  test('Desktop: the entry is in the top bar', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await ir(page, '/');
    await expect(page.locator('.nav__relatar')).toHaveText('Encontrou um problema?');
    await expect(page.locator('.nav__relatar')).toBeVisible();
  });
});
