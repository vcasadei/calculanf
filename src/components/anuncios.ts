/**
 * The browser side of the ads (change add-monetization, design decisions 1 to 3): the notice's
 * buttons, the ads of visitors who accepted, and Continha giving way. The page's inline script
 * already decided, before the first paint, whether this view may have ads (`data-anuncios`): never
 * when it was opened with answers in the address, which the browser keeps in its history.
 */
import {
  apagarCookiesDeAnuncio, cookieDaEscolha, lerEscolha, medidaDoAnuncio, paisDoTrace, paisPermitido, type Escolha, type Posicao,
} from '../lib/anuncios.ts';
import { ADSENSE } from '../lib/anuncios-estado.ts';

type FilaAdsense = object[] & { requestNonPersonalizedAds?: 0 | 1 };

const raiz = document.documentElement;
const estado = document.getElementById('aviso-anuncios-estado');
let digitou = false;
let permitido: Promise<boolean> | null = null;

/** Asks Cloudflare, on our own domain, for the visitor's country; a failure means no ads. */
function conferirPais(): Promise<boolean> {
  permitido ??= fetch('/cdn-cgi/trace')
    .then(async (r) => r.ok && paisPermitido(paisDoTrace(await r.text())))
    .catch(() => false);
  return permitido;
}

function avisar(texto: string): void {
  if (estado !== null) estado.textContent = texto;
}

/** Stores the choice. It takes effect with a reload, or on the next page when something was typed here. */
async function escolher(escolha: Escolha): Promise<void> {
  if (escolha !== 'recusado' && !(await conferirPais())) {
    raiz.removeAttribute('data-aviso-anuncios');
    avisar('Não mostramos anúncios na sua região.');
    return;
  }
  const anterior = lerEscolha(document.cookie);
  document.cookie = cookieDaEscolha(escolha, location.protocol === 'https:');
  if (escolha === 'recusado') for (const c of apagarCookiesDeAnuncio(location.hostname)) document.cookie = c;
  raiz.removeAttribute('data-aviso-anuncios');
  const mudaAPagina = escolha !== 'recusado' || (anterior !== null && anterior !== 'recusado');
  if (mudaAPagina && !digitou) location.reload();
  else avisar(mudaAPagina ? 'Escolha salva. Ela vale a partir da próxima página.' : 'Escolha salva: sem anúncios.');
}

/** Creates the ads in the reserved spaces and loads Google's script once. */
function carregarAnuncios(): void {
  const espacos = [...document.querySelectorAll<HTMLElement>('[data-anuncio]')].slice(0, 2);
  if (espacos.length === 0 || Object.values(ADSENSE.blocos).includes('')) return;
  const janela = window as unknown as { adsbygoogle?: FilaAdsense };
  const fila: FilaAdsense = (janela.adsbygoogle ??= []);
  fila.requestNonPersonalizedAds = lerEscolha(document.cookie) === 'personalizados' ? 0 : 1;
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

document.addEventListener('input', (e) => {
  if (e.target instanceof Element && e.target.closest('.aviso-anuncios') === null) digitou = true;
});

for (const b of document.querySelectorAll<HTMLElement>('.aviso-anuncios [data-escolha]')) {
  b.addEventListener('click', () => { void escolher(b.dataset.escolha as Escolha); });
}
const personalizar = document.getElementById('aviso-personalizar');
const opcoes = document.getElementById('aviso-opcoes');
personalizar?.addEventListener('click', () => {
  if (opcoes === null) return;
  opcoes.hidden = !opcoes.hidden;
  personalizar.setAttribute('aria-expanded', String(!opcoes.hidden));
});
document.getElementById('aviso-salvar')?.addEventListener('click', () => {
  const tipo = document.querySelector<HTMLInputElement>('input[name="tipo-anuncio"]:checked')?.value;
  void escolher(tipo === 'personalizados' ? 'personalizados' : 'nao-personalizados');
});
for (const b of document.querySelectorAll('[data-preferencias-anuncios]')) {
  b.addEventListener('click', () => {
    void conferirPais().then((sim) => {
      if (sim) {
        avisar('');
        raiz.setAttribute('data-aviso-anuncios', '');
        document.getElementById('aviso-anuncios-titulo')?.focus();
      } else {
        avisar('Não mostramos anúncios na sua região.');
        estado?.scrollIntoView({ block: 'center' });
      }
    });
  });
}

if (raiz.hasAttribute('data-aviso-anuncios')) {
  void conferirPais().then((sim) => { if (!sim) raiz.removeAttribute('data-aviso-anuncios'); });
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
}
