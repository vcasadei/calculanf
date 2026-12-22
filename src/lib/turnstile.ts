/**
 * Loads Cloudflare Turnstile once per page and renders a widget explicitly, so each form gets
 * its own token. The script only loads on pages that show a form.
 */

/** Public site key of the calculanf.com.br Turnstile widget. */
export const TURNSTILE_SITE_KEY = '0x4AAAAAAG7mrc2b2ug-lvlI';

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

interface Turnstile {
  render(el: HTMLElement, opcoes: Record<string, unknown>): string;
  reset(id: string): void;
}

let carregando: Promise<Turnstile> | null = null;

/**
 * Loads the Turnstile script (once) and resolves with the global API.
 * @returns The `turnstile` object.
 */
export function carregarTurnstile(): Promise<Turnstile> {
  carregando ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => {
      resolve((window as unknown as { turnstile: Turnstile }).turnstile);
    };
    s.onerror = () => {
      carregando = null;
      reject(new Error('Turnstile indisponível'));
    };
    document.head.appendChild(s);
  });
  return carregando;
}
