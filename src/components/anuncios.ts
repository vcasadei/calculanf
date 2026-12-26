/**
 * The browser side of the ads (change add-monetization, design decisions 1 to 3): creates them after
 * the page loads, and makes Continha give way. The page's inline script already decided whether this
 * view may have ads (`data-anuncios`): not when it was opened with answers in the address, which
 * the browser keeps in its history. In Europe, Google's script shows its own consent message first.
 */
import { medidaDoAnuncio, type Posicao } from '../lib/anuncios.ts';
import { ADSENSE } from '../lib/anuncios-estado.ts';

const raiz = document.documentElement;

/** Creates the ads in the reserved spaces and loads Google's script once. */
function carregarAnuncios(): void {
  const espacos = [...document.querySelectorAll<HTMLElement>('[data-anuncio]')].slice(0, 2);
  if (espacos.length === 0 || Object.values(ADSENSE.blocos).includes('')) return;
  const janela = window as unknown as { adsbygoogle?: object[] };
  const fila = (janela.adsbygoogle ??= []);
  for (const espaco of espacos) {
    const posicao = espaco.dataset.anuncio as Posicao;
    const bloco = espaco.querySelector<HTMLElement>('.anuncio__bloco');
    if (bloco === null) continue;
    const { largura, altura } = medidaDoAnuncio(posicao, bloco.clientWidth);
    const ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.style.cssText = `display:inline-block;width:${String(largura)}px;height:${String(altura)}px`;
    ins.dataset.adClient = ADSENSE.editor;
    ins.dataset.adSlot = ADSENSE.blocos[posicao];
    bloco.append(ins);
    fila.push({});
  }
  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE.editor}`;
  document.head.append(script);
}

/** Hides Continha's button while it would be over an ad. */
function cederLugar(): void {
  const continha = document.querySelector('.continha__botao')?.getBoundingClientRect();
  const sobre = continha !== undefined && [...document.querySelectorAll('[data-anuncio]')].some((a) => {
    const r = a.getBoundingClientRect();
    return r.top < continha.bottom && r.bottom > continha.top && r.left < continha.right && r.right > continha.left;
  });
  raiz.toggleAttribute('data-continha-sobre-anuncio', sobre);
}

if (raiz.dataset.anuncios === 'sim') {
  const comecar = (): void => { setTimeout(carregarAnuncios, 0); };
  if (document.readyState === 'complete') comecar();
  else window.addEventListener('load', comecar, { once: true });
  let marcado = false;
  const agendar = (): void => {
    if (marcado) return;
    marcado = true;
    requestAnimationFrame(() => { marcado = false; cederLugar(); });
  };
  window.addEventListener('scroll', agendar, { passive: true });
  window.addEventListener('resize', agendar);
  window.addEventListener('load', agendar);
  // Fonts and results change the layout without a scroll.
  new ResizeObserver(agendar).observe(document.body);
}
