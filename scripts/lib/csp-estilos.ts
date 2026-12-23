/**
 * Relaxes only the `style-src` of the Content Security Policy Astro writes in each page
 * (add-security-hardening, design decision 2b). The paper sheets and the symbol background are
 * drawn with `style="..."` attributes chosen at build time; with hashes in `style-src` the browser
 * ignores `'unsafe-inline'` and blocks them. `script-src` stays strict: Astro's hashes, plus the hash
 * of every inline script of the page that Astro left out (`is:inline`, such as the theme script
 * that runs before the first paint).
 */
import { createHash } from 'node:crypto';

/** The style policy the site uses. */
export const ESTILOS = "style-src 'self' 'unsafe-inline'";

/**
 * Rewrites the `style-src` directive of every CSP meta tag in one HTML page.
 * @param html - The page.
 * @returns The page with `style-src` replaced, and how many tags changed.
 */
export function relaxarEstilos(html: string): { html: string; trocas: number } {
  let trocas = 0;
  const inline = hashesInline(html);
  const saida = html.replace(/(<meta http-equiv="content-security-policy" content=")([^"]*)(")/gi, (_t, a: string, politica: string, b: string) => {
    trocas++;
    const diretivas = politica.split(';').map((d) => d.trim()).filter((d) => d !== '' && !d.startsWith('style-src'))
      .map((d) => (d.startsWith('script-src') ? [d, ...inline.filter((h) => !d.includes(h))].join(' ') : d));
    return `${a}${[...diretivas, ESTILOS].join(';')}${b}`;
  });
  return { html: saida, trocas };
}

/**
 * The CSP hashes of the inline scripts of a page (those without `src`), as the browser computes them.
 * @param html - The page.
 * @returns One `'sha256-…'` source per inline script, without repeats.
 */
export function hashesInline(html: string): string[] {
  const hashes = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((m) => `'sha256-${createHash('sha256').update(m[1] ?? '', 'utf8').digest('base64')}'`);
  return [...new Set(hashes)];
}
