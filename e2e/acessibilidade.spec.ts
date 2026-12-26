/**
 * Accessibility of every page (add-site-shell tasks 9.1, 12.1 and 12.2): axe finds no WCAG 2.1 AA
 * violation in either theme, the keyboard reaches the main content with a visible focus, and the
 * About page links to the versions in use.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test, type Page } from '@playwright/test';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const PAGINAS = [
  '/', '/comparativo/', '/simulador-pme/', '/simulador-empresa/', '/calculadora-itens/', '/como-calculamos/', '/guias/',
  '/guia/reforma-tributaria/', '/glossario/', '/glossario/cbs/', '/sobre/', '/contato/', '/privacidade/', '/termos/', '/cookies/', '/licencas/', '/apoie/',
];

async function axe(page: Page): Promise<string[]> {
  await page.evaluate(readFileSync(axePath, 'utf8')); // evaluate is not subject to the CSP
  return page.evaluate(async () => {
    const r = await (window as unknown as { axe: { run: (c: unknown, o: unknown) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }> } })
      .axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join(', ')}`);
  });
}

test.describe('acessibilidade de todas as páginas', () => {
  for (const tema of ['light', 'dark'] as const) {
    for (const url of PAGINAS) {
      test(`axe: ${url} (${tema})`, async ({ page }) => {
        await page.addInitScript((t) => { localStorage.setItem('calculanf-theme', t); }, tema);
        // Outside services (the Turnstile of the forms) are not part of the page under test.
        await page.route(/^https:\/\/(?!localhost)/, (r) => r.abort());
        await page.goto(url);
        await page.waitForLoadState('networkidle');
        expect(await axe(page)).toEqual([]);
      });
    }
  }

  test('keyboard: the first Tab stops have a visible focus', async ({ page }) => {
    await page.goto('/');
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('Tab');
      const visivel = await page.evaluate(() => {
        const el = document.activeElement;
        if (el === null || el === document.body) return false;
        const s = getComputedStyle(el);
        return (s.outlineStyle !== 'none' && s.outlineWidth !== '0px') || s.boxShadow !== 'none';
      });
      expect(visivel).toBe(true);
    }
  });

  test('keyboard: the Sumário menu opens with Enter, keeps Tab inside and closes with Escape', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.locator('#abrir-menu').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#sumario')).toBeVisible();
    await expect(page.locator('#abrir-menu')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#fechar-menu')).toBeFocused();
    const total = await page.locator('#sumario').locator('a, button').count();
    for (let i = 0; i < total + 1; i++) {
      await page.keyboard.press('Tab');
      await expect(page.evaluate(() => document.activeElement?.closest('#sumario') !== null)).resolves.toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(page.locator('#sumario')).toBeHidden();
    await expect(page.locator('#abrir-menu')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#abrir-menu')).toBeFocused();
  });

  test('About links to the versions in use', async ({ page }) => {
    await page.goto('/sobre/');
    await page.getByRole('link', { name: 'Como calculamos: versões em uso' }).click();
    await expect(page.locator('#versoes')).toBeVisible();
    await expect(page.locator('#versao-banco')).not.toHaveText('carregando…');
  });
});
