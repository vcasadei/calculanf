/**
 * The small business simulator end to end, with the official database and engine running in the
 * browser (change add-small-business-simulator, tasks 9.1 and 9.2).
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test, type Page } from '@playwright/test';
import { copiarLink, respostasGuardadas } from './respostas.ts';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

/** A tech PJ in São Paulo: R$ 20.000,00 a month, no employees, ISS 2%, business customers. */
const RESPOSTAS: [string, string][] = [
  ['O que melhor descreve você?', 'PJ de tecnologia (desenvolvimento, consultoria de TI, design)'],
  ['Quanto você fatura por mês?', '20.000,00'],
  ['Em que estado fica a empresa?', 'São Paulo'],
  ['Como sua empresa paga impostos hoje?', 'Simples Nacional'],
  ['Quanto você tira de pró-labore por mês?', '1.621,00'],
  ['Quanto a empresa paga de salários a empregados por mês?', '0'],
  ['Quanto a empresa gasta por mês com o resto (aluguel, fornecedores, contador)?', '2.000,00'],
  ['Quanto desses gastos são compras de empresas que emitem nota (mercadorias, insumos, serviços)?', '500,00'],
  ['Qual é a alíquota de ISS do seu serviço (%)?', '2'],
  ['Quanto do seu faturamento vem de empresas?', 'Quase tudo de empresas'],
  ['Como seus clientes empresa costumam pagar impostos?', 'Lucro Presumido'],
];
const HASH = '#perfil=tech&receita=20.000%2C00&uf=SP&regimeAtual=simples&prolabore=1.621%2C00&folha=0&custos=2.000%2C00&compras=500%2C00&iss=2&clientes=empresas&regimeCliente=presumido';
const titulo = (page: Page) => page.locator('#resultado-titulo');

/** A BrasilAPI answer with obviously fake personal fields, which must never reach the page. */
const BRASILAPI = {
  cnpj: '11222333000181', razao_social: 'FULANA DE TAL DESENVOLVIMENTO', nome_fantasia: 'FULANA DEV',
  opcao_pelo_simples: true, data_opcao_pelo_simples: '2020-01-01', opcao_pelo_mei: false, data_opcao_pelo_mei: null,
  cnae_fiscal: 6201501, cnae_fiscal_descricao: 'Desenvolvimento de programas de computador sob encomenda', cnaes_secundarios: [],
  natureza_juridica: 'Sociedade Empresária Limitada', porte: 'MICRO EMPRESA', municipio: 'CAMPINAS', uf: 'SP', codigo_municipio_ibge: 3509502,
  regime_tributario: [], qsa: [{ nome_socio: 'FULANA DE TAL', cnpj_cpf_do_socio: '***123456**' }],
  logradouro: 'RUA EXEMPLO', ddd_telefone_1: '1199999999', email: 'fulana@exemplo.invalid',
};

async function responder(page: Page, rotulo: string, valor: string): Promise<void> {
  const campo = page.getByLabel(rotulo, { exact: true });
  if ((await campo.evaluate((e) => e.tagName)) === 'SELECT') await campo.selectOption({ label: valor });
  else await campo.fill(valor);
}

async function abrir(page: Page, hash = ''): Promise<void> {
  await page.goto(`/simulador-pme/${hash}`);
  await expect(page.getByText('Responda às perguntas para ver qual opção custa menos para você.').or(titulo(page))).toBeVisible({ timeout: 30_000 });
}

