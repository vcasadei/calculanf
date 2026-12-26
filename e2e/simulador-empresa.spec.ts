/**
 * The company simulator end to end, with the official database and engine running in the browser
 * (change add-company-simulator, task 6.1).
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test, type Page } from '@playwright/test';
import { respostasGuardadas } from './respostas.ts';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const titulo = (page: Page) => page.locator('#resultado-titulo');
/** A manufacturer in São Paulo: R$ 12 milhões a year, R$ 7,2 milhões of purchases, R$ 1,2 milhão from Simples suppliers. */
const HASH = '#atividade=mercadorias-geral&receita=12.000.000%2C00&uf=SP&regimeAtual=presumido&lucro=1.200.000%2C00&prolabore=240.000%2C00&folha=1.200.000%2C00&compras=7.200.000%2C00&divisao=sim&comprasSimplesDentro=1.200.000%2C00&comprasSimplesFora=0&comprasSemCredito=0&clientes=empresas&regimeCliente=real&ano=2033';

async function abrir(page: Page, hash = ''): Promise<void> {
  await page.goto(`/simulador-empresa/${hash}`);
  await expect(page.getByText('Responda às perguntas para ver qual regime custa menos para a sua empresa.').or(titulo(page))).toBeVisible({ timeout: 30_000 });
}

test.describe('simulador de empresas', () => {
  test('Industry with many purchases: cheaper regime, the reason, credits by supplier and the years', async ({ page }) => {
    await abrir(page, HASH);
    await expect(titulo(page)).toContainText(/^Em 2033, o Lucro (Real|Presumido) custa R\$ /);
    await expect(page.locator('.aviso-educativo')).toBeVisible();
    await expect(page.getByText('a diferença vem só do IRPJ e da CSLL')).toBeVisible();
    await expect(page.locator('.pme__opcao')).toHaveCount(2);
    const creditos = page.getByRole('region', { name: 'Créditos por tipo de fornecedor' });
    await expect(creditos.locator('tbody th')).toHaveText(['Fornecedores do regime normal', 'Simples com CBS e IBS dentro do DAS']);
    const anos = page.getByRole('region', { name: /Tabela ano a ano/ }).locator('tbody th');
    await expect(anos).toHaveText(['2026', '2027', '2028', '2029', '2030', '2031', '2032', '2033']);
    // The purchase credit is a deduction: one minus sign, then the amount.
    const credito = page.locator('.pme__opcao dd').filter({ hasText: 'R$' }).filter({ hasText: '−' }).first();
    await expect(credito).toHaveText(/^− R\$ [\d.]+,\d{2}$/);
  });

  test('Visitor does not know the profit: the break-even margin', async ({ page }) => {
    await abrir(page, HASH.replace('lucro=1.200.000%2C00', 'lucro=%3F'));
    await expect(titulo(page)).toContainText(/margem de lucro de [\d,]+% do faturamento/);
    await expect(page.getByText('Sem o lucro, mostramos a margem de lucro em que os dois regimes custam o mesmo.')).toBeVisible();
  });

  test('Revenue above the Lucro Presumido limit: only Lucro Real', async ({ page }) => {
    await abrir(page, HASH.replace('receita=12.000.000%2C00', 'receita=90.000.000%2C00'));
    await expect(titulo(page)).toHaveText('Com esse faturamento, só o Lucro Real é permitido.');
    await expect(page.locator('.pme__opcao')).toHaveCount(1);
  });

  test('Visitor does not know the supplier split: all regular, with the no-credit range', async ({ page }) => {
    await abrir(page, HASH.replace('divisao=sim', 'divisao=%3F'));
    await expect(page.getByText(/Se nenhuma compra desse crédito, o resultado seria/)).toBeVisible();
  });

  test('the form fills the share link', async ({ page }) => {
    await abrir(page);
    await page.getByLabel('O que a empresa vende principalmente?', { exact: true }).selectOption({ label: 'Venda de mercadorias em geral' });
    await page.getByLabel('Quanto a empresa fatura por ano?', { exact: true }).fill('8.000.000,00');
    await expect.poll(() => respostasGuardadas(page)).toContain('receita=8.000.000');
  });

  for (const tema of ['light', 'dark'] as const) {
    test(`axe finds no violations in the result (${tema} theme)`, async ({ page }) => {
      await page.addInitScript((t) => { localStorage.setItem('calculanf-theme', t); }, tema);
      await abrir(page, HASH);
      await expect(titulo(page)).toBeVisible();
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
