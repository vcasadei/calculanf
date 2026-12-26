/**
 * Continha fills the forms (change add-assistant-form-filling, task groups 5 and 6): a sentence
 * becomes the "Entendi" receipt; "Preencher" fills the open form or opens the chosen simulator;
 * the sentence never leaves the browser, except in an error report the visitor sends.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test, type Page } from '@playwright/test';
import { respostasGuardadas } from './respostas.ts';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const PME = '/simulador-pme/#perfil=tech&receita=10.000%2C00&uf=SP&regimeAtual=simples&prolabore=1.621%2C00&folha=0';

const botao = (page: Page) => page.locator('astro-island:not([ssr]) .continha__botao');
const painel = (page: Page) => page.locator('#continha-painel');
const recibo = (page: Page) => painel(page).locator('.recibo-continha');

async function abrir(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await botao(page).click();
  await expect(painel(page).locator('.assistente')).toBeVisible();
}

async function dizer(page: Page, frase: string): Promise<void> {
  await painel(page).getByLabel('Sua pergunta, ou sua empresa em uma frase').fill(frase);
  await painel(page).getByRole('button', { name: 'Perguntar' }).click();
}

async function axe(page: Page): Promise<string[]> {
  await page.evaluate(readFileSync(axePath, 'utf8'));
  return page.evaluate(async () => {
    const r = await (window as unknown as { axe: { run: (c: unknown, o: unknown) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }> } })
      .axe.run('#continha-painel', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join(', ')}`);
  });
}

test.describe('Continha fills the forms', () => {
  test('From the home page: the receipt, then the PME simulator opens filled in, at the first missing question', async ({ page }) => {
    await abrir(page, '/');
    await expect(painel(page).getByRole('button', { name: 'Descreva sua empresa em uma frase' })).toBeVisible();
    await dizer(page, 'sou programador, faturo 15k por mês, moro em Floripa');
    await expect(recibo(page).getByRole('heading', { name: /^Entendi: Simulador PME/ })).toBeFocused();
    await expect(recibo(page).getByLabel('Quanto você fatura por mês?', { exact: true })).toHaveValue('15.000,00');
    await expect(recibo(page).getByText('de: “15k”')).toBeVisible();
    await expect(recibo(page).getByLabel('Em que município?', { exact: true })).toHaveValue('4205407');
    await recibo(page).getByRole('button', { name: 'Preencher' }).click();
    await page.waitForURL(/\/simulador-pme\?modo=assistente$/);
    const guardadas = async (): Promise<string> => decodeURIComponent(await respostasGuardadas(page));
    await expect.poll(guardadas).toContain('perfil=tech');
    await expect.poll(guardadas).toContain('receita=15.000,00');
    await expect.poll(guardadas).toContain('municipio=4205407');
    await expect(page.locator('.simulador__modos').getByRole('button', { name: 'Uma pergunta por vez' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('After filling, one question at a time does not skip a required question, and lists what is missing', async ({ page }) => {
    await abrir(page, '/');
    await dizer(page, 'sou desenvolvedor PJ, ganho 15 mil por mês de faturamento');
    await recibo(page).getByRole('button', { name: 'Preencher' }).click();
    await page.waitForURL(/\/simulador-pme\?modo=assistente$/);
    const guiado = page.locator('.simulador__assistente');
    const proxima = guiado.getByRole('button', { name: 'Próxima' });
    await expect(guiado.locator('.campo__exigida')).toHaveText('obrigatória');
    await expect(proxima).toBeDisabled();
    await expect(guiado.getByText('Responda esta pergunta para seguir.')).toBeVisible();
    const falta = page.locator('.simulador__falta');
    const rotulo = (await guiado.locator('.campo__topo label').innerText()).trim();
    await expect(falta.getByRole('button', { name: rotulo })).toBeVisible();
    const outra = falta.getByRole('listitem').last().getByRole('button');
    const nome = (await outra.innerText()).trim();
    await outra.click();
    await expect(guiado.locator('.campo__topo label')).toHaveText(nome);
  });

  test('Correcting an open form: old → new, the field changes and every other answer stays', async ({ page }) => {
    await abrir(page, PME);
    await expect(page.getByLabel('Quanto você fatura por mês?').first()).toHaveValue('10.000,00');
    await dizer(page, 'na verdade faturo 25 mil por mês');
    await expect(recibo(page).locator('.recibo-continha__antes')).toContainText('R$ 10.000,00');
    await recibo(page).getByRole('button', { name: 'Preencher' }).click();
    await expect(painel(page)).toContainText('Pronto, preenchi o formulário.');
    // Some questions are still unanswered, so the simulator moved to one question at a time.
    const modos = page.locator('.simulador__modos');
    await expect(modos.getByRole('button', { name: 'Uma pergunta por vez' })).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    await modos.getByRole('button', { name: 'Formulário' }).click();
    await expect(page.locator('#conteudo').getByLabel('Quanto você fatura por mês?')).toHaveValue('25.000,00');
    await expect(page.locator('#conteudo').getByLabel('Quanto você tira de pró-labore por mês?')).toHaveValue('1.621,00');
  });

  test('Visitor fixes a line: the simulator receives the changed value; a line taken out is not filled', async ({ page }) => {
    await abrir(page, '/');
    await dizer(page, 'sou dentista em Belo Horizonte e faturo 30 mil por mês');
    await recibo(page).getByLabel('Quanto você fatura por mês?', { exact: true }).fill('32.500,00');
    await recibo(page).getByRole('button', { name: 'Tirar Em que município?' }).click();
    await recibo(page).getByRole('button', { name: 'Preencher' }).click();
    await page.waitForURL(/\/simulador-pme/);
    const guardadas = async (): Promise<string> => decodeURIComponent(await respostasGuardadas(page));
    await expect.poll(guardadas).toContain('receita=32.500,00');
    expect(await guardadas()).not.toContain('municipio=');
  });

  test('a value the simulator rejects keeps the receipt open with its message', async ({ page }) => {
    await abrir(page, '/');
    await dizer(page, 'sou dentista e faturo 30 mil por mês');
    await recibo(page).getByLabel('Quanto você fatura por mês?', { exact: true }).fill('trinta');
    await recibo(page).getByRole('button', { name: 'Preencher' }).click();
    await expect(recibo(page).getByRole('alert')).toHaveText('Digite um valor em reais, por exemplo 10.000,00');
    await expect(page).toHaveURL(/\/$/);
  });

  test('Visitor gives up: no form is changed', async ({ page }) => {
    await abrir(page, PME);
    await dizer(page, 'faturo 99 mil por mês');
    await recibo(page).getByRole('button', { name: 'Cancelar' }).click();
    await expect(recibo(page)).toHaveCount(0);
    await expect(painel(page)).toContainText('Tudo bem, não mudei nada.');
    await expect(page.locator('#conteudo').getByLabel('Quanto você fatura por mês?')).toHaveValue('10.000,00');
  });

  test('A question first: the period of an amount, then the receipt', async ({ page }) => {
    await abrir(page, '/');
    await dizer(page, 'minha loja fatura 40 mil');
    await expect(painel(page)).toContainText('“40 mil” é por mês ou por ano?');
    await painel(page).getByRole('button', { name: 'por ano' }).click();
    await expect(recibo(page).getByLabel('Quanto você fatura por mês?', { exact: true })).toHaveValue('3.333,33');
    await expect(recibo(page).getByText('40 mil ÷ 12')).toBeVisible();
  });

  test('A product question offers the items calculator with the search', async ({ page }) => {
    await abrir(page, '/');
    await dizer(page, 'quanto de imposto tem numa geladeira');
    await expect(painel(page).getByRole('link', { name: 'Abrir a calculadora de itens' })).toHaveAttribute('href', '/calculadora-itens#busca=geladeira');
  });

  test('Reporting a sentence not understood: the report shows the sentence, editable, and nothing is sent', async ({ page }) => {
    const pedidos: string[] = [];
    page.on('request', (r) => { if (r.method() !== 'GET') pedidos.push(r.url()); });
    await abrir(page, '/');
    await dizer(page, 'tenho um negócio e quero pagar menos');
    await expect(painel(page)).toContainText('Não entendi.');
    await expect(painel(page).getByRole('group', { name: 'Olá! O que você quer fazer?' })).toBeVisible();
    await painel(page).getByRole('button', { name: 'Avise a gente' }).click();
    const campo = page.locator('dialog.relato').getByLabel('O que deu errado?');
    await expect(campo).toHaveValue(/A Continha não entendeu esta frase\.\nFrase: "tenho um negócio e quero pagar menos"/);
    await expect(campo).toBeEditable();
    expect(pedidos).toEqual([]);
  });

  test('Opening another simulator, the sentence stays out of the URL, the storage and the requests', async ({ page }) => {
    const pedidos: string[] = [];
    page.on('request', (r) => { pedidos.push(`${r.url()} ${r.postData() ?? ''}`); });
    await abrir(page, '/comparativo/');
    await dizer(page, 'sou programador zqmarcador e faturo 15 mil por mês');
    await recibo(page).getByRole('button', { name: 'Preencher' }).click();
    await page.waitForURL(/\/simulador-pme/);
    await page.waitForTimeout(300);
    expect(page.url()).not.toContain('zqmarcador');
    expect(await respostasGuardadas(page)).not.toContain('zqmarcador');
    const guardado = await page.evaluate(() => JSON.stringify(Object.entries(localStorage)) + JSON.stringify(Object.entries(sessionStorage)));
    expect(guardado).not.toContain('zqmarcador');
    expect(pedidos.filter((p) => p.includes('zqmarcador'))).toEqual([]);
  });

  test('Leaving the page clears the sentence and the receipt', async ({ page }) => {
    await abrir(page, '/');
    await dizer(page, 'sou programador e faturo 15 mil por mês');
    await expect(recibo(page)).toBeVisible();
    await page.goto('/guias/');
    await page.goBack();
    await botao(page).click();
    await expect(recibo(page)).toHaveCount(0);
    await expect(painel(page)).not.toContainText('faturo 15 mil');
  });

  for (const tema of ['light', 'dark'] as const) {
    test(`axe: the receipt (${tema})`, async ({ page }) => {
      await page.addInitScript((t) => { localStorage.setItem('calculanf-theme', t); }, tema);
      await abrir(page, PME);
      await dizer(page, 'na verdade faturo 25 mil por mês e moro em BH');
      await expect(recibo(page)).toBeVisible();
      expect(await axe(page)).toEqual([]);
    });
  }
});

test('On /assistente the same input takes a sentence and prints the receipt', async ({ page }) => {
  await page.goto('/assistente');
  const conversa = page.locator('#conteudo .assistente');
  await conversa.getByLabel('Sua pergunta, ou sua empresa em uma frase').fill('sou advogada e faturo 25 mil por mês');
  await conversa.getByRole('button', { name: 'Perguntar' }).click();
  await expect(conversa.locator('.recibo-continha').getByLabel('Quanto você fatura por mês?', { exact: true })).toHaveValue('25.000,00');
});
