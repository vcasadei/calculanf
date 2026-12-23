/**
 * "Relatar um erro" on every page (change add-error-report, spec `error-report`): a crumpled
 * paper ball in the bottom-right corner that uncrumples into a sheet with the report form. The
 * report becomes a public GitHub issue through the forms Worker. No name or e-mail is asked, the
 * page goes without its fragment unless the visitor ticks the box, and personal data is removed.
 */
import type { JSX } from 'preact';
import { registrar } from '../lib/medicao.ts';
import { useEffect, useRef, useState } from 'preact/hooks';
import { carregarTurnstile, TURNSTILE_SITE_KEY } from '../lib/turnstile.ts';
import { LIMITES_RELATO, removerDadosPessoais } from '../lib/relato.ts';
import './RelatarErro.css';

type Estado = { tipo: 'parado' } | { tipo: 'enviando' } | { tipo: 'ok'; numero: number; url: string } | { tipo: 'erro'; texto: string };

const VERSAO: string = import.meta.env.PUBLIC_VERSAO ?? 'dev';

/** The paper ball: an irregular outline with fold lines. */
function Bola(): JSX.Element {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path class="relato__papel" d="M31 3 L44 7 L55 15 L61 28 L58 42 L50 54 L37 61 L22 59 L10 51 L4 38 L6 23 L14 11 Z" />
      <path class="relato__dobra" d="M14 11 L27 24 L44 7 M27 24 L22 40 L4 38 M27 24 L46 31 L61 28 M46 31 L50 54 M22 40 L37 61 M46 31 L36 44 L22 40 M36 44 L37 61" />
    </svg>
  );
}

/**
 * The report button and its sheet.
 * @returns The fixed ball and the dialog.
 */
