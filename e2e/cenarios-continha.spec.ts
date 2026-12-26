/**
 * The 24 documented scenarios (change add-assistant-form-filling, task 8.1): type the sentence,
 * answer Continha's questions, check the receipt, confirm and check the filled simulator. With
 * `CAPTURAR=1` (desktop only) each one also saves `docs/imagens/cenarios/NN.jpg`, a JPEG at quality
 * 80 with the receipt next to the simulator it filled (task 8.2).
 */
import { mkdirSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { CENARIOS, type Cenario } from './cenarios-continha.ts';
import { respostasGuardadas } from './respostas.ts';

const CAPTURAR = process.env['CAPTURAR'] === '1';
const PASTA = 'docs/imagens/cenarios';

const botao = (page: Page) => page.locator('astro-island:not([ssr]) .continha__botao');
const painel = (page: Page) => page.locator('#continha-painel');
const recibo = (page: Page) => painel(page).locator('.recibo-continha');

/** The receipt's lines as the visitor sees them: label, value with its R$ or %, old value. */
async function linhasDoRecibo(r: Locator): Promise<string[][]> {
  return r.locator('.recibo-continha__linha').evaluateAll((lis) => lis.map((li) => {
    const rotulo = li.querySelector('label')?.textContent ?? '';
    const select = li.querySelector('select');
    const input = li.querySelector('input');
    const entrada = li.querySelector('.recibo-continha__entrada');
    let valor = '';
    if (select !== null) valor = select.selectedOptions[0]?.textContent ?? '';
    else if (input !== null) {
      const antes = entrada?.firstElementChild?.textContent === 'R$' ? 'R$ ' : '';
      const depois = entrada?.lastElementChild?.textContent === '%' ? '%' : '';
      valor = `${antes}${input.value}${depois}`;
    }
    const velho = li.querySelector('.recibo-continha__antes s')?.textContent;
    return velho === undefined ? [rotulo, valor] : [rotulo, valor, velho];
  }));
}

/** Puts the two screenshots side by side on paper and saves them as one JPEG. */
async function juntar(page: Page, numero: number, esquerda: Buffer, direita: Buffer | null): Promise<void> {
  const img = (b: Buffer): string => `<img src="data:image/png;base64,${b.toString('base64')}">`;
  const folha = await page.context().newPage();
  await folha.setViewportSize({ width: 1400, height: 900 });
  await folha.setContent(`<!doctype html><style>body{margin:0}#nota{display:inline-flex;gap:20px;align-items:flex-start;padding:20px;background:#F4EEE8}img{display:block;border:1px solid #2A1E3B;max-height:760px;max-width:${direita === null ? "1200px" : "700px"};object-fit:cover;object-position:top}</style><div id="nota">${img(esquerda)}${direita === null ? '' : img(direita)}</div>`);
  mkdirSync(PASTA, { recursive: true });
  await folha.locator('#nota').screenshot({ path: `${PASTA}/${String(numero).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 80 });
  await folha.close();
}

async function percorrer(page: Page, c: Cenario, capturar: boolean): Promise<void> {
  // A tall window, so the whole receipt fits in Continha's panel for the screenshot.
  if (capturar) await page.setViewportSize({ width: 1280, height: 1600 });
  await page.goto(c.pagina);
  // For the screenshot only: the panel grows with its content instead of scrolling inside.
  if (capturar) await page.addStyleTag({ content: '.continha__painel{max-height:none!important}.continha__painel .assistente{overflow:visible!important}' });
  await botao(page).click();
  await expect(painel(page).locator('.assistente')).toBeVisible();
  await painel(page).getByLabel('Sua pergunta, ou sua empresa em uma frase').fill(c.frase);
  await painel(page).getByRole('button', { name: 'Perguntar' }).click();

  for (const [pergunta, resposta] of c.escolhas) {
    const grupo = painel(page).getByRole('group', { name: pergunta, exact: true });
    await grupo.getByRole('button', { name: resposta, exact: true }).click();
  }

  if (c.fim === 'nao-entendi') {
    await expect(painel(page)).toContainText('Não entendi.');
    await expect(painel(page).getByRole('button', { name: 'Avise a gente' })).toBeVisible();
    if (capturar) await juntar(page, c.numero, await painel(page).screenshot({ animations: 'disabled' }), null);
    return;
  }

  if (c.fim === 'itens') {
    const link = painel(page).getByRole('link', { name: 'Abrir a calculadora de itens' });
    await expect(link).toHaveAttribute('href', `/calculadora-itens#busca=${c.preenche?.['busca'] ?? ''}`);
    const fala = capturar ? await painel(page).screenshot({ animations: 'disabled' }) : null;
    await link.click();
    await page.waitForURL(/\/calculadora-itens/);
    await expect(page.locator('#conteudo').getByRole('searchbox').first()).toHaveValue(c.preenche?.['busca'] ?? '');
    if (fala !== null) await juntar(page, c.numero, fala, await page.locator('#conteudo .folha').filter({ has: page.getByRole('searchbox') }).first().screenshot({ animations: 'disabled' }));
    return;
  }

  await expect(recibo(page).getByRole('heading', { name: `Entendi: ${c.simulador ?? ''}` })).toBeFocused();
  expect(await linhasDoRecibo(recibo(page))).toEqual(c.linhas?.map((l) => [...l]));
  const motivo = recibo(page).locator('.recibo-continha__motivo');
  if (c.motivo === undefined) await expect(motivo).toHaveCount(0);
  else await expect(motivo).toHaveText(c.motivo);
  const fala = capturar ? await recibo(page).screenshot({ animations: 'disabled' }) : null;
  const antes = page.url();
  await recibo(page).getByRole('button', { name: 'Preencher' }).click();

  if (c.pagina === '/') await page.waitForURL((u) => u.href !== antes && u.pathname !== '/');
  else await expect(painel(page)).toContainText('Pronto, preenchi o formulário.');
  const resposta = async (id: string): Promise<string | null> => new URLSearchParams(await respostasGuardadas(page)).get(id);
  for (const [id, valor] of Object.entries(c.preenche ?? {})) await expect.poll(() => resposta(id), { message: id }).toBe(valor);

  if (c.texto !== undefined) await expect(page.locator('#conteudo')).toContainText(c.texto);
  if (fala === null) return;
  const modos = page.locator('.simulador__modos');
  if (c.texto === undefined) {
    if (await painel(page).isVisible()) await page.keyboard.press('Escape');
    await modos.getByRole('button', { name: 'Formulário' }).click();
  } else if (await painel(page).isVisible()) await page.keyboard.press('Escape');
  const formulario = page.locator('#conteudo .prancheta__folha');
  const caixa = await formulario.boundingBox();
  const corte = caixa === null ? undefined : { x: caixa.x, y: caixa.y, width: caixa.width, height: Math.min(caixa.height, 760) };
  await juntar(page, c.numero, fala, await page.screenshot({ animations: 'disabled', fullPage: true, ...(corte === undefined ? {} : { clip: corte }) }));
}

test.describe('Continha: os 24 cenários documentados', () => {
  for (const c of CENARIOS) {
    test(`${String(c.numero).padStart(2, '0')}: ${c.frase}`, async ({ page }, info) => {
      await percorrer(page, c, CAPTURAR && info.project.name === 'desktop');
    });
  }
});
