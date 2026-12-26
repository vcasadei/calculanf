/**
 * Answers out of the address (change add-monetization, task group 1): no calculator shows them in
 * the URL, and share links, reload, back and a pasted link keep working.
 */
import { expect, test, type Page } from '@playwright/test';
import { respostasGuardadas } from './respostas.ts';

const PME = 'perfil=tech&receita=20.000%2C00&uf=SP&regimeAtual=simples';
const CASOS: [string, string, string][] = [
  ['/comparativo/', 'atividade=servicos-geral&valor=10.000%2C00&uf=SP', 'valor=10.000%2C00'],
  ['/simulador-pme/', PME, 'receita=20.000%2C00'],
  ['/simulador-empresa/', 'receita=12.000.000%2C00', 'receita=12.000.000%2C00'],
  ['/calculadora-itens/', 'busca=notebook', 'op='],
];

const receita = (page: Page) => page.locator('#conteudo').getByLabel('Quanto você fatura por mês?');

test.describe('answers out of the address', () => {
  for (const [pagina, respostas, guardada] of CASOS) {
    test(`${pagina}: a link with answers opens filled in and the address is cleaned`, async ({ page }) => {
      await page.goto(`${pagina}#${respostas}`);
      await expect.poll(() => new URL(page.url()).hash).toBe('');
      await expect.poll(() => respostasGuardadas(page)).toContain(guardada);
      expect(new URL(page.url()).pathname).toBe(pagina);
    });
  }

  test('typing never reaches the address; reload and back restore the answers', async ({ page }) => {
    await page.goto(`/simulador-pme/#${PME}`);
    await expect(receita(page)).toHaveValue('20.000,00');
    await receita(page).fill('33.000,00');
    await expect.poll(() => respostasGuardadas(page)).toContain('receita=33.000%2C00');
    expect(page.url()).not.toContain('33.000');
    await page.reload();
    await expect(receita(page)).toHaveValue('33.000,00');
    await page.goto('/guias/');
    await page.goBack();
    await expect(receita(page)).toHaveValue('33.000,00');
    expect(new URL(page.url()).hash).toBe('');
  });

  for (const [pagina, respostas] of CASOS.slice(0, 3)) {
    test(`${pagina}: opening the page never writes empty answers over the saved ones`, async ({ page }) => {
      await page.addInitScript(() => {
        const w = window as unknown as { __gravadas: unknown[] };
        w.__gravadas = [];
        const original = history.replaceState.bind(history);
        history.replaceState = (estado: { respostas?: unknown } | null, ...resto) => { w.__gravadas.push(estado?.respostas); original(estado, ...resto); };
      });
      await page.goto(`${pagina}#${respostas}`);
      const gravadas = (): Promise<unknown[]> => page.evaluate(() => (window as unknown as { __gravadas: unknown[] }).__gravadas.filter((g) => g !== undefined));
      // The first write takes the answers out of the address; the second is the page's own.
      await expect.poll(async () => (await gravadas()).length).toBeGreaterThan(1);
      expect(await gravadas()).not.toContain('');
    });
  }

  test('a link pasted over the open page replaces the answers and leaves the address', async ({ page }) => {
    await page.goto(`/simulador-pme/#${PME}`);
    await expect(receita(page)).toHaveValue('20.000,00');
    await page.evaluate(() => { location.hash = 'perfil=tech&receita=44.000%2C00'; });
    await expect(receita(page)).toHaveValue('44.000,00');
    await expect.poll(() => new URL(page.url()).hash).toBe('');
  });

  test('the "skip to content" anchor still works', async ({ page }) => {
    await page.goto(`/simulador-pme/#${PME}`);
    await expect(receita(page)).toHaveValue('20.000,00');
    await page.evaluate(() => { location.hash = 'conteudo'; });
    await expect(receita(page)).toHaveValue('20.000,00');
    expect(new URL(page.url()).hash).toBe('#conteudo');
  });

  // Decides whether a page opened with answers may show ads (task 1.1). Recorded, not asserted.
  test('what the browser still knows of the original address', async ({ page }) => {
    await page.goto(`/simulador-pme/#${PME}`);
    await expect.poll(() => new URL(page.url()).hash).toBe('');
    const nome = await page.evaluate(() => performance.getEntriesByType('navigation')[0]?.name ?? '');
    console.log(`navigation entry keeps the fragment: ${String(nome.includes('receita='))}`);
  });
});
