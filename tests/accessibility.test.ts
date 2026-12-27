/**
 * Accessibility — structural checks on built HTML files.
 *
 * Task 12.3: verify semantic HTML structure in the built site:
 * - proper <header>, <nav>, <main>, <footer>
 * - single h1 per page, no skipped heading levels
 * - lang attribute on <html>
 * - aria-label on nav elements
 * - images have alt attributes
 *
 * No browser needed — reads the static output directly.
 */

import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * All public pages to test (relative to dist/).
 */
const PAGES = [
  'index.html',
  'simulador-pme/index.html',
  'simulador-empresa/index.html',
  'calculadora-itens/index.html',
  'comparativo/index.html',
  'guias/index.html',
  'glossario/index.html',
  'sobre/index.html',
  'termos/index.html',
  'privacidade/index.html',
  'cookies/index.html',
  'licencas/index.html',
  'contato/index.html',
];

/**
 * Count occurrences of a tag in HTML.
 */
function countTags(html: string, tag: string): number {
  const regex = new RegExp(`<${tag}\\b[^>]*>`, 'gi');
  const matches = html.match(regex);
  return matches ? matches.length : 0;
}

/**
 * Extract tag content for hierarchy checking.
 */
function extractHeadings(html: string): Array<{ tag: string; level: number }> {
  const regex = /<(h[1-6])[^>]*>(.*?)<\/\1>/gi;
  const results: Array<{ tag: string; level: number }> = [];
  let match;
  while ((match = regex.exec(html)) !== null) {
    const tag = match[1] ?? '';
    if (tag) {
      results.push({ tag, level: parseInt(tag.charAt(1), 10) });
    }
  }
  return results;
}

/**
 * Extract all img tags with their attributes.
 */
function extractImages(html: string): string[] {
  const regex = /<img([^>]*)>/gi;
  const results: string[] = [];
  let match;
  while ((match = regex.exec(html)) !== null) {
    const attrs = match[1];
    if (attrs) {
      results.push(attrs);
    }
  }
  return results;
}

/**
 * Check if an attribute exists in a tag string.
 */
function hasAttr(tagAttrs: string, attr: string): boolean {
  return new RegExp(`\\b${attr}\\b`, 'i').test(tagAttrs);
}

/**
 * Run structural checks on a single page's HTML.
 * @param pagePath - Path relative to dist/.
 */
/**
 * The text of an HTML fragment: removes tags repeatedly, so that a tag made of the
 * leftovers of another one is removed too.
 * @param html - The fragment.
 * @returns The fragment without any tag.
 */
function textoSemTags(html: string): string {
  let antes: string;
  let texto = html;
  do {
    antes = texto;
    texto = texto.replace(/<[^>]*>/g, '');
  } while (texto !== antes);
  return texto;
}

function checkPage(pagePath: string): void {
  const html = readFileSync(join('dist', pagePath), 'utf-8');
  const issues: string[] = [];

  // Check lang attribute
  if (!/<html[^>]*\blang=/i.test(html)) {
    issues.push('Missing lang attribute on <html>');
  }

  // Check single h1
  const h1Count = countTags(html, 'h1');
  if (h1Count === 0) {
    issues.push('Missing h1');
  } else if (h1Count > 1) {
    issues.push(`Multiple h1 elements (${String(h1Count)})`);
  }

  // Check landmarks
  if (!/<main\b/i.test(html)) {
    issues.push('Missing <main> element');
  }
  if (!/<header\b/i.test(html)) {
    issues.push('Missing <header> element');
  }
  if (!/<footer\b/i.test(html)) {
    issues.push('Missing <footer> element');
  }

  // Check nav elements have aria-label
  const navRegex = /<nav([^>]*)>/gi;
  let navMatch;
  while ((navMatch = navRegex.exec(html)) !== null) {
    const attrs = navMatch[1];
    if (attrs && !hasAttr(attrs, 'aria-label')) {
      issues.push('Nav element missing aria-label');
      break;
    }
  }

  // Check heading hierarchy
  const headings = extractHeadings(html);
  for (let i = 1; i < headings.length; i++) {
    const prev = headings[i - 1];
    const curr = headings[i];
    if (prev && curr && curr.level > prev.level + 1) {
      issues.push(
        `Heading level skipped: h${String(prev.level)} -> h${String(curr.level)}`,
      );
    }
  }

  // Check all images have alt
  const images = extractImages(html);
  for (const imgAttrs of images) {
    if (!hasAttr(imgAttrs, 'alt')) {
      issues.push('Image missing alt attribute');
      break;
    }
  }

  // Check all links have text content or aria-label
  // Match complete <a ...>...</a> blocks, then check for aria-label or text
  const linkBlockRegex = /<a([^>]*)>([\s\S]*?)<\/a>/gi;
  let linkBlockMatch;
  while ((linkBlockMatch = linkBlockRegex.exec(html)) !== null) {
    const attrs = linkBlockMatch[1];
    const inner = linkBlockMatch[2];
    if (attrs && !hasAttr(attrs, 'aria-label')) {
      // Strip nested tags until none is left: one pass can leave a tag behind ("<<b>i>"),
      // which would count as text (CodeQL js/incomplete-multi-character-sanitization).
      const text = textoSemTags(inner ?? '').trim();
      if (!text || text.length === 0) {
        issues.push('Link missing text content and aria-label');
        break;
      }
    }
  }

  if (issues.length > 0) {
    throw new Error(
      `HTML structure violations on /${pagePath}: ${issues.join('; ')}`,
    );
  }
}
for (const pagePath of PAGES) {
  it(`semantic HTML on /${pagePath}`, () => {
    checkPage(pagePath);
  });
}

it('the link text check removes every tag and keeps the text around them', () => {
  expect(textoSemTags('<span class="x">Simular</span>')).toBe('Simular');
  expect(textoSemTags('<<b>i>')).toBe('i>');
  expect(textoSemTags('<sc<b>ript>')).toBe('ript>');
  expect(textoSemTags('<a><<b>>')).toBe('>');
  expect(textoSemTags('<svg><path d="M0"/></svg>')).toBe('');
});
