/**
 * Continha, the floating assistant (change add-assistant-mascot, task group 6): on every page,
 * answers only from the reviewed base with their source, quotes what was filled in, sends nothing.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test, type Page } from '@playwright/test';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const PME = '/simulador-pme/#perfil=tech&receita=38.000%2C00&uf=SP&regimeAtual=simples&prolabore=1.621%2C00&folha=0';

const botao = (page: Page) => page.locator('astro-island:not([ssr]) .continha__botao');
const painel = (page: Page) => page.locator('#continha-painel');

async function abrir(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await botao(page).click();
  await expect(painel(page)).toBeVisible();
  await expect(painel(page).locator('.assistente')).toBeVisible();
}

async function axe(page: Page): Promise<string[]> {
  await page.evaluate(readFileSync(axePath, 'utf8'));
  return page.evaluate(async () => {
    const r = await (window as unknown as { axe: { run: (c: unknown, o: unknown) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }> } })
      .axe.run('#continha-painel', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join(', ')}`);
  });
}

test.describe('Continha', () => {
  for (const url of ['/', '/guias/', '/glossario/', '/simulador-empresa/', '/comparativo/']) {
    test(`is on ${url}, closed until tapped`, async ({ page }) => {
      await page.goto(url);
      await expect(botao(page)).toBeVisible();
      await expect(botao(page)).toHaveAttribute('aria-expanded', 'false');
      await expect(painel(page)).toBeHidden();
    });
  }

  test('is not floating on /assistente, where she stands beside the conversation', async ({ page }) => {
    await page.goto('/assistente');
    await expect(page.locator('.continha__botao')).toHaveCount(0);
    await expect(page.getByRole('img', { name: /^Continha/ })).toBeVisible();
  });

  test('opens and closes with the keyboard, focus back on her button', async ({ page }) => {
    await abrir(page, '/');
    await expect(page.locator('#continha-titulo')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(painel(page)).toBeHidden();
    await expect(botao(page)).toBeFocused();
  });

  test('answers with the reviewed text, its source and the values filled in on the page', async ({ page }) => {
    await abrir(page, PME);
    await painel(page).getByRole('button', { name: 'O que é fator R?' }).click();
    const resposta = painel(page).locator('.assistente__fala--assistente').last();
    await expect(resposta).toContainText('fator R');
    await expect(resposta.getByText('Fonte:')).toBeVisible();
    const valores = resposta.getByRole('definition');
    await expect(valores).toContainText(['R$ 1.621,00', 'R$ 0', 'R$ 38.000,00']);
  });

  test('summarizes what was filled in, quoting the page', async ({ page }) => {
    await abrir(page, PME);
    await painel(page).getByRole('button', { name: 'O que eu preenchi nesta página?' }).click();
    const resposta = painel(page).locator('.assistente__fala--assistente').last();
    await expect(resposta).toContainText('PJ de tecnologia');
    await expect(resposta).toContainText('São Paulo');
    await expect(resposta.getByRole('link', { name: 'Esta página' })).toBeVisible();
  });

  test('does not invent: with no reviewed entry she says so and offers where to look', async ({ page }) => {
    await abrir(page, '/');
    await painel(page).getByLabel('Sua pergunta').fill('qual a previsão do tempo amanhã em Curitiba');
    await painel(page).getByRole('button', { name: 'Perguntar' }).click();
    const resposta = painel(page).locator('.assistente__fala--assistente').last();
    await expect(resposta).toContainText('Não encontrei essa resposta');
    await expect(resposta.getByRole('link', { name: 'Glossário' })).toBeVisible();
    await expect(page.locator('.continha__desenho.continha--f1, .continha__desenho.continha--f2, .continha__desenho.continha--f3').first()).toBeAttached();
  });

  test('a wrong answer opens the report filled in, and nothing is sent', async ({ page }) => {
    const pedidos: string[] = [];
    page.on('request', (r) => { if (r.method() !== 'GET') pedidos.push(r.url()); });
    await abrir(page, '/');
    await painel(page).getByRole('button', { name: 'O que é a CBS?' }).click();
    await painel(page).getByRole('button', { name: 'Resposta errada? Avise a gente' }).click();
    const relato = page.locator('dialog.relato');
    await expect(relato).toBeVisible();
    const campo = relato.getByLabel('O que deu errado?');
    await expect(campo).toHaveValue(/A Continha respondeu algo errado\.\nPergunta: "O que é a CBS\?"\nResposta usada: \S+ \(base assistente-/);
    await expect(campo).toBeEditable();
    expect(pedidos).toEqual([]);
  });

  test('when she does not know, the visitor can ask for the answer', async ({ page }) => {
    await abrir(page, '/');
    await painel(page).getByLabel('Sua pergunta').fill('qual a previsão do tempo amanhã em Curitiba');
    await painel(page).getByRole('button', { name: 'Perguntar' }).click();
    await painel(page).getByRole('button', { name: 'Pedir esta resposta' }).click();
    await expect(page.locator('dialog.relato').getByLabel('O que deu errado?')).toHaveValue(/não soube responder\.\nPergunta: "qual a previsão do tempo amanhã em Curitiba"/);
  });

  test('sends nothing the visitor typed', async ({ page }) => {
    const pedidos: string[] = [];
    page.on('request', (r) => { pedidos.push(`${r.url()} ${r.postData() ?? ''}`); });
    await abrir(page, PME);
    await painel(page).getByLabel('Sua pergunta').fill('marcador-zq7 fator R');
    await painel(page).getByRole('button', { name: 'Perguntar' }).click();
    await painel(page).getByRole('button', { name: 'Recomeçar' }).click();
    await painel(page).getByRole('button', { name: 'O que eu preenchi nesta página?' }).click();
    await page.waitForTimeout(500);
    expect(pedidos.filter((p) => p.includes('marcador-zq7') || p.includes('38.000'))).toEqual([]);
  });

  test('on a phone she peeks from the edge and does not cover the simulator buttons', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(PME);
    const caixa = await botao(page).boundingBox();
    expect(caixa).not.toBeNull();
    if (caixa === null) return;
    expect(caixa.width).toBeLessThanOrEqual(64);
    expect(caixa.y + caixa.height).toBeGreaterThan(844);
    const modos = page.getByRole('button', { name: 'Uma pergunta por vez' });
    await modos.scrollIntoViewIfNeeded();
    await modos.click();
    await expect(modos).toHaveAttribute('aria-pressed', 'true');
  });

  test('on a phone she stays visible in the open sheet', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await abrir(page, '/');
    await expect(painel(page).locator('.continha__topo-mascote .ct-svg')).toBeVisible();
    await painel(page).getByRole('button', { name: 'O que é a CBS?' }).click();
    await expect(painel(page).locator('.continha__topo-mascote .continha__desenho')).toHaveClass(/continha--[de][123]/);
  });

  test('does not move when the system asks to reduce motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(botao(page)).toBeVisible();
    const animacoes = await page.locator('.continha__desenho .ct-tudo, .continha__desenho .ct-olhos').evaluateAll((es) => es.map((e) => getComputedStyle(e).animationName));
    expect(animacoes.every((a) => a === 'none')).toBe(true);
  });

  for (const tema of ['light', 'dark'] as const) {
    test(`axe: open panel (${tema})`, async ({ page }) => {
      await page.addInitScript((t) => { localStorage.setItem('calculanf-theme', t); }, tema);
      await abrir(page, PME);
      await painel(page).getByRole('button', { name: 'O que é fator R?' }).click();
      await expect(painel(page).locator('.assistente__fonte').last()).toBeVisible();
      expect(await axe(page)).toEqual([]);
    });
  }
});
