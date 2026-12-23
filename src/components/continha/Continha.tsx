/**
 * Continha, the site's mascot (change add-assistant-mascot): a desktop printing calculator that
 * floats in a corner of every page and opens the assistant in a panel, or stands beside the full
 * conversation on /assistente. Her states follow the conversation; each state plays one of its
 * three animations, never the last one again (`proximaAnimacao`).
 */
import type { ComponentType, JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { DESCRICOES, proximaAnimacao, type EstadoContinha } from '../../assistente/continha.ts';
import { registrar } from '../../lib/medicao.ts';
import { DESENHO_CONTINHA } from './desenho.ts';
import './Continha.css';

type PropsAssistente = { compacto?: boolean; aoMudar?: (e: EstadoContinha) => void };

/** Where the hint bubble shows, once per visit (design, open question Q2). */
const PAGINAS_DICA = ['/', '/simulador-pme/', '/simulador-empresa/', '/comparativo/', '/calculadora-itens/'];
/** How long an idle animation plays before Continha rests. */
const DESCANSO_MS = 6000;

/**
 * Continha's animated drawing.
 * @param props - The animation class and the accessible description, or none when decorative.
 * @returns The drawing.
 */
export function DesenhoContinha({ animacao, quieta, descricao }: { animacao: string; quieta: boolean; descricao?: string }): JSX.Element {
  return (
    <div
      class={`continha__desenho continha--${animacao}${quieta ? ' continha--quieta' : ''}`}
      {...(descricao === undefined ? { 'aria-hidden': 'true' } : { role: 'img', 'aria-label': descricao })}
      // Static markup generated from the design canvas; nothing typed by the visitor goes in.
      dangerouslySetInnerHTML={{ __html: DESENHO_CONTINHA }}
    />
  );
}

/** The state and animation, with idle rests. */
function useEstado(): { estado: EstadoContinha; animacao: string; quieta: boolean; mudar: (e: EstadoContinha) => void } {
  const ultima = useRef<string | null>(null);
  const [estado, setEstado] = useState<EstadoContinha>('pronta');
  const [animacao, setAnimacao] = useState('a1');
  const [quieta, setQuieta] = useState(false);
  const mudar = (e: EstadoContinha): void => {
    const a = proximaAnimacao(e, ultima.current);
    ultima.current = a;
    setEstado(e);
    setAnimacao(a);
    setQuieta(false);
  };
  // When ready, she plays for a few seconds and rests; another idle animation every 20 s.
  useEffect(() => {
    if (estado !== 'pronta') return undefined;
    const parar = setTimeout(() => { setQuieta(true); }, DESCANSO_MS);
    const deNovo = setInterval(() => { mudar('pronta'); }, 20_000);
    return () => { clearTimeout(parar); clearInterval(deNovo); };
  }, [estado, animacao]);
  return { estado, animacao, quieta, mudar };
}

/**
 * Continha, floating or on her page.
 * @param props - `pagina` on /assistente (drawing beside the full conversation), else floating.
 * @returns The mascot and her panel.
 */
export default function Continha({ modo = 'flutuante' }: { modo?: 'flutuante' | 'pagina' }): JSX.Element {
  const { estado, animacao, quieta, mudar } = useEstado();
  const [aberto, setAberto] = useState(false);
  const [dica, setDica] = useState(false);
  const [Assistente, setAssistente] = useState<ComponentType<PropsAssistente> | null>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const devolverFoco = useRef(false);

  // The conversation (and the base) loads only when needed: at once on her page, on first open elsewhere.
  useEffect(() => {
    if (modo !== 'pagina' && !aberto) return;
    if (Assistente !== null) return;
    void import('../assistente/Assistente.tsx').then((m) => { setAssistente(() => m.default); });
  }, [aberto]);

  useEffect(() => {
    if (modo !== 'flutuante' || !PAGINAS_DICA.includes(location.pathname)) return undefined;
    try {
      if (sessionStorage.getItem('continha-dica') !== null) return undefined;
      sessionStorage.setItem('continha-dica', '1');
    } catch {
      return undefined;
    }
    const mostrar = setTimeout(() => { setDica(true); }, 3000);
    const esconder = setTimeout(() => { setDica(false); }, 9000);
    return () => { clearTimeout(mostrar); clearTimeout(esconder); };
  }, []);

  useEffect(() => {
    // After closing, the focus goes back to her button once it is shown again (phones hide it while open).
    if (!aberto && devolverFoco.current) {
      devolverFoco.current = false;
      botao.current?.focus();
    }
    if (!aberto) return undefined;
    titulo.current?.focus();
    const tecla = (e: KeyboardEvent): void => { if (e.key === 'Escape') fechar(); };
    document.addEventListener('keydown', tecla);
    return () => { document.removeEventListener('keydown', tecla); };
  }, [aberto]);

  const abrir = (): void => {
    setAberto(true);
    setDica(false);
    mudar('pronta');
    registrar('continha', { acao: 'abrir' });
  };
  const fechar = (): void => {
    devolverFoco.current = true;
    setAberto(false);
  };

  if (modo === 'pagina') {
    return (
      <div class="continha-pagina">
        <div class="continha-pagina__mascote"><DesenhoContinha animacao={animacao} quieta={quieta} descricao={DESCRICOES[estado]} /></div>
        {Assistente === null ? <p class="continha__carregando">Carregando a conversa…</p> : <Assistente aoMudar={mudar} />}
      </div>
    );
  }

  return (
    <div class={`continha${aberto ? ' continha--aberta' : ''}`}>
      {dica && !aberto ? <p class="continha__dica" role="status">Dúvidas? Pergunte à Continha.</p> : null}
      <button ref={botao} type="button" class="continha__botao" aria-expanded={aberto} aria-controls="continha-painel" onClick={aberto ? fechar : abrir}>
        <DesenhoContinha animacao={animacao} quieta={quieta} />
        <span class="sr-only">{aberto ? 'Fechar a Continha' : 'Abrir a Continha, a assistente do site'}</span>
      </button>
      <section id="continha-painel" class="continha__painel" aria-labelledby="continha-titulo" hidden={!aberto}>
        <header class="continha__topo">
          {/* On phones her corner button hides while the sheet is open, so she shows here. */}
          <div class="continha__topo-mascote"><DesenhoContinha animacao={animacao} quieta={quieta} /></div>
          <h2 id="continha-titulo" ref={titulo} tabIndex={-1}>Continha</h2>
          <span class="sr-only" aria-live="polite">{aberto ? DESCRICOES[estado] : ''}</span>
          <button type="button" class="continha__fechar" aria-label="Fechar a Continha" onClick={fechar}>×</button>
        </header>
        {aberto && Assistente === null ? <p class="continha__carregando">Carregando…</p> : null}
        {Assistente !== null ? <Assistente compacto aoMudar={mudar} /> : null}
      </section>
    </div>
  );
}
