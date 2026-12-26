/**
 * The comparison page end to end, with the official database and engine running in the browser
 * (change add-legacy-vs-new-comparison, tasks 9.2, 9.3, 10.3, 10.4, 10.6, 11.2 and 11.3).
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test, type Page } from '@playwright/test';
import { copiarLink } from './respostas.ts';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

/** Services in Lucro Presumido in São Paulo, R$ 10.000,00, ISS 5%, consumers: R$ 865,00 today, R$ 2.094,86 in 2033. */
const RESPOSTAS: [string, string][] = [
  ['O que você vende?', 'Serviços em geral'],
  ['Quanto você fatura por mês?', '10.000,00'],
  ['Em que estado fica a empresa?', 'São Paulo'],
  ['Como sua empresa paga impostos hoje?', 'Lucro Presumido'],
  ['Qual é a alíquota de ISS do seu serviço (%)?', '5'],
  ['Quem são seus clientes?', 'Principalmente pessoas físicas'],
];
const CONCLUSAO = 'Em 2033 você pagaria R$ 1.229,86 a mais por mês (+142%).';
const titulo = (page: Page) => page.locator('#resultado-titulo');

async function responder(page: Page, rotulo: string, valor: string): Promise<void> {
  const campo = page.getByLabel(rotulo, { exact: true });
  if ((await campo.evaluate((e) => e.tagName)) === 'SELECT') await campo.selectOption({ label: valor });
  else await campo.fill(valor);
}

async function abrir(page: Page, hash = ''): Promise<void> {
  await page.goto(`/comparativo/${hash}`);
  await expect(page.getByText('Responda às perguntas para ver quanto muda o seu imposto.').or(titulo(page))).toBeVisible({ timeout: 30_000 });
}

