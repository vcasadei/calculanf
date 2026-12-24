/**
 * Printing a result, or saving it as PDF: the "Nota da simulação" (docs/brand/guia.md, "Saídas"
 * and "Impressão"). An invoice-like header, no clipboard, chart, textures or URL dumps, the
 * calculation steps open, and the origin line in every page's margin.
 */
import { expect, test, type Page } from '@playwright/test';

const PME = '/simulador-pme/#perfil=tech&receita=20.000%2C00&uf=SP&regimeAtual=simples&prolabore=1.621%2C00&folha=0&custos=2.000%2C00&compras=500%2C00&iss=2&clientes=empresas&regimeCliente=presumido';

const PAGINAS: readonly (readonly [string, string, string])[] = [
  ['Simulador PME', PME, 'Simulador PME: MEI, Simples ou Lucro Presumido'],
  ['Simulador de empresas', '/simulador-empresa/#atividade=mercadorias-geral&receita=12.000.000%2C00&uf=SP&regimeAtual=presumido&lucro=1.200.000%2C00&prolabore=240.000%2C00&folha=1.200.000%2C00&compras=7.200.000%2C00&divisao=sim&comprasSimplesDentro=1.200.000%2C00&comprasSimplesFora=0&comprasSemCredito=0&clientes=empresas&regimeCliente=real&ano=2033', 'Simulador de empresas: Lucro Presumido ou Lucro Real'],
  ['Comparativo', '/comparativo/#atividade=servicos-geral&valor=10.000%2C00&uf=SP&regime=presumido&iss=5&clientes=consumidores', 'Antes e depois: quanto muda o imposto'],
];

/** How many pages a PDF has, from its page objects. */
function paginasDoPdf(pdf: Buffer): number {
  return (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
}

async function imprimir(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await expect(page.locator('#resultado-titulo')).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => { dispatchEvent(new Event('beforeprint')); });
  await page.emulateMedia({ media: 'print' });
}

test.describe('nota da simulação impressa', () => {
  for (const [nome, url, simulador] of PAGINAS) {
    test(`${nome}: cabeçalho de nota, sem prancheta nem gráfico, passos abertos`, async ({ page }) => {
      await imprimir(page, url);
      const nota = page.locator('.nota-impressao');
      await expect(nota).toBeVisible();
      await expect(nota.getByText('Sem valor fiscal')).toBeVisible();
      await expect(nota.getByText('Emitida por')).toBeVisible();
      await expect(nota.getByText(simulador, { exact: true })).toBeVisible();
      await expect(nota.getByText('Dados informados')).toBeVisible();
      await expect(nota.getByText('Em que estado fica a empresa?')).toBeVisible();

      await expect(page.locator('.prancheta')).toBeHidden();
      for (const g of await page.locator('.grafico').all()) await expect(g).toBeHidden();
      await expect(page.locator('.folha.pagina')).toBeHidden();
      await expect(page.locator('.continha')).toBeHidden();

      const fundo = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      expect(fundo).toBe('rgb(255, 255, 255)');
      const urlDepoisDoLink = await page.evaluate(() => [...document.querySelectorAll('main a')].map((a) => getComputedStyle(a, '::after').content).filter((c) => c.includes('http')));
      expect(urlDepoisDoLink).toEqual([]);
      expect(await page.locator('main details:not([open]):not(.itens__avancados)').count()).toBe(0);

      const estilo = await page.locator('.nota-impressao style').textContent();
      expect(estilo).toContain('Impresso de calculanf.com.br em ');
      expect(estilo).toContain('Fonte: calculadora oficial RTC da Receita Federal');
      expect(estilo).toContain('Simulação educativa, sem valor fiscal');
    });
  }

  test('a nota cabe em poucas páginas A4, sem páginas quase vazias', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'o PDF é o mesmo em qualquer tela');
    await imprimir(page, PME);
    const pdf = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
    expect(paginasDoPdf(pdf)).toBeLessThanOrEqual(6);
  });

  test('páginas sem calculadora não ganham cabeçalho de nota', async ({ page }) => {
    await page.goto('/guias/');
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.nota-impressao')).toHaveCount(0);
  });
});