test.describe('simulador PME', () => {
  test('form: the answers give a recommendation, the ranking, the year-by-year view and the share link', async ({ page }) => {
    await abrir(page);
    for (const [r, v] of RESPOSTAS) await responder(page, r, v);
    await expect(titulo(page)).toContainText('Para você, a opção mais barata é');
    await expect(page.locator('.aviso-educativo')).toBeVisible();
    await expect(page.locator('.pme__destaque')).toContainText('Seu pró-labore ideal');
    await expect(page.locator('.pme__destaque-valor')).toHaveText('R$ 5.600,00 por mês');
    await expect(page.locator('.pme__destaque')).toContainText('Assim você fica com R$ 15.695,14 por mês');
    await expect(page.locator('.pme__destaque')).toContainText('Com o seu pró-labore atual (R$ 1.621,00)');
    await expect(page.locator('.pme__opcao')).toHaveCount(3);
    await expect(page.locator('.pme__opcao--melhor')).toHaveCount(1);
    await expect(page.getByText('Ver outras divisões').first()).toBeVisible();
    const linhas = page.getByRole('region', { name: /Tabela ano a ano/ }).locator('tbody tr');
    await expect(linhas.locator('th')).toHaveText(['2026', '2027', '2028', '2029', '2030', '2031', '2032', '2033']);
    expect(new URL(await copiarLink(page)).hash).toContain('perfil=tech');
  });

  test('restaurant: the 40% reduction is stated and the deadline to pay outside the DAS appears once', async ({ page }) => {
    await abrir(page, '#perfil=restaurante&meiPossivel=nao&receita=60.000%2C00&uf=SP&regimeAtual=simples&prolabore=1.621%2C00&folha=0&custos=20.000%2C00&compras=10.000%2C00&icms=18&clientes=consumidores');
    await expect(titulo(page)).toContainText('Para você');
    await expect(page.getByText('com redução de 40% na CBS e no IBS')).toHaveCount(1);
    await expect(page.locator('.resultado').getByText('a escolha terminou em 30/10/2026')).toHaveCount(1);
  });

  test('User completes the guided assistant: same answers, same result as the form', async ({ page }) => {
    await abrir(page, HASH);
    const esperado = await titulo(page).innerText();
    await page.goto('/simulador-pme/');
    await abrir(page);
    await page.getByRole('button', { name: 'Uma pergunta por vez' }).click();
    const respostas = new Map(RESPOSTAS);
    for (let passo = 0; passo < 30 && !(await titulo(page).isVisible()); passo++) {
      const rotulo = (await page.locator('.simulador__assistente .campo__topo label').innerText()).trim();
      const valor = respostas.get(rotulo);
      if (valor !== undefined) await responder(page, rotulo, valor);
      const proxima = page.getByRole('button', { name: 'Próxima' });
      if (await proxima.isVisible()) await proxima.click();
    }
    await expect(titulo(page)).toHaveText(esperado);
  });

  test('A new company types 0 in the 12-month revenue: the result still shows', async ({ page }) => {
    await abrir(page, `${HASH}&rbt12=0`);
    await expect(titulo(page)).toContainText('Para você, a opção mais barata é');
  });

  test('"Não sei" on the current pró-labore: the minimum wage is assumed and listed', async ({ page }) => {
    await abrir(page, HASH.replace('prolabore=1.621%2C00', 'prolabore=%3F'));
    await expect(titulo(page)).toBeVisible();
    await expect(page.getByText('Pró-labore atual suposto: um salário mínimo.')).toBeVisible();
  });

  test('CNPJ prefill: one request on click, company facts only, nothing personal on the page', async ({ page }) => {
    const pedidos: string[] = [];
    await page.route('https://brasilapi.com.br/api/cnpj/v1/**', async (rota) => {
      pedidos.push(rota.request().url());
      await rota.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(BRASILAPI) });
    });
    await abrir(page);
    expect(pedidos).toEqual([]);
    await page.getByText('Preencher com meu CNPJ (opcional)').click();
    await page.getByLabel('CNPJ', { exact: true }).fill('11.222.333/0001-82');
    await page.getByRole('button', { name: 'Consultar' }).click();
    await expect(page.getByText('CNPJ inválido, confira os números')).toBeVisible();
    expect(pedidos).toEqual([]);
    await page.getByLabel('CNPJ', { exact: true }).fill('11.222.333/0001-81');
    await page.getByRole('button', { name: 'Consultar' }).click();
    await expect(page.getByText('Desenvolvimento de programas de computador sob encomenda')).toBeVisible();
    expect(pedidos).toEqual(['https://brasilapi.com.br/api/cnpj/v1/11222333000181']);
    const texto = await page.locator('body').innerText();
    for (const proibido of ['FULANA', 'RUA EXEMPLO', '1199999999', 'exemplo.invalid']) expect(texto).not.toContain(proibido);
    await page.getByRole('button', { name: 'Usar estes dados' }).click();
    await expect(page.getByLabel('Em que estado fica a empresa?', { exact: true })).toHaveValue('SP');
    await expect(page.getByLabel('Como sua empresa paga impostos hoje?', { exact: true })).toHaveValue('simples');
    await expect.poll(() => respostasGuardadas(page)).toContain('uf=SP');
    expect(await respostasGuardadas(page)).not.toContain('11222333000181');
    expect(page.url()).not.toContain('11222333000181');
    const guardado = await page.evaluate(() => [localStorage, sessionStorage].flatMap((s) => Array.from({ length: s.length }, (_, i) => { const k = s.key(i) ?? ''; return `${k}=${s.getItem(k) ?? ''}`; })).join('\n'));
    for (const proibido of ['FULANA', '11222333000181', 'RUA EXEMPLO']) expect(guardado).not.toContain(proibido);
  });

  test('CNPJ prefill: the service is down, the simulator keeps working', async ({ page }) => {
    await page.route('https://brasilapi.com.br/api/cnpj/v1/**', (rota) => rota.fulfill({ status: 503, body: '' , headers: { 'access-control-allow-origin': '*' } }));
    await abrir(page, HASH);
    await page.getByText('Preencher com meu CNPJ (opcional)').click();
    await page.getByLabel('CNPJ', { exact: true }).fill('11222333000181');
    await page.getByRole('button', { name: 'Consultar' }).click();
    await expect(page.getByText('Não conseguimos consultar o CNPJ agora. Preencha manualmente ou tente de novo mais tarde')).toBeVisible();
    await expect(titulo(page)).toBeVisible();
  });

  for (const tema of ['light', 'dark'] as const) {
    test(`axe finds no violations with the result on screen (${tema} theme)`, async ({ page }) => {
      await page.addInitScript((t) => { localStorage.setItem('calculanf-theme', t); }, tema);
      await abrir(page, HASH);
      await expect(titulo(page)).toBeVisible();
      await page.getByText('Preencher com meu CNPJ (opcional)').click();
      await page.locator('.campo__ajuda-botao').first().click();
      await page.evaluate(readFileSync(axePath, 'utf8')); // evaluate is not subject to the CSP
      const violacoes = await page.evaluate(async () => {
        const r = await (window as unknown as { axe: { run: (c: unknown, o: unknown) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }> } })
          .axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
        return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join(', ')}`);
      });
      expect(violacoes).toEqual([]);
    });

    test(`print on A4 hides the questions and keeps the disclaimer (${tema} theme)`, async ({ page, browserName }, info) => {
      await page.addInitScript((t) => { localStorage.setItem('calculanf-theme', t); }, tema);
      await abrir(page, HASH);
      await expect(titulo(page)).toBeVisible();
      await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
      await page.setViewportSize({ width: 794, height: 1123 });
      await page.emulateMedia({ media: 'print' });
      await expect(page.getByText('O que esta simulação não considera')).toBeVisible();
      const sobra = await page.evaluate(() => Math.max(...[...document.querySelectorAll('.tabela')].map((t) => t.getBoundingClientRect().right)) - (document.querySelector('.resultado')?.getBoundingClientRect().right ?? 0));
      expect(sobra, 'as tabelas cabem na largura da folha').toBeLessThanOrEqual(1);
      await expect(page.locator('.simulador')).toBeHidden();
      await expect(page.locator('.cnpj')).toBeHidden();
      await expect(page.locator('.aviso-educativo')).toBeVisible();
      await expect(page.locator('.compartilhar')).toBeHidden();
      if (browserName === 'chromium' && info.project.name === 'desktop') {
        await page.pdf({ path: info.outputPath(`simulador-pme-a4-${tema}.pdf`), format: 'A4', printBackground: true });
      }
    });
  }
});
