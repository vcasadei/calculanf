/**
 * Gives every `.botao` and `.botao-sec` on the page its irregular cut (`src/lib/formas.ts`),
 * including the buttons the Preact islands render later. A button keeps a shape it already has.
 */
import { formaDoBotao } from '../lib/formas.ts';

const SELETOR = '.botao, .botao-sec';

function anteriorDoGrupo(b: HTMLElement): number | undefined {
  const irmao = b.previousElementSibling;
  if (!(irmao instanceof HTMLElement) || !irmao.matches(SELETOR)) return undefined;
  const n = Number.parseInt(irmao.dataset.forma ?? '', 10);
  return Number.isNaN(n) ? undefined : n;
}

function aplicar(raiz: ParentNode): void {
  for (const b of raiz.querySelectorAll<HTMLElement>(SELETOR)) {
    if (b.dataset.forma !== undefined) continue;
    const n = formaDoBotao(b.textContent, anteriorDoGrupo(b));
    b.dataset.forma = String(n);
    b.style.setProperty('--forma', `var(--forma-${String(n)})`);
  }
}

aplicar(document);
new MutationObserver(() => { aplicar(document); }).observe(document.body, { childList: true, subtree: true });
