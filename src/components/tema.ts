/**
 * Light, dark or automatic theme. The choice is kept in localStorage (`calculanf-theme`);
 * "auto" follows the system. The inline script in BaseLayout applies it before first paint.
 */
const CHAVE = 'calculanf-theme';
type Tema = 'light' | 'dark' | 'auto';
const sistemaEscuro = matchMedia('(prefers-color-scheme: dark)');

function escolhido(): Tema {
  const t = localStorage.getItem(CHAVE);
  return t === 'light' || t === 'dark' ? t : 'auto';
}

function aplicar(): void {
  const t = escolhido();
  const escuro = t === 'dark' || (t === 'auto' && sistemaEscuro.matches);
  document.documentElement.toggleAttribute('data-theme', escuro);
  if (escuro) document.documentElement.setAttribute('data-theme', 'dark');
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-tema]')) {
    b.setAttribute('aria-pressed', String(b.dataset.tema === t));
  }
}

for (const b of document.querySelectorAll<HTMLButtonElement>('[data-tema]')) {
  b.addEventListener('click', () => {
    const t = b.dataset.tema as Tema;
    if (t === 'auto') localStorage.removeItem(CHAVE);
    else localStorage.setItem(CHAVE, t);
    aplicar();
  });
}
sistemaEscuro.addEventListener('change', aplicar);
aplicar();