test.describe('comparativo', () => {
  test('form: the answers give the expected conclusion, table and chart (Reading the transition)', async ({ page }) => {
    await abrir(page);
    for (const [r, v] of RESPOSTAS) await responder(page, r, v);
    await expect(titulo(page)).toHaveText(CONCLUSAO);
    await expect(page.locator('.resultado__cartao strong')).toHaveText(['R$ 865,00', 'R$ 2.094,86']);
    const linhas = page.locator('.tabela tbody tr');
    await expect(linhas).toHaveCount(8);
    await expect(linhas.locator('th')).toHaveText(['2026', '2027', '2028', '2029', '2030', '2031', '2032', '2033']);
    await expect(linhas.nth(0)).toContainText('(teste, não soma)');
    await expect(linhas.nth(7)).toContainText('referência: pode mudar');
    await expect(page.locator('.grafico g')).toHaveCount(8);
  });

  test('Simples: the kind of revenue comes from the official table, the fator R picks the annex and the steps show it', async ({ page }) => {
    // 4.000 × 12 ÷ 240.000 = 20%: below 28%, so the kind of revenue 9 (fator R) falls in Annex V.
    await abrir(page, '#atividade=servicos-geral&valor=20.000%2C00&uf=SP&regime=simples&empresaNova=nao&rbt12=240.000%2C00&receitaSimples=9&folhaSimples=4.000%2C00&foraDoDas=nao&clientes=consumidores');
    await expect(titulo(page)).toBeVisible();
    const simples = page.locator('.resultado__simples');
    await expect(simples).toContainText('Anexo V do Simples, pela tabela oficial da Receita');
    await expect(simples).toContainText('= 20%, abaixo de 28%: Anexo V. Com R$ 1.600,00 a mais de folha por mês, seria o Anexo III.');
    await expect(page.getByLabel('Que tipo de receita a empresa tem no Simples?', { exact: true }).locator('option')).not.toHaveCount(0);
  });

  test('Simples Annex IV: the CPP outside the DAS is shown apart, from the payroll', async ({ page }) => {
    await abrir(page, '#atividade=servicos-geral&valor=20.000%2C00&uf=SP&regime=simples&empresaNova=sim&receitaSimples=14&folhaSimples=5.000%2C00&foraDoDas=nao&clientes=consumidores');
    await expect(titulo(page)).toBeVisible();
    await expect(page.locator('.resultado__simples')).toContainText('média dos meses de atividade vezes 12');
    await expect(page.getByText(/Anexo IV: o INSS da empresa \(CPP\) é pago fora do DAS, 20% da folha: R\$ 1\.000,00 por mês/).first()).toBeAttached();
  });

  test('Screen reader: the chart is one image with every year in its name, and the table repeats the numbers', async ({ page }) => {
    await abrir(page, '#atividade=servicos-geral&valor=10.000%2C00&uf=SP&regime=presumido&iss=5&clientes=consumidores');
    const nome = await page.getByRole('img', { name: /Imposto sobre o consumo por mês/ }).getAttribute('aria-label');
    for (const ano of ['2026', '2033']) expect(nome).toContain(ano);
    expect(nome).toContain('A tabela abaixo traz os mesmos números');
    await expect(page.getByRole('table', { name: 'Impostos sobre o consumo por mês, cobrando o mesmo preço' })).toBeVisible();
  });

  test('User completes guided-assistant mode and switches modes mid-calculation: same answers, same result', async ({ page }) => {
    await abrir(page);
    await responder(page, 'O que você vende?', 'Serviços em geral');
    await page.getByRole('button', { name: 'Uma pergunta por vez' }).click();
    await expect(page.getByText(/^Pergunta \d+ de \d+$/)).toBeVisible();
    // The assistant starts at the first question not answered yet.
    await expect(page.getByLabel('Quanto você fatura por mês?', { exact: true })).toBeVisible();
    const respostas = new Map(RESPOSTAS);
    for (let passo = 0; passo < 15 && !(await titulo(page).isVisible()); passo++) {
      const rotulo = (await page.locator('.simulador__assistente .campo__topo label').innerText()).trim();
      const valor = respostas.get(rotulo);
      if (valor !== undefined) await responder(page, rotulo, valor);
      const proxima = page.getByRole('button', { name: 'Próxima' });
      if (await proxima.isVisible()) await proxima.click();
    }
    await expect(titulo(page)).toHaveText(CONCLUSAO);
    await page.getByRole('button', { name: 'Formulário' }).click();
    await expect(page.getByLabel('Qual é a alíquota de ISS do seu serviço (%)?', { exact: true })).toHaveValue('5');
    await expect(titulo(page)).toHaveText(CONCLUSAO);
  });

  test('Visitor does not know the ISS rate: the index card says where to find it, then 5% is assumed and listed', async ({ page }) => {
    await abrir(page);
    for (const [r, v] of RESPOSTAS.filter(([r]) => !r.startsWith('Qual é a alíquota de ISS'))) await responder(page, r, v);
    const campo = page.locator('.campo').filter({ hasText: 'Qual é a alíquota de ISS do seu serviço (%)?' });
    await campo.getByRole('button', { name: 'Não sei' }).click();
    await expect(campo.getByText('Está na nota fiscal de serviço que você emite')).toBeVisible();
    await campo.getByRole('button', { name: /Continuar sem saber/ }).click();
    await expect(titulo(page)).toHaveText(CONCLUSAO);
    await expect(page.getByText('ISS suposto: 5%, o máximo permitido pela lei.')).toBeVisible();
  });

  test('User clicks "Não sei" on the regime question: an easier question answers it', async ({ page }) => {
    await abrir(page);
    const campo = page.locator('.campo').filter({ hasText: 'Como sua empresa paga impostos hoje?' });
    await campo.getByRole('button', { name: 'Não sei' }).click();
    await campo.getByRole('button', { name: /boleto único todo mês/ }).click();
    await expect(page.getByLabel('Como sua empresa paga impostos hoje?', { exact: true })).toHaveValue('simples');
  });

  test('User opens a help icon: the plain-language note shows and the button says it is expanded', async ({ page }) => {
    await abrir(page);
    const ajuda = page.getByRole('button', { name: 'Ajuda sobre: Quanto você fatura por mês?' });
    await ajuda.click();
    await expect(ajuda).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.postit')).toContainText('O total das notas fiscais de um mês típico');
  });

  test('Editing an estimated rate: a higher CBS reference raises 2033', async ({ page }) => {
    await abrir(page);
    for (const [r, v] of RESPOSTAS) await responder(page, r, v);
    await expect(titulo(page)).toHaveText(CONCLUSAO);
    await expect(page.getByText(/Usando 10,5% \(a de 2027/)).toBeVisible();
    await page.evaluate(() => {
      const w = window as unknown as { longas: number[] };
      w.longas = [];
      new PerformanceObserver((l) => { for (const t of l.getEntries()) w.longas.push(t.duration); }).observe({ type: 'longtask' });
    });
    const antes = Date.now();
    await responder(page, 'Alíquota da CBS a partir de 2029 (%)', '12');
    await expect(titulo(page)).not.toHaveText(CONCLUSAO);
    // The engine runs in the Web Worker: the page's main thread has no task over 100 ms meanwhile.
    const longas = await page.evaluate(() => (window as unknown as { longas: number[] }).longas.filter((d) => d > 100));
    expect(longas).toEqual([]);
    const espera = Date.now() - antes;
    // 250 ms of debounce plus the engine for 8 years and both readings.
    expect(espera).toBeLessThan(3_000);
    test.info().annotations.push({ type: 'recalculo-ms', description: String(espera) });
  });

  test('Share link: opening it restores the answers and the result', async ({ page }) => {
    await abrir(page);
    for (const [r, v] of RESPOSTAS) await responder(page, r, v);
    await expect(titulo(page)).toHaveText(CONCLUSAO);
    const link = await copiarLink(page);
    expect(link).toContain('#atividade=servicos-geral');
    const outra = await page.context().newPage();
    await outra.goto(link);
    await expect(titulo(outra)).toHaveText(CONCLUSAO, { timeout: 30_000 });
    await expect(outra.getByLabel('Em que estado fica a empresa?', { exact: true })).toHaveValue('SP');
  });

  for (const tema of ['light', 'dark'] as const) {
    test(`axe finds no violations with the result on screen (${tema} theme)`, async ({ page }) => {
      await page.addInitScript((t) => { localStorage.setItem('calculanf-theme', t); }, tema);
      await abrir(page, '#atividade=mercadorias-geral&valor=10.000%2C00&uf=RJ&regime=real&compras=4.000%2C00&clientes=misto&regimeCliente=real');
      await expect(titulo(page)).toBeVisible();
      await page.locator('.campo__ajuda-botao').first().click();
      await page.evaluate(readFileSync(axePath, 'utf8')); // evaluate is not subject to the CSP
      const violacoes = await page.evaluate(async () => {
        const r = await (window as unknown as { axe: { run: (c: unknown, o: unknown) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }> } })
          .axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
        return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join(', ')}`);
      });
      expect(violacoes).toEqual([]);
    });

    test(`help note and "Não sei" card keep dark text on their light paper (${tema} theme)`, async ({ page }) => {
      await page.addInitScript((t) => { localStorage.setItem('calculanf-theme', t); }, tema);
      await abrir(page, '');
      await page.locator('.campo__ajuda-botao').first().click();
      await page.locator('.campo__naosei-botao').first().click();
      // axe does not measure contrast on rotated or clipped boxes, so the colors are checked directly.
      const cores = await page.evaluate(() => [...document.querySelectorAll('.postit, .ficha p')].map((e) => getComputedStyle(e).color));
      expect(cores.length).toBeGreaterThanOrEqual(2);
      for (const c of cores) expect(c).toBe('rgb(43, 33, 24)');
    });

    test(`print on A4 hides the questions and keeps the disclaimer (${tema} theme)`, async ({ page, browserName }, info) => {
      await page.addInitScript((t) => { localStorage.setItem('calculanf-theme', t); }, tema);
      await abrir(page, '#atividade=servicos-geral&valor=10.000%2C00&uf=SP&regime=presumido&iss=5&clientes=consumidores');
      await expect(titulo(page)).toHaveText(CONCLUSAO);
      await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
      // The printout is laid out on the A4 page (794 px at 96 dpi), whatever the device.
      await page.setViewportSize({ width: 794, height: 1123 });
      await page.emulateMedia({ media: 'print' });
      await expect(page.getByText('O que este cálculo não considera')).toBeVisible();
      await expect(page.locator('.resultado > details.detalhes[open]')).toHaveCount(2);
      const fundo = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      expect(fundo, 'o papel impresso é sempre claro').not.toBe('rgb(0, 0, 0)');
      const sobra = await page.evaluate(() => (document.querySelector('.tabela')?.getBoundingClientRect().right ?? 0) - (document.querySelector('.resultado')?.getBoundingClientRect().right ?? 0));
      expect(sobra, 'a tabela cabe na largura da folha').toBeLessThanOrEqual(1);
      await expect(page.locator('.simulador')).toBeHidden();
      await expect(page.locator('.aviso-educativo')).toBeVisible();
      await expect(page.locator('.compartilhar')).toBeHidden();
      if (browserName === 'chromium' && info.project.name === 'desktop') {
        await page.pdf({ path: info.outputPath(`comparativo-a4-${tema}.pdf`), format: 'A4', printBackground: true });
      }
    });
  }
});
