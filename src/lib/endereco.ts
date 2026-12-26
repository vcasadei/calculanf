/**
 * The answers of a calculator, kept out of the page address (change add-monetization, design
 * decision 3). A share link still carries them after the `#`; when a page opens with them, they
 * move to `history.state` and the address is cleaned, so no third-party script receives them in
 * the URL. `history.state` survives reload and back, and disappears with the tab.
 */

/** The parts of `window` this module uses (tests pass a fake). */
export interface Janela {
  location: Pick<Location, 'hash' | 'pathname' | 'search' | 'origin'>;
  history: Pick<History, 'state' | 'replaceState'>;
}

/** Whether a fragment carries answers (`perfil=tech&…`, `op=…`, `busca=…`), not an in-page anchor. */
function temRespostas(fragmento: string): boolean {
  return fragmento.includes('=');
}

/**
 * Keeps the answers in the current history entry and leaves the address without them.
 * @param respostas - The encoded answers, without `#`; empty when there are none.
 * @param j - The window.
 */
export function guardarRespostas(respostas: string, j: Janela = window): void {
  const ancora = temRespostas(j.location.hash) ? '' : j.location.hash;
  const estado = typeof j.history.state === 'object' ? (j.history.state as Record<string, unknown> | null) : null;
  j.history.replaceState({ ...estado, respostas }, '', `${j.location.pathname}${j.location.search}${ancora}`);
}

/**
 * The answers of the page. Those that came in the address are moved out of it first.
 * @param j - The window.
 * @returns The encoded answers, without `#`; empty when there are none.
 */
export function lerRespostas(j: Janela = window): string {
  if (temRespostas(j.location.hash)) guardarRespostas(j.location.hash.slice(1), j);
  const guardadas = (j.history.state as { respostas?: unknown } | null)?.respostas;
  return typeof guardadas === 'string' ? guardadas : '';
}

/**
 * The link that opens this page with the same answers.
 * @param j - The window.
 * @returns The full address, with the answers after the `#` when there are any.
 */
export function linkDaSimulacao(j: Janela = window): string {
  const respostas = lerRespostas(j);
  return `${j.location.origin}${j.location.pathname}${j.location.search}${respostas === '' ? '' : `#${respostas}`}`;
}

/**
 * Watches for a share link pasted over the open page: the browser changes only the fragment and
 * does not reload, so the answers would stay in the address.
 * @param aoReceber - Called with the encoded answers, already out of the address.
 * @returns A function that stops watching.
 */
export function vigiarLinkColado(aoReceber: (respostas: string) => void): () => void {
  const aoMudar = (): void => { if (temRespostas(location.hash)) aoReceber(lerRespostas()); };
  window.addEventListener('hashchange', aoMudar);
  return () => { window.removeEventListener('hashchange', aoMudar); };
}
