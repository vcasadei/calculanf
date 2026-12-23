/**
 * The forms of the Contato page (contact, feature request, partnership). Sends to the Worker at
 * `/api/forms`, which checks Turnstile and e-mails the owner. Tasks 10.5–10.7.
 */
import type { JSX } from 'preact';
import { registrar } from '../lib/medicao.ts';
import { useEffect, useRef, useState } from 'preact/hooks';
import { carregarTurnstile, TURNSTILE_SITE_KEY } from '../lib/turnstile.ts';
import './MessageForm.css';

interface Props {
  /** Which form: decides the subject the owner receives. */
  acao: 'contato' | 'sugestao' | 'parceria';
  /** Shows the organization field (partnership form). */
  organizacao?: boolean;
  /** Label of the message field. */
  rotuloMensagem?: string;
  /** Placeholder of the message field. */
  dicaMensagem?: string;
  /** Text of the submit button. */
  botao?: string;
}

type Estado = { tipo: 'parado' } | { tipo: 'enviando' } | { tipo: 'ok' } | { tipo: 'erro'; texto: string };

/**
 * One message form with its own Turnstile widget.
 * @param props - See {@link Props}.
 * @returns The form.
 */
export default function MessageForm({ acao, organizacao = false, rotuloMensagem = 'Mensagem', dicaMensagem = '', botao = 'Enviar' }: Props): JSX.Element {
  const caixa = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [token, setToken] = useState('');
  const [estado, setEstado] = useState<Estado>({ tipo: 'parado' });

  useEffect(() => {
    let vivo = true;
    carregarTurnstile()
      .then((t) => {
        if (!vivo || !caixa.current) return;
        widget.current = t.render(caixa.current, {
          sitekey: TURNSTILE_SITE_KEY,
          action: acao,
          language: 'pt-BR',
          callback: (tk: string) => {
            setToken(tk);
          },
          'expired-callback': () => {
            setToken('');
          },
        });
      })
      .catch(() => {
        setEstado({ tipo: 'erro', texto: 'A verificação anti-robô não carregou. Desative bloqueadores para este site ou escreva para contato@calculanf.com.br.' });
      });
    return () => {
      vivo = false;
    };
  }, [acao]);

  const enviar = async (e: Event): Promise<void> => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const dados = Object.fromEntries(new FormData(form).entries());
    setEstado({ tipo: 'enviando' });
    try {
      const r = await fetch('/api/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...dados, acao, token }),
      });
      const corpo = (await r.json().catch(() => ({}))) as { erro?: string };
      if (!r.ok) throw new Error(corpo.erro ?? 'Não conseguimos enviar agora. Tente de novo mais tarde.');
      form.reset();
      setEstado({ tipo: 'ok' });
      registrar('formulario', { tipo: acao });
    } catch (erro) {
      setEstado({ tipo: 'erro', texto: erro instanceof Error ? erro.message : 'Não conseguimos enviar agora.' });
    } finally {
      setToken('');
      if (widget.current) void carregarTurnstile().then((t) => { t.reset(widget.current ?? ''); });
    }
  };

  const id = (campo: string): string => `${acao}-${campo}`;
  return (
    <form class="mensagem-form" onSubmit={(e) => void enviar(e)}>
      <label for={id('nome')}>Nome</label>
      <input id={id('nome')} name="nome" type="text" required maxLength={120} autoComplete="name" />

      {organizacao && (
        <>
          <label for={id('organizacao')}>Organização</label>
          <input id={id('organizacao')} name="organizacao" type="text" maxLength={160} autoComplete="organization" />
        </>
      )}

      <label for={id('email')}>E-mail para resposta</label>
      <input id={id('email')} name="email" type="email" required maxLength={254} autoComplete="email" />

      <label for={id('mensagem')}>{rotuloMensagem}</label>
      <textarea id={id('mensagem')} name="mensagem" required maxLength={5000} rows={5} placeholder={dicaMensagem} />

      <div class="mensagem-form__robo" ref={caixa} />

      <div role="status" aria-live="polite">
        {estado.tipo === 'ok' && <p class="mensagem-form__aviso mensagem-form__aviso--ok">Mensagem enviada. Respondemos no e-mail informado.</p>}
        {estado.tipo === 'erro' && <p class="mensagem-form__aviso mensagem-form__aviso--erro">{estado.texto}</p>}
      </div>

      <button class="botao" type="submit" disabled={estado.tipo === 'enviando' || !token}>
        {estado.tipo === 'enviando' ? 'Enviando…' : botao}
      </button>
    </form>
  );
}
