/** Fakes of Google and of Cloudflare's country lookup for the ads tests. */
import type { Page } from '@playwright/test';

const REDE = /googlesyndication|doubleclick/;

/** Fills every ad and tells the network all an ad script can easily learn about the address. */
const ADSENSE_FALSO = `
  document.querySelectorAll('ins.adsbygoogle').forEach(function (ins, i) {
    var nav = performance.getEntriesByType('navigation')[0];
    var q = new URLSearchParams({ i: i, url: location.href, doc: document.URL, ref: document.referrer, nav: nav ? nav.name : '', npa: window.adsbygoogle.requestNonPersonalizedAds });
    fetch('https://googleads.g.doubleclick.net/pagead/ads?' + q, { mode: 'no-cors' });
    var a = document.createElement('div'); a.className = 'anuncio-falso'; a.style.cssText = 'width:100%;height:100%;background:#888'; ins.append(a);
  });
  document.cookie = '__gads=teste; Path=/';
`;

/** What the fakes answer. */
export interface Opcoes { pais?: string | null; escolha?: string; script?: string | null; atraso?: number }

/**
 * Replaces the ad network and the country lookup.
 * @param page - The page.
 * @param o - The country (`null`: lookup fails), the stored choice, the ad script (`null`: blocked) and its delay.
 * @returns The requests that reach the ad network, filled as they happen.
 */
export async function preparar(page: Page, o: Opcoes = {}): Promise<string[]> {
  const pedidos: string[] = [];
  const pais = o.pais === undefined ? 'BR' : o.pais;
  await page.route('**/cdn-cgi/trace', (r) => (pais === null ? r.fulfill({ status: 500, body: '' }) : r.fulfill({ body: `fl=1\nloc=${pais}\n` })));
  await page.route(REDE, async (r) => {
    pedidos.push(`${r.request().url()} ${r.request().postData() ?? ''}`);
    if (o.script === null) { await r.abort('blockedbyclient'); return; }
    if (o.atraso !== undefined) await new Promise((f) => { setTimeout(f, o.atraso); });
    await r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: o.script ?? ADSENSE_FALSO });
  });
  if (o.escolha !== undefined) await page.context().addCookies([{ name: 'calculanf-anuncios', value: o.escolha, url: 'http://127.0.0.1:4331' }]);
  return pedidos;
}
