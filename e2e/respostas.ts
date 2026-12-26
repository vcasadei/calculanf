/** Helpers for the answers the calculators keep out of the address (`src/lib/endereco.ts`). */
import { expect, type Page } from '@playwright/test';

/**
 * The encoded answers the open page keeps.
 * @param page - The page.
 * @returns The answers, as they go after the `#` of a share link; empty when there are none.
 */
export function respostasGuardadas(page: Page): Promise<string> {
  return page.evaluate(() => (history.state as { respostas?: string } | null)?.respostas ?? '');
}

/**
 * Clicks "Copiar link" and reads the clipboard.
 * @param page - The page, with the button on screen.
 * @returns The link copied.
 */
export async function copiarLink(page: Page): Promise<string> {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Copiar link' }).click();
  await expect(page.getByText(/^Link copiado/)).toBeVisible();
  return page.evaluate(() => navigator.clipboard.readText());
}
