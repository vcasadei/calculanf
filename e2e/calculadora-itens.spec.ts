/**
 * The item calculator end to end, with the official database and engine running in the browser
 * (change add-invoice-item-calculator, task 4.4). The expected numbers come from the same engine
 * run here in Node over the same database, so the screen must show exactly the engine's answer.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import initSqlJs from 'sql.js';
import { createEngine } from '../src/engine/index.ts';
import { formatarDecimal } from '../src/itens/leitura.ts';
import { linhasDoResultado, totaisDoResultado } from '../src/itens/resultado.ts';
import { copiarLink, respostasGuardadas } from './respostas.ts';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const FIXTURE = 'tests/parity/fixtures/calculo/ano_2030_varios.json';
const REQUISICAO = readFileSync(FIXTURE, 'utf8');
const reais = (v: string | null): string => (v === null ? '—' : `R$ ${formatarDecimal(v)}`);

async function respostaDoMotor(texto: string): Promise<Record<string, unknown>> {
  const banco = readFileSync(process.env['CALCULANF_DB'] ?? join('data', 'calculadora.db'));
  const motor = createEngine({ sqlJs: await initSqlJs(), database: Uint8Array.from(banco) });
  const r = motor.calcularRegimeGeral(texto);
  motor.fechar();
  return r.body;
}

async function abrir(page: Page): Promise<void> {
  await page.goto('/calculadora-itens/');
  await expect(page.getByText('Preencha a operação e os itens e toque em Calcular.')).toBeVisible({ timeout: 30_000 });
}

async function importar(page: Page, texto: string, nome = 'requisicao.json'): Promise<void> {
  await page.getByLabel('Arquivo da requisição').setInputFiles({ name: nome, mimeType: 'application/json', buffer: Buffer.from(texto) });
}

async function calcularFixture(page: Page): Promise<void> {
  await abrir(page);
  await importar(page, REQUISICAO);
  await expect(page.getByText('Arquivo importado.')).toBeVisible();
  await page.getByRole('button', { name: 'Calcular', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Resultado' })).toBeVisible();
}

test.describe('calculadora de itens', () => {
  test("Two items: each item's taxes and the totals equal the engine's response", async ({ page }) => {
    await calcularFixture(page);
    const roc = await respostaDoMotor(REQUISICAO);
    const esperado = linhasDoResultado(roc).map((l) => [l.nObj, reais(l.base), reais(l.cbs), reais(l.ibsUf), reais(l.ibsMun), reais(l.is)]);
    expect(esperado).toHaveLength(2);
    const linhas = page.locator('.itens__tabela tbody tr');
    await expect(linhas).toHaveCount(2);
    for (const [i, cols] of esperado.entries()) await expect(linhas.nth(i).locator('th, td')).toHaveText(cols);
    const t = totaisDoResultado(roc);
    await expect(page.locator('.itens__tabela tfoot tr').locator('th, td')).toHaveText(['Total', reais(t.base), reais(t.cbs), reais(t.ibsUf), reais(t.ibsMun), reais(t.is)]);
    await expect(page.locator('.aviso-educativo')).toBeVisible();
    await expect(page.getByText(/banco de dados oficial V\d+/)).toBeVisible();
  });

  test('Reading the memória: switch between the plain reading and the original text', async ({ page }) => {
    await calcularFixture(page);
    const memoria = page.locator('.itens__memoria').first();
    await memoria.locator('summary').click();
    await expect(memoria.getByText(/^CBS desta operação: R\$ /)).toBeVisible();
    await memoria.getByRole('button', { name: 'Original' }).click();
    await expect(memoria.locator('pre').first()).not.toBeEmpty();
    await expect(memoria.getByText(/^CBS desta operação/)).toBeHidden();
  });

  test('Item with an error: the official message next to that item, inputs kept', async ({ page }) => {
    await abrir(page);
    await importar(page, REQUISICAO.replace('"cClassTrib": "200032"', '"cClassTrib": "999999"'));
    await expect(page.getByText('Arquivo importado.')).toBeVisible();
    await page.getByRole('button', { name: 'Calcular', exact: true }).click();
    const item2 = page.getByRole('region', { name: 'Item 2' });
    await expect(item2.locator('.campo__erro').first()).toContainText('999999');
    await expect(page.getByRole('region', { name: 'Item 1' }).locator('.campo__erro')).toHaveCount(0);
    await expect(item2.getByLabel('cClassTrib (classificação tributária)')).toHaveValue('999999');
    await expect(item2.getByLabel('Base de cálculo (R$)')).toHaveValue('200');
  });

  test('Continha opens the calculator with a product search (#busca=)', async ({ page }) => {
    await page.goto('/calculadora-itens/#busca=arroz');
    const busca = page.getByRole('region', { name: 'Item 1' }).getByRole('group', { name: 'Buscar NCM (mercadoria)' });
    await expect(busca.getByRole('searchbox')).toHaveValue('arroz', { timeout: 30_000 });
    await expect(busca.getByRole('list', { name: 'Códigos encontrados' }).getByRole('button').first()).toContainText(/arroz/i);
  });

  test('Search by description: NBS codes for "consultoria" on the date, and nothing found', async ({ page }) => {
    await abrir(page);
    const item = page.getByRole('region', { name: 'Item 1' });
    await item.getByRole('button', { name: 'Buscar' }).nth(1).click();
    const busca = item.getByRole('group', { name: 'Buscar NBS (serviço)' });
    await busca.getByRole('searchbox').fill('consultoria');
    const opcoes = busca.getByRole('list', { name: 'Códigos encontrados' }).getByRole('button');
    await expect(opcoes.first()).toBeVisible();
    for (const texto of await opcoes.allTextContents()) expect(texto).toMatch(/^\d{9} .*consultoria/i);
    const codigo = (await opcoes.first().textContent())?.slice(0, 9) ?? '';
    await opcoes.first().click();
    await expect(item.getByLabel('NBS (serviço)')).toHaveValue(codigo);
    await item.getByRole('button', { name: 'Buscar' }).nth(1).click();
    await busca.getByRole('searchbox').fill('consultoria espacial interplanetaria');
    await expect(busca.getByText('Nenhum código encontrado para esta data.')).toBeVisible();
  });

  test('a chosen cClassTrib shows its CST, reduction and legal basis', async ({ page }) => {
    await abrir(page);
    await importar(page, REQUISICAO);
    const detalhe = page.getByRole('region', { name: 'Item 2' }).getByLabel('O que o cClassTrib 200032 implica');
    await expect(detalhe).toContainText('CST 200');
    await expect(detalhe).toContainText(/Redução da alíquota: CBS \d/);
  });

  test('Export and re-import: the same operation and items come back', async ({ page }) => {
    await abrir(page);
    await importar(page, REQUISICAO);
    await expect(page.getByText('Arquivo importado.')).toBeVisible();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exportar requisição' }).click();
    const arquivo = await download;
    expect(arquivo.suggestedFilename()).toMatch(/^calculanf-requisicao-\d{4}-\d{2}-\d{2}\.json$/);
    const exportado = readFileSync(await arquivo.path(), 'utf8');
    expect(JSON.parse(exportado)).toEqual(JSON.parse(REQUISICAO));
    await page.getByRole('region', { name: 'Item 2' }).getByRole('button', { name: 'Remover' }).click();
    await expect(page.getByRole('region', { name: 'Item 2' })).toHaveCount(0);
    await importar(page, exportado);
    await expect(page.getByRole('region', { name: 'Item 2' }).getByLabel('NCM (mercadoria)')).toHaveValue('30049099');
  });

  test('Invalid file: names the field and keeps the current inputs', async ({ page }) => {
    await abrir(page);
    await importar(page, REQUISICAO);
    await expect(page.getByText('Arquivo importado.')).toBeVisible();
    await importar(page, REQUISICAO.replace('"uf": "RS"', '"uf": "RSX"'));
    await expect(page.getByText(/O arquivo não foi importado.*\[uf: /)).toBeVisible();
    await expect(page.getByLabel('UF')).toHaveValue('RS');
    await expect(page.getByRole('region', { name: 'Item 2' })).toBeVisible();
  });

  test('the share link restores the operation', async ({ page }) => {
    await abrir(page);
    await expect.poll(() => respostasGuardadas(page)).toMatch(/^op=/);
    const vazio = await respostasGuardadas(page);
    await importar(page, REQUISICAO);
    await expect.poll(() => respostasGuardadas(page)).not.toBe(vazio);
    const link = await copiarLink(page);
    expect(new URL(link).hash).toMatch(/^#op=/);
    await page.goto('about:blank');
    await page.goto(link);
    await expect(page.getByRole('region', { name: 'Item 2' }).getByLabel('cClassTrib (classificação tributária)')).toHaveValue('200032', { timeout: 30_000 });
  });

  for (const tema of ['light', 'dark'] as const) {
    test(`axe finds no violations with a result (${tema} theme)`, async ({ page }) => {
      await page.addInitScript((t) => { localStorage.setItem('calculanf-theme', t); }, tema);
      await calcularFixture(page);
      await page.locator('.itens__memoria summary').first().click();
      await page.evaluate(readFileSync(axePath, 'utf8')); // evaluate is not subject to the CSP
      const violacoes = await page.evaluate(async () => {
        const r = await (window as unknown as { axe: { run: (c: unknown, o: unknown) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }> } })
          .axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
        return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join(', ')}`);
      });
      expect(violacoes).toEqual([]);
    });

    test(`print on A4 keeps the table on the page and the disclaimer (${tema} theme)`, async ({ page, browserName }, info) => {
      await page.addInitScript((t) => { localStorage.setItem('calculanf-theme', t); }, tema);
      await calcularFixture(page);
      await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
      await page.setViewportSize({ width: 794, height: 1123 });
      await page.emulateMedia({ media: 'print' });
      const fundo = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      expect(fundo, 'o papel impresso é sempre claro').not.toBe('rgb(0, 0, 0)');
      await expect(page.locator('.aviso-educativo')).toBeVisible();
      await expect(page.locator('.itens__arquivos')).toBeHidden();
      await expect(page.locator('.itens__acoes')).toBeHidden();
      const sobra = await page.evaluate(() => (document.querySelector('.itens__tabela')?.getBoundingClientRect().right ?? 0) - (document.querySelector('.itens__saida')?.getBoundingClientRect().right ?? 0));
      expect(sobra, 'a tabela cabe na largura da folha').toBeLessThanOrEqual(1);
      if (browserName === 'chromium' && info.project.name === 'desktop') {
        await page.pdf({ path: info.outputPath(`itens-a4-${tema}.pdf`), format: 'A4', printBackground: true });
      }
    });
  }
});
