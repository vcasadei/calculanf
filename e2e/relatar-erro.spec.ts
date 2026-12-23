/**
 * "Relatar um erro" end to end (change add-error-report, task 3.1). Turnstile and the forms
 * Worker are replaced by fakes: the test checks what the page sends, not GitHub.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test, type Page } from '@playwright/test';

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

const bola = (page: Page) => page.getByRole('button', { name: 'Encontrou um erro?' });
const desenho = (page: Page) => page.locator('.relato__papel-bola');

/** Opens a page and waits until the report island is hydrated (`client:idle`). */
async function ir(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await page.locator('astro-island:not([ssr]) .relato__bola').waitFor();
}
const folha = (page: Page) => page.getByRole('dialog', { name: 'Relatar um erro' });

test.describe('relatar erro', () => {
  test('Visitor opens the report: the sheet takes the focus, Esc closes it and the focus goes back to the ball', async ({ page }) => {
    await preparar(page);
    await ir(page, '/');
    await bola(page).click();
    await expect(folha(page)).toBeVisible();
    await expect(page.getByLabel('O que deu errado?')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(folha(page)).toBeHidden();
    await expect(bola(page)).toBeFocused();
    await bola(page).click();
    await page.getByRole('button', { name: 'Fechar' }).click();
    await expect(folha(page)).toBeHidden();
  });

  test('Phone and desktop: a bottom sheet up to 90% of the screen on phones, above the ball on desktop', async ({ page }) => {
    await preparar(page);
    await ir(page, '/sobre/');
    await expect(page.locator('.relato__rotulo')).toHaveText('Encontrou um erro?');
    await bola(page).click();
    await page.waitForTimeout(600);
    const tela = page.viewportSize() ?? { width: 0, height: 0 };
    const caixa = await folha(page).boundingBox();
    const b = await desenho(page).boundingBox();
    expect(caixa).not.toBeNull();
    if (caixa === null || b === null) return;
    if (tela.width <= 640) {
      expect(b.width).toBe(44);
      expect(Math.round(caixa.y + caixa.height)).toBe(tela.height);
      expect(Math.round(caixa.width)).toBe(tela.width);
      expect(caixa.height).toBeLessThanOrEqual(tela.height * 0.9 + 1);
    } else {
      expect(b.width).toBe(56);
      expect(caixa.y + caixa.height).toBeLessThanOrEqual(b.y);
      expect(caixa.x + caixa.width).toBeGreaterThan(b.x);
    }
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
  });

  test('Report from a simulation: the page goes without the answers, and the issue link is shown', async ({ page }) => {
    const enviados = await preparar(page);
    await ir(page, `/simulador-pme/${HASH}`);
    await bola(page).click();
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
    await bola(page).click();
    await page.getByLabel('O que deu errado?').fill('Não aparece o MEI');
    await page.getByLabel('Incluir minhas respostas para reproduzir o erro').check();
    await page.getByRole('button', { name: 'Enviar' }).click();
    await expect(page.getByText('Obrigado! Seu relato virou a')).toBeVisible();
    expect(enviados[0]?.respostas).toBe(HASH.slice(1));
  });

  test('Visitor types an e-mail: the form warns and sends "[removido]" instead', async ({ page }) => {
    const enviados = await preparar(page);
    await ir(page, '/');
    await expect(bola(page)).toBeVisible();
    await bola(page).click();
    await page.getByLabel('O que deu errado?').fill('me responda em fulana@exemplo.com');
    await expect(page.getByText('Vamos trocar por [removido]')).toBeVisible();
    await page.getByRole('button', { name: 'Enviar' }).click();
    await expect(page.getByText('Obrigado! Seu relato virou a')).toBeVisible();
    expect(enviados[0]?.problema).toBe('me responda em [removido]');
  });

  test('Empty description: the form asks for it and sends nothing; GitHub down keeps the text', async ({ page }) => {
    const enviados = await preparar(page, { status: 502, corpo: { erro: 'Não conseguimos registrar agora. Tente de novo mais tarde.' } });
    await ir(page, '/');
    await bola(page).click();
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
      await bola(page).click();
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
    await expect(page.getByText('comparativo-2026.12.1')).toBeVisible();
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

  test('Printing: neither the ball nor the sheet appear', async ({ page }) => {
    await preparar(page);
    await ir(page, '/');
    await expect(bola(page)).toBeVisible();
    await page.emulateMedia({ media: 'print' });
    await expect(bola(page)).toBeHidden();
  });
});
