/**
 * The security policy of the pages with ads (change add-monetization, task group 3): pages go
 * through the Worker's rewriting, and the policy is enforced (the other ads specs bypass it).
 */
import { expect, test, type Page } from '@playwright/test';
import { trocarPolitica, novoNonce } from '../workers/lib/paginas.ts';
import { preparar, type Opcoes } from './anuncios-falsos.ts';

test.use({ bypassCSP: false });

const cheios = (page: Page) => page.locator('.anuncio-falso');

/** Opens the fakes and records policy violations; with `worker`, pages are rewritten as in production. */
async function abrir(page: Page, worker: boolean, o: Opcoes = {}): Promise<{ pedidos: string[]; violacoes: string[] }> {
  const violacoes: string[] = [];
  await page.exposeFunction('__violacao', (v: string) => { violacoes.push(v); });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      (window as unknown as { __violacao: (v: string) => void }).__violacao(`${e.violatedDirective} ${e.blockedURI}`);
    });
  });
  const pedidos = await preparar(page, o);
  if (worker) await page.route(/^http:\/\/127\.0\.0\.1:4331\//, async (r) => {
    if (r.request().resourceType() !== 'document') { await r.fallback(); return; }
    const resposta = await r.fetch();
    const html = trocarPolitica(await resposta.text(), novoNonce());
    if (html === null) throw new Error('página sem política');
    await r.fulfill({ response: resposta, body: html });
  });
  return { pedidos, violacoes };
}

const RESPOSTAS: [string, string][] = [
  ['/comparativo/', 'atividade=servicos-geral&valor=10.000%2C00&uf=SP&regime=presumido&iss=5&clientes=consumidores'],
  ['/simulador-pme/', 'perfil=tech&receita=20.000%2C00&uf=SP&regimeAtual=simples&prolabore=1.621%2C00&folha=0&custos=2.000%2C00&compras=500%2C00&iss=2&clientes=empresas&regimeCliente=presumido'],
];

test.describe('policy of the pages with ads', () => {
  for (const [pagina, respostas] of RESPOSTAS) {
    test(`${pagina}: the engine and the ads work, with no violation`, async ({ page }) => {
      const { violacoes } = await abrir(page, true);
      await page.goto(`${pagina}#${respostas}`);
      await expect(page.locator('#resultado-titulo')).toBeVisible({ timeout: 30_000 });
      await page.reload();
      await expect(page.locator('#resultado-titulo')).toBeVisible({ timeout: 30_000 });
      await expect(cheios(page)).toHaveCount(2);
      expect(violacoes).toEqual([]);
    });
  }

  for (const [pagina, pronto] of [['/simulador-empresa/', 'Em que estado fica a empresa?'], ['/calculadora-itens/', 'UF']] as const) {
    test(`${pagina}: the official data loads and the ads work, with no violation`, async ({ page }) => {
      const { violacoes } = await abrir(page, true);
      await page.goto(pagina);
      await expect(page.locator('#conteudo').getByLabel(pronto, { exact: true }).locator('option').filter({ hasText: /^(SP|São Paulo)$/ })).toBeAttached({ timeout: 30_000 });
      await expect(page.getByText(/^Baixando os dados oficiais/)).toHaveCount(0, { timeout: 30_000 });
      await expect(cheios(page)).toHaveCount(2);
      expect(violacoes).toEqual([]);
    });
  }

  test('CNPJ lookup and Continha work, with no violation', async ({ page }) => {
    const { violacoes } = await abrir(page, true);
    await page.route('https://brasilapi.com.br/api/cnpj/v1/**', (r) => r.fulfill({ status: 503, body: '', headers: { 'access-control-allow-origin': '*' } }));
    await page.goto('/simulador-pme/');
    await page.locator('#conteudo astro-island:not([ssr])').first().waitFor({ state: 'attached' });
    await page.getByText('Preencher com meu CNPJ (opcional)').click();
    await page.getByLabel('CNPJ', { exact: true }).fill('11222333000181');
    await page.getByRole('button', { name: 'Consultar' }).click();
    await expect(page.getByText(/^Não conseguimos consultar o CNPJ agora/)).toBeVisible();
    await page.keyboard.press('Home');
    await page.locator('astro-island:not([ssr]) .continha__botao').click();
    await expect(page.locator('#continha-painel .assistente')).toBeVisible();
    expect(violacoes).toEqual([]);
  });

  test('a script without the nonce does not run', async ({ page }) => {
    const { violacoes } = await abrir(page, true);
    await page.goto('/');
    await page.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<img src="x:" onerror="window.__invadiu = true">'); });
    await expect.poll(() => violacoes.length).toBeGreaterThan(0);
    expect(await page.evaluate(() => (window as unknown as { __invadiu?: boolean }).__invadiu)).toBeUndefined();
  });
});

test('Without the Worker, the usual policy blocks the ad network and the page works', async ({ page }) => {
  const { pedidos, violacoes } = await abrir(page, false);
  await page.goto('/simulador-pme/');
  await page.locator('#conteudo').getByLabel('Quanto você fatura por mês?').fill('10.000,00');
  await expect.poll(() => violacoes.some((v) => v.includes('googlesyndication'))).toBe(true);
  expect(pedidos).toEqual([]);
  await expect(page.locator('#conteudo').getByLabel('Quanto você fatura por mês?')).toHaveValue('10.000,00');
});
