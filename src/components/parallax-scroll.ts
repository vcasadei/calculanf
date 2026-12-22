/**
 * Moves each background layer at its own speed while the page scrolls. Each layer is two
 * viewports tall with its symbols repeated, so the offset wraps around without a seam.
 * Nothing moves when the system asks for reduced motion.
 */
const camadas = [...document.querySelectorAll<HTMLElement>('.parallax-layer')];
const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');
let pedido = 0;

function mover(): void {
  pedido = 0;
  const altura = window.innerHeight;
  for (const camada of camadas) {
    const v = menosMovimento.matches ? 0 : Number.parseFloat(camada.dataset.velocidade ?? '0');
    camada.style.transform = `translate3d(0, ${String(-((window.scrollY * v) % altura))}px, 0)`;
  }
}

function agendar(): void {
  pedido ||= requestAnimationFrame(mover);
}

addEventListener('scroll', agendar, { passive: true });
addEventListener('resize', agendar);
menosMovimento.addEventListener('change', agendar);
mover();
