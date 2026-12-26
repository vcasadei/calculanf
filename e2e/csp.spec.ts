/**
 * Content Security Policy (add-security-hardening, task 1.1): every page has the policy and no
 * page or flow (engine worker, sql.js, Turnstile, CNPJ lookup) triggers a violation.
 */
import { expect, test, type Page } from '@playwright/test';

const PAGINAS = ['/', '/guias/', '/glossario/', '/sobre/', '/contato/', '/apoie/', '/privacidade/', '/simulador-empresa/', '/calculadora-itens/'];
const FLUXOS: [string, string][] = [
  ['/comparativo/#atividade=servicos-geral&valor=10.000%2C00&uf=SP&regime=presumido&iss=5&clientes=consumidores', '#resultado-titulo'],
  ['/simulador-pme/#perfil=tech&receita=20.000%2C00&uf=SP&regimeAtual=simples&prolabore=1.621%2C00&folha=0&custos=2.000%2C00&compras=500%2C00&iss=2&clientes=empresas&regimeCliente=presumido', '#resultado-titulo'],
];

async function vigiar(page: Page): Promise<string[]> {
  const violacoes: string[] = [];
  await page.exposeFunction('__violacao', (v: string) => { violacoes.push(v); });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      (window as unknown as { __violacao: (v: string) => void }).__violacao(`${e.violatedDirective} ${e.blockedURI}`);
    });
  });
  return violacoes;
}

test.describe('CSP', () => {
  for (const url of PAGINAS) {
    test(`no violation: ${url}`, async ({ page }) => {
      const violacoes = await vigiar(page);
      await page.goto(url);
      await expect(page.locator('meta[http-equiv="content-security-policy"]')).toHaveCount(1);
      await page.waitForTimeout(1500);
      expect(violacoes).toEqual([]);
    });
  }
  for (const [url, alvo] of FLUXOS) {
    test(`no violation while calculating: ${url.split('#')[0] ?? url}`, async ({ page }) => {
      const violacoes = await vigiar(page);
      await page.goto(url);
      await expect(page.locator(alvo)).toBeVisible({ timeout: 30_000 });
      expect(violacoes).toEqual([]);
    });
  }
  test('the AdSense account tag is on the page, and no Google script loads', async ({ page }) => {
    const google: string[] = [];
    page.on('request', (r) => { if (/googlesyndication|doubleclick|google\.com/.test(r.url())) google.push(r.url()); });
    await page.goto('/');
    await expect(page.locator('meta[name="google-adsense-account"]')).toHaveAttribute('content', /^ca-pub-\d{16}$/);
    await page.waitForTimeout(1500);
    expect(google).toEqual([]);
  });
  test('script-src keeps hashes and no unsafe-inline', async ({ page }) => {
    await page.goto('/');
    const politica = await page.locator('meta[http-equiv="content-security-policy"]').getAttribute('content') ?? '';
    const scripts = politica.split(';').find((d) => d.startsWith('script-src')) ?? '';
    expect(scripts).toContain('sha256-');
    expect(scripts).not.toContain('unsafe-inline');
  });
});
