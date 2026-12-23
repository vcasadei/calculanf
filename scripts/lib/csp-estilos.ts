/**
 * Relaxes only the `style-src` of the Content Security Policy Astro writes in each page
 * (add-security-hardening, design decision 2b). The paper sheets and the symbol background are
 * drawn with `style="..."` attributes chosen at build time; with hashes in `style-src` the browser
 * ignores `'unsafe-inline'` and blocks them. `script-src` stays strict, with Astro's hashes.
 */

/** The style policy the site uses. */
export const ESTILOS = "style-src 'self' 'unsafe-inline'";

/**
 * Rewrites the `style-src` directive of every CSP meta tag in one HTML page.
 * @param html - The page.
 * @returns The page with `style-src` replaced, and how many tags changed.
 */
export function relaxarEstilos(html: string): { html: string; trocas: number } {
  let trocas = 0;
  const saida = html.replace(/(<meta http-equiv="content-security-policy" content=")([^"]*)(")/gi, (_t, a: string, politica: string, b: string) => {
    trocas++;
    const diretivas = politica.split(';').map((d) => d.trim()).filter((d) => d !== '' && !d.startsWith('style-src'));
    return `${a}${[...diretivas, ESTILOS].join(';')}${b}`;
  });
  return { html: saida, trocas };
}
