/**
 * Renders the PNG icons (browser tab, Android, iPhone, manifest) and the link preview image
 * (`og-image.png`, 1200 × 630) from the brand symbol in
 * `public/favicon.svg`, using Playwright's Chromium. The symbol sits on the paper colour, inside
 * the safe zone of a maskable icon, so Android can crop it into a circle.
 *
 * Usage: node scripts/generate-icons.ts
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

/** Paper background of the light theme (`docs/brand/`). */
export const FUNDO = '#FFFDF8';

/** Each icon: file name, size in pixels and the share of the side the symbol fills. */
export const ICONES = [
  { arquivo: 'favicon-16x16.png', lado: 16, escala: 1 },
  { arquivo: 'favicon-32x32.png', lado: 32, escala: 1 },
  { arquivo: 'apple-touch-icon.png', lado: 180, escala: 0.8 },
  { arquivo: 'icon-192.png', lado: 192, escala: 0.62 },
  { arquivo: 'icon-512.png', lado: 512, escala: 0.62 },
] as const;

// From the <svg> tag on (drops the comment before it). The page renders in the light scheme, so
// the dark-mode rule inside the symbol does not apply.
const arquivoSimbolo = readFileSync(join('public', 'favicon.svg'), 'utf8');
const simbolo = arquivoSimbolo.slice(arquivoSimbolo.indexOf('<svg '));

const navegador = await chromium.launch();
const pagina = await navegador.newPage();
for (const { arquivo, lado, escala } of ICONES) {
  await pagina.setViewportSize({ width: lado, height: lado });
  const svg = simbolo.replace('<svg ', `<svg width="${String(lado * escala)}" height="${String(lado * escala)}" `);
  await pagina.setContent(`<body style="margin:0;width:${String(lado)}px;height:${String(lado)}px;display:grid;place-items:center;background:${FUNDO}">${svg}</body>`);
  await pagina.screenshot({ path: join('public', arquivo), omitBackground: false });
  console.log(arquivo);
}
// Link preview: symbol, the name in Newsreader (self-hosted) and the promise of the site.
const fonte = (arquivo: string): string => `data:font/woff2;base64,${readFileSync(join('public', 'fonts', arquivo)).toString('base64')}`;
await pagina.setViewportSize({ width: 1200, height: 630 });
await pagina.setContent(`<style>
  @font-face { font-family: N; font-weight: 500; src: url(${fonte('newsreader/Newsreader-Medium.woff2')}); }
  @font-face { font-family: P; font-weight: 400; src: url(${fonte('public-sans/PublicSans-Regular.woff2')}); }
  @font-face { font-family: P; font-weight: 700; src: url(${fonte('public-sans/PublicSans-Bold.woff2')}); }
  body { margin: 0; width: 1200px; height: 630px; background: ${FUNDO}; color: #2A1E3B; font-family: P; display: flex; align-items: center; gap: 56px; padding: 0 96px; box-sizing: border-box; }
  svg { flex: none; }
  h1 { font-family: N; font-weight: 500; font-size: 112px; margin: 0; line-height: 1; }
  h1 span { color: #B8432A; }
  p { font-size: 40px; margin: 24px 0 0; line-height: 1.25; }
  .faixa { display: inline-block; background: #D4FF3A; font-weight: 700; font-size: 30px; padding: 6px 16px; margin-top: 32px; }
</style><body>${simbolo.replace('<svg ', '<svg width="280" height="280" ')}<div>
  <h1>Calcula<span>NF</span></h1>
  <p>Calculadora da reforma tributária para quem não é especialista.</p>
  <div class="faixa">Sem cadastro · nenhum dado sai do navegador</div>
</div></body>`);
await pagina.evaluate(() => document.fonts.ready);
await pagina.screenshot({ path: join('public', 'og-image.png') });
console.log('og-image.png');
await navegador.close();