export default function RelatarErro(): JSX.Element {
  const dialogo = useRef<HTMLDialogElement>(null);
  const bola = useRef<HTMLButtonElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [aberto, setAberto] = useState(false);
  const [problema, setProblema] = useState('');
  const [esperado, setEsperado] = useState('');
  const [incluir, setIncluir] = useState(false);
  const [temRespostas, setTemRespostas] = useState(false);
  const [token, setToken] = useState('');
  const [estado, setEstado] = useState<Estado>({ tipo: 'parado' });

  const abrir = (): void => {
    setTemRespostas(location.hash.length > 1);
    setAberto(true);
    dialogo.current?.showModal();
    document.documentElement.classList.add('relato-aberto');
  };
  const fechar = (): void => { dialogo.current?.close(); };

  useEffect(() => {
    const d = dialogo.current;
    if (d === null) return;
    const aoFechar = (): void => {
      document.documentElement.classList.remove('relato-aberto');
      setAberto(false);
      bola.current?.focus();
    };
    d.addEventListener('close', aoFechar);
    return () => { d.removeEventListener('close', aoFechar); };
  }, []);

  // Any element with `data-relatar` (such as the button of "Como calculamos") opens the sheet too.
  useEffect(() => {
    const aoClicar = (e: MouseEvent): void => {
      if (e.target instanceof Element && e.target.closest('[data-relatar]') !== null) abrir();
    };
    document.addEventListener('click', aoClicar);
    return () => { document.removeEventListener('click', aoClicar); };
  }, []);

  // Turnstile loads only once the sheet is first opened, so pages without a report stay light.
  useEffect(() => {
    if (!aberto || widget.current !== null) return;
    let vivo = true;
    carregarTurnstile()
      .then((t) => {
        if (!vivo || caixa.current === null) return;
        widget.current = t.render(caixa.current, {
          sitekey: TURNSTILE_SITE_KEY, action: 'erro', language: 'pt-BR',
          callback: (tk: string) => { setToken(tk); },
          'expired-callback': () => { setToken(''); },
        });
      })
      .catch(() => { setEstado({ tipo: 'erro', texto: 'A verificação anti-robô não carregou. Desative bloqueadores para este site e tente de novo.' }); });
    return () => { vivo = false; };
  }, [aberto]);

  const limpeza = removerDadosPessoais(`${problema}\n${esperado}`);

  const enviar = async (e: Event): Promise<void> => {
    e.preventDefault();
    if (problema.trim() === '') { setEstado({ tipo: 'erro', texto: 'Conte o que deu errado.' }); return; }
    setEstado({ tipo: 'enviando' });
    try {
      const r = await fetch('/api/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          acao: 'erro', token,
          problema: removerDadosPessoais(problema).texto, esperado: removerDadosPessoais(esperado).texto,
          caminho: location.pathname, respostas: incluir ? location.hash.slice(1) : '',
          tema: document.documentElement.getAttribute('data-theme') === 'dark' ? 'escuro' : 'claro',
          largura: window.innerWidth, versao: VERSAO,
        }),
      });
      const corpo = (await r.json().catch(() => ({}))) as { erro?: string; numero?: number; url?: string };
      if (!r.ok || typeof corpo.numero !== 'number' || typeof corpo.url !== 'string') throw new Error(corpo.erro ?? 'Não conseguimos registrar agora. Tente de novo mais tarde.');
      setProblema('');
      setEsperado('');
      setIncluir(false);
      setEstado({ tipo: 'ok', numero: corpo.numero, url: corpo.url });
      registrar('formulario', { tipo: 'erro' });
    } catch (erro) {
      setEstado({ tipo: 'erro', texto: erro instanceof Error ? erro.message : 'Não conseguimos registrar agora. Tente de novo mais tarde.' });
    } finally {
      setToken('');
      if (widget.current !== null) void carregarTurnstile().then((t) => { t.reset(widget.current ?? ''); });
    }
  };

  return (
    <>
      <button ref={bola} type="button" class="relato__bola" aria-haspopup="dialog" onClick={abrir}>
        <span class="relato__rotulo">Encontrou um erro?</span>
        <span class="relato__papel-bola"><Bola /></span>
      </button>
      <dialog ref={dialogo} class="relato" aria-labelledby="relato-titulo" onClick={(e) => { if (e.target === dialogo.current) fechar(); }}>
        <div class="relato__folha">
          <div class="relato__topo">
            <h2 id="relato-titulo">Relatar um erro</h2>
            <button type="button" class="relato__fechar" onClick={fechar}>Fechar</button>
          </div>
          {estado.tipo === 'ok' ? (
            <div role="status">
              <p>Obrigado! Seu relato virou a <a href={estado.url} target="_blank" rel="noopener">issue #{estado.numero}</a>. Você pode acompanhar a correção por lá.</p>
              <button type="button" class="botao-sec" onClick={() => { setEstado({ tipo: 'parado' }); }}>Relatar outro</button>
            </div>
          ) : (
            <form onSubmit={(e) => void enviar(e)} noValidate>
              <label for="relato-problema">O que deu errado?</label>
              <textarea id="relato-problema" rows={4} maxLength={LIMITES_RELATO.problema} value={problema} onInput={(e) => { setProblema(e.currentTarget.value); }} autoFocus />
              <label for="relato-esperado">O que você esperava? <span class="relato__opcional">(opcional)</span></label>
              <textarea id="relato-esperado" rows={2} maxLength={LIMITES_RELATO.esperado} value={esperado} onInput={(e) => { setEsperado(e.currentTarget.value); }} />
              {temRespostas && (
                <label class="relato__caixa">
                  <input type="checkbox" checked={incluir} onChange={(e) => { setIncluir(e.currentTarget.checked); }} />
                  Incluir minhas respostas para reproduzir o erro
                </label>
              )}
              <p class="relato__aviso">O relato vira uma <strong>issue pública</strong> no GitHub. Não digite dados pessoais (nome, CPF, CNPJ, e-mail, telefone). Enviamos a página em que você está, o tema e a largura da tela; {temRespostas ? 'as respostas da simulação só vão se você marcar a caixa acima.' : 'nada mais.'}</p>
              {limpeza.removeu && <p class="relato__aviso relato__aviso--removido" role="status">Vamos trocar por [removido] o que parece CPF, CNPJ, e-mail ou telefone no seu texto.</p>}
              <div class="relato__robo" ref={caixa} />
              {estado.tipo === 'erro' && <p class="relato__erro" role="alert">{estado.texto}</p>}
              <button type="submit" class="botao" disabled={estado.tipo === 'enviando' || token === ''}>{estado.tipo === 'enviando' ? 'Enviando…' : 'Enviar'}</button>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
