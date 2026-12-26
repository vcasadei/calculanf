/** The "Apoie" page (change add-monetization, task group 10): reachable, and the Pix code copies whole. */
import { expect, test } from '@playwright/test';
import { APOIO } from '../src/lib/apoio.ts';

test('from the footer to the support page, with the three ways to help', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Institucional' }).getByRole('link', { name: 'Apoie o projeto' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Apoie o projeto' })).toBeVisible();
  const conteudo = page.locator('#conteudo');
  await expect(conteudo.getByRole('link', { name: 'GitHub Sponsors' })).toHaveAttribute('href', APOIO.github);
  await expect(conteudo.getByRole('link', { name: 'Buy Me a Coffee' })).toHaveAttribute('href', APOIO.cafe);
  const qr = conteudo.getByRole('img', { name: /QR code do Pix/ });
  await expect(qr).toBeVisible();
  expect(await qr.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
});

test('"Copiar código Pix" copies the exact code', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/apoie/');
  await page.getByRole('button', { name: 'Copiar código Pix' }).click();
  await expect(page.getByText('Código copiado.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(APOIO.pixCopiaECola);
});
