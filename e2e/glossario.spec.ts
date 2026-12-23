/** The glossary search (add-site-shell task 6.4). */
import { expect, test } from '@playwright/test';

test.describe('glossário', () => {
  test('lists every entry and filters by name or description, ignoring accents', async ({ page }) => {
    await page.goto('/glossario/');
    const itens = page.locator('.glossario li:visible');
    await expect(itens).toHaveCount(3);
    await page.getByLabel('Buscar no glossário').fill('contribuicao');
    await expect(itens).toHaveCount(1);
    await expect(itens.first()).toContainText('CBS');
    await expect(page.locator('#busca-resultado')).toHaveText('1 termo');
    await page.getByLabel('Buscar no glossário').fill('xyzw');
    await expect(itens).toHaveCount(0);
    await expect(page.getByText('Nenhum termo encontrado. Tente outra palavra.')).toBeVisible();
  });
});
