/** The tax assistant, phase 1 (change add-tax-assistant). */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test, type Page } from '@playwright/test';
import { respostasGuardadas } from './respostas.ts';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

async function abrir(page: Page): Promise<void> {
  await page.goto('/assistente');
  await page.locator('astro-island:not([ssr]) .assistente').waitFor();
}

test.describe('assistente', () => {
  test('Visitor is a small business: opens the PME simulator one question at a time, filled in', async ({ page }) => {
    await abrir(page);
    await page.getByRole('button', { name: 'Simular a minha pequena empresa ou o meu MEI' }).click();
    await page.getByRole('button', { name: /PJ de tecnologia/ }).click();
    await page.getByLabel('Quanto a empresa fatura num mês típico?').fill('abc');
    await page.getByRole('button', { name: 'Continuar' }).click();
    await expect(page.getByRole('alert')).toHaveText('Digite um valor em reais, como 15.000,00.');
    await page.getByLabel('Quanto a empresa fatura num mês típico?').fill('15.000,00');
    await page.getByRole('button', { name: 'Continuar' }).click();
    await page.getByRole('link', { name: 'Abrir o simulador PME' }).click();
    await expect(page).toHaveURL(/\/simulador-pme\/?\?modo=assistente$/);
    await expect.poll(() => respostasGuardadas(page)).toBe('perfil=tech&receita=15.000%2C00');
    await expect(page.getByRole('button', { name: 'Uma pergunta por vez' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('Visitor does not know an answer: the simulator asks it later', async ({ page }) => {
    await abrir(page);
    await page.getByRole('button', { name: 'Simular a minha pequena empresa ou o meu MEI' }).click();
    await page.getByRole('button', { name: 'Não sei' }).click();
    await page.getByRole('button', { name: 'Não sei' }).click();
    await expect(page.getByRole('link', { name: 'Abrir o simulador PME' })).toHaveAttribute('href', '/simulador-pme?modo=assistente');
  });

  test('Question with a matching entry shows the reviewed answer and its source', async ({ page }) => {
    await abrir(page);
    await page.getByRole('button', { name: 'Tirar uma dúvida' }).click();
    await page.getByLabel('Sua pergunta').fill('o que é fator R?');
    await page.getByRole('button', { name: 'Perguntar' }).click();
    await expect(page.locator('.assistente__fala--assistente').last()).toContainText('a contabilidade no III e as demais no V, ou no III com o fator R');
    await expect(page.getByRole('link', { name: 'Simulador PME' })).toHaveAttribute('href', '/simulador-pme');
  });

  test('Question without a matching entry: says it does not know and offers help', async ({ page }) => {
    await abrir(page);
    await page.getByRole('button', { name: 'Tirar uma dúvida' }).click();
    await page.getByLabel('Sua pergunta').fill('receita de bolo de cenoura');
    await page.getByRole('button', { name: 'Perguntar' }).click();
    const ultima = page.locator('.assistente__fala--assistente').last();
    await expect(ultima).toContainText('Não encontrei essa resposta');
    await expect(ultima.getByRole('link', { name: 'Glossário' })).toBeVisible();
  });

  test('Nothing leaves the browser: no request carries the typed text', async ({ page }) => {
    const urls: string[] = [];
    page.on('request', (r) => { urls.push(`${r.url()} ${r.postData() ?? ''}`); });
    await abrir(page);
    await page.getByRole('button', { name: 'Tirar uma dúvida' }).click();
    await page.getByLabel('Sua pergunta').fill('pergunta secreta zebra42');
    await page.getByRole('button', { name: 'Perguntar' }).click();
    await page.waitForTimeout(500);
    expect(urls.filter((u) => u.includes('zebra42'))).toEqual([]);
  });

  for (const tema of ['light', 'dark'] as const) {
    test(`axe finds no violations mid-conversation (${tema} theme)`, async ({ page }) => {
      await page.addInitScript((t) => { localStorage.setItem('calculanf-theme', t); }, tema);
      await abrir(page);
      await page.getByRole('button', { name: 'Tirar uma dúvida' }).click();
      await page.getByLabel('Sua pergunta').fill('o que é a CBS?');
      await page.getByRole('button', { name: 'Perguntar' }).click();
      await page.getByLabel('Sua pergunta').fill('xyzw');
      await page.getByRole('button', { name: 'Perguntar' }).click();
      await page.evaluate(readFileSync(axePath, 'utf8')); // evaluate is not subject to the CSP
      const violacoes = await page.evaluate(async () => {
        const r = await (window as unknown as { axe: { run: (c: unknown, o: unknown) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }> } })
          .axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
        return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join(', ')}`);
      });
      expect(violacoes).toEqual([]);
    });
  }
});
