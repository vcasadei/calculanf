/**
 * Opens and closes the "Sumário" panel: the burger opens it, the ×, the dimmed desk, Escape or
 * a link close it. Focus moves into the panel and back to the burger.
 */
const abrir = document.getElementById('abrir-menu');
const fechar = document.getElementById('fechar-menu');
const painel = document.getElementById('sumario');
const fundo = document.getElementById('sumario-fundo');

function definir(aberto: boolean): void {
  if (!abrir || !painel || !fundo) return;
  painel.hidden = !aberto;
  fundo.hidden = !aberto;
  abrir.setAttribute('aria-expanded', String(aberto));
  document.documentElement.classList.toggle('menu-aberto', aberto);
  if (aberto) fechar?.focus();
  else abrir.focus();
}

abrir?.addEventListener('click', () => {
  definir(true);
});
fechar?.addEventListener('click', () => {
  definir(false);
});
fundo?.addEventListener('click', () => {
  definir(false);
});
painel?.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('a')) definir(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && painel && !painel.hidden) definir(false);
});
// Keep Tab inside the open panel.
painel?.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab') return;
  const focaveis = [...painel.querySelectorAll<HTMLElement>('a, button')];
  const primeiro = focaveis[0];
  const ultimo = focaveis[focaveis.length - 1];
  if (e.shiftKey && document.activeElement === primeiro) {
    e.preventDefault();
    ultimo?.focus();
  } else if (!e.shiftKey && document.activeElement === ultimo) {
    e.preventDefault();
    primeiro?.focus();
  }
});
