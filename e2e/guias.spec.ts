/** Guide pages (change add-monetization, task group 5). */
import { expect, test } from '@playwright/test';

test('the list groups the guides, and a guide shows dates, data version, sources and the disclaimer', async ({ page }) => {
  await page.goto('/guias/');
  await expect(page.getByRole('heading', { level: 2, name: 'Dúvidas comuns' })).toBeVisible();
  await page.locator('#conteudo').getByRole('link', { name: 'O que é a Reforma Tributária?' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'O que é a Reforma Tributária?' })).toBeVisible();
  const sobre = page.locator('#sobre-este-guia + table');
  for (const linha of ['Publicado em', 'Última revisão', 'Dados usados', 'Fontes']) await expect(sobre.getByRole('rowheader', { name: linha })).toBeVisible();
  await expect(sobre).toContainText(/\d{2}\/\d{2}\/\d{4}/);
  await expect(sobre).toContainText(/Tabelas oficiais V\d{4}/);
  await expect(sobre.getByRole('link', { name: 'LC 214/2025' })).toHaveAttribute('href', /^https:\/\/www\.planalto\.gov\.br\//);
  await expect(page.locator('#conteudo')).toContainText('Conteúdo educativo');
});

test('"Simular para o meu caso" opens the simulator', async ({ page }) => {
  await page.goto('/guia/como-usar-a-calculadora/');
  await page.getByRole('link', { name: 'Simular para o meu caso' }).click();
  await expect(page).toHaveURL(/\/simulador-pme\/?$/);
  await expect(page.locator('#conteudo').getByLabel('O que melhor descreve você?')).toBeVisible();
});

test('a guide link with the profile opens the simulator with it selected', async ({ page }) => {
  await page.goto('/simulador-pme/#perfil=tech');
  await expect(page.locator('#conteudo').getByLabel('O que melhor descreve você?')).toHaveValue('tech');
  await page.goto('/comparativo/#atividade=saude');
  await expect(page.locator('#conteudo').locator('#campo-atividade')).toHaveValue('saude');
});

test('the ten approved guides are listed and open', async ({ page }) => {
  await page.goto('/guias/');
  const enderecos = await page.locator('#conteudo a[href^="/guia/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
  expect(enderecos).toHaveLength(10);
  for (const e of enderecos) {
    await page.goto(e);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.locator('#conteudo')).not.toContainText('{{');
    await expect(page.getByRole('link', { name: 'Simular para o meu caso' })).toBeVisible();
  }
});
