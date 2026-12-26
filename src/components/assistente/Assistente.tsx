/**
 * The tax assistant (change add-tax-assistant, phase 1; Continha in add-assistant-mascot): a
 * conversation that picks the right tool and answers questions only from the reviewed base, always
 * with its source and, for outside sources, the exact excerpt. On a calculator page it quotes the
 * values filled in there. Everything stays in component state: nothing is sent or stored (spec
 * "Nothing leaves the browser").
 */
import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { BASE, buscar, VERSAO_BASE, type Fonte } from '../../assistente/busca.ts';
import type { EstadoContinha } from '../../assistente/continha.ts';
import { ofereceFrase, PERGUNTA_RESUMO, SUGESTAO_FRASE, sugestoesDaPagina, valoresCitados } from '../../assistente/sugestoes.ts';
import type { Escolhas } from '../../assistente/entendimento/recibo.ts';
import type { Resposta } from '../../assistente/entendimento/navegador.ts';
import { assinarContexto, pedirPreenchimento, type ContextoPagina, type ValorDaPagina } from '../../lib/contexto-pagina.ts';
import { registrar } from '../../lib/medicao.ts';
import { PROMESSAS } from '../../lib/anuncios-estado.ts';
import { pedirRelato, textoRelatoContinha, type FalaContinha } from '../../lib/pedir-relato.ts';
import { proximoPasso, validarReceita, type RespostasTriagem } from '../../assistente/triagem.ts';
import { NAO_SEI, type Pergunta, type Respostas } from '../../lib/simulador.ts';
import ReciboContinha from './ReciboContinha.tsx';
import './Assistente.css';

/** One line of the conversation. */
type Fala =
  | { de: 'visitante'; texto: string }
  | {
    de: 'assistente'; texto: string; fonte?: Fonte; link?: { url: string; botao: string }; naoSei?: boolean;
    /** The source's own words, shown in quotes when the answer summarizes them. */
    trecho?: string;
    /** Values of the page the answer quotes. */
    valores?: ValorDaPagina[];
    /** What to put in a report about this answer, when it came from the base or she did not know. */
    relato?: FalaContinha;
    /** A question about the sentence: each option reads it again with the visitor's answer. */
    opcoes?: { rotulo: string; frase: string; escolha: Escolhas }[];
    /** "Não entendi": offer the triage's first question. */
    triagem?: boolean;
  };

/** The receipt on screen, with the simulator's questions for its selects. */
type ReciboAberto = Extract<Resposta, { tipo: 'recibo' }> & { perguntas: readonly Pergunta[] };

/** The module that understands sentences, loaded only when the visitor sends one. */
const carregarEntendimento = () => import('../../assistente/entendimento/navegador.ts');
const hoje = (): string => new Date().toISOString().slice(0, 10);

/** Props: Continha's panel is compact and follows the conversation with its states. */
interface Props {
  compacto?: boolean;
  aoMudar?: (estado: EstadoContinha) => void;
}

const DATA = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * The source line: title with link, publication date and the date it was read, when known.
 * @param f - The source.
 * @returns The line's parts.
 */
function LinhaFonte({ f }: { f: Fonte }): JSX.Element {
  const lida = f.consultado === undefined ? null : f.consultado.replace(DATA, '$3/$2/$1');
  const publicada = f.data === undefined ? null : f.data.replace(/^(\d{4})-(\d{2})$/, '$2/$1');
  return (
    <p class="assistente__fonte">
      Fonte: <a href={f.url} {...(f.url.startsWith('http') ? { rel: 'noopener', target: '_blank' } : {})}>{f.titulo}</a>
      {publicada !== null ? `, publicada em ${publicada}` : ''}{lida !== null ? `, consultada em ${lida}` : ''}
    </p>
  );
}

const NAO_ENTENDI = 'Não entendi. Posso ajudar a achar o caminho com uma pergunta de cada vez, ou você pode escrever de outro jeito, por exemplo: “sou programador e faturo 15 mil por mês”.';

const NAO_ENCONTREI = 'Não encontrei essa resposta nos textos revisados do site. Prefiro não arriscar: veja o glossário e os guias, ou peça esta resposta no botão abaixo.';

/** The assistant island. */
export default function Assistente({ compacto = false, aoMudar }: Props): JSX.Element {
  const [triagem, setTriagem] = useState<RespostasTriagem>({});
  const [falas, setFalas] = useState<Fala[]>([]);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [recibo, setRecibo] = useState<ReciboAberto | null>(null);
  const fim = useRef<HTMLDivElement>(null);
  const passo = proximoPasso(triagem);
  const passoInicial = proximoPasso({});
  const [contexto, setContexto] = useState<ContextoPagina | null>(null);
  useEffect(() => assinarContexto(setContexto), []);
  const caminho = typeof location === 'undefined' ? '/' : location.pathname;
  // In the compact panel the options and suggestions show until the first message, then the
  // conversation gets the room ("Recomeçar" brings them back).
  const noMeioDaTriagem = passo.tipo === 'dinheiro' || (passo.tipo === 'escolha' && passo.id !== 'caminho');
  const enxuto = compacto && falas.length > 0 && !noMeioDaTriagem;
  const sugestoes = compacto && !enxuto ? sugestoesDaPagina(caminho, BASE, contexto) : [];
  const voltar = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mudar = (e: EstadoContinha): void => {
    if (aoMudar === undefined) return;
    if (voltar.current !== null) clearTimeout(voltar.current);
    aoMudar(e);
    if (e !== 'pronta') voltar.current = setTimeout(() => { aoMudar('pronta'); }, 4000);
  };

  useEffect(() => {
    fim.current?.scrollIntoView?.({ block: compacto ? 'end' : 'nearest' });
  }, [falas.length]);

  const responder = (id: keyof RespostasTriagem, valor: string, rotulo: string): void => {
    const nova = { ...triagem, [id]: valor };
    const seguinte = proximoPasso(nova);
    const resposta: Fala[] = [{ de: 'visitante', texto: rotulo }];
    if (seguinte.tipo === 'destino') {
      resposta.push({ de: 'assistente', texto: seguinte.frase, link: { url: seguinte.url, botao: seguinte.botao } });
      mudar('imprimindo');
    } else {
      mudar('digitando');
    }
    if (seguinte.tipo === 'duvida') resposta.push({ de: 'assistente', texto: 'Pode perguntar. Respondo só com os textos revisados do site, sempre com o link de onde veio.' });
    setFalas([...falas, ...resposta]);
    setTriagem(nova);
    setErro(null);
    setTexto('');
  };

  const perguntar = (pergunta: string): void => {
    const p = pergunta.trim();
    if (p === '') return;
    let resposta: Fala;
    if (p === PERGUNTA_RESUMO) {
      // Only quotes: the values as the page shows them and the result's own heading.
      const titulo = document.getElementById('resultado-titulo')?.textContent?.trim() ?? '';
      const valores = Object.values(contexto?.respostas ?? {});
      resposta = valores.length === 0
        ? { de: 'assistente', texto: 'Você ainda não preencheu nada nesta página.' }
        : { de: 'assistente', texto: titulo === '' ? 'Você preencheu nesta página:' : `Você preencheu nesta página, e o resultado diz: "${titulo}"`, valores,
          fonte: { titulo: 'Esta página', url: `${caminho}#resultado-titulo` } };
    } else {
      setTexto('');
      setRecibo(null);
      mudar('pensando');
      void entenderFrase(p, {}, [...falas, { de: 'visitante', texto: p }]);
      return;
    }
    setFalas([...falas, { de: 'visitante', texto: p }, resposta]);
    setTexto('');
    mudar('pensando');
    setTimeout(() => { mudar('achei'); }, 700);
  };

  // A question for the reviewed base, as before Continha could fill forms.
  const responderDaBase = (p: string, antes: Fala[]): void => {
    const achado = buscar(p);
    const resposta: Fala = achado.tipo === 'resposta'
      ? { de: 'assistente', texto: achado.entrada.resposta, fonte: achado.entrada.fonte, valores: valoresCitados(achado.entrada, contexto),
        relato: { tipo: 'resposta', pergunta: p, id: achado.entrada.id, versao: VERSAO_BASE },
        ...(achado.entrada.trecho === achado.entrada.resposta ? {} : { trecho: achado.entrada.trecho }) }
      : { de: 'assistente', texto: NAO_ENCONTREI, naoSei: true, relato: { tipo: 'nao-sei', pergunta: p, versao: VERSAO_BASE } };
    registrar('continha', { acao: 'pergunta', achou: achado.tipo === 'resposta' ? 'sim' : 'nao' });
    setFalas([...antes, resposta]);
    const final: EstadoContinha = resposta.naoSei === true ? 'naosei' : 'achei';
    setTimeout(() => { mudar(final); }, 700);
  };

  // A sentence about the visitor's business: a receipt, a question about it, or "não entendi".
  // The sentence stays in this component's state only (spec "The sentence stays in the browser").
  const entenderFrase = async (frase: string, escolhas: Escolhas, antes: Fala[]): Promise<void> => {
    let nav: Awaited<ReturnType<typeof carregarEntendimento>>;
    let r: Resposta;
    try {
      nav = await carregarEntendimento();
      r = await nav.entenderFrase(frase, escolhas, contexto, hoje());
    } catch {
      responderDaBase(frase, antes);
      return;
    }
    if (r.tipo === 'pergunta-base') { responderDaBase(frase, antes); return; }
    if (r.tipo === 'nao-entendi') {
      setFalas([...antes, { de: 'assistente', texto: NAO_ENTENDI, naoSei: true, triagem: true, relato: { tipo: 'nao-entendi', pergunta: frase, versao: VERSAO_BASE } }]);
      registrar('continha', { acao: 'nao-entendi' });
      mudar('naosei');
      return;
    }
    if (r.tipo === 'perguntar') {
      setFalas([...antes, { de: 'assistente', texto: r.pergunta.texto, opcoes: r.pergunta.opcoes.map((o) => ({ ...o, frase })) }]);
      mudar('achei');
      return;
    }
    if (r.tipo === 'itens') {
      setFalas([...antes, { de: 'assistente', texto: 'Isso é com a calculadora de itens da nota: ela mostra os impostos de um produto pelo código oficial.', link: { url: nav.urlItens(r.busca), botao: 'Abrir a calculadora de itens' } }]);
      mudar('achei');
      return;
    }
    setFalas(antes);
    setRecibo({ ...r, perguntas: nav.perguntasDe(r.simulador) });
    registrar('continha', { acao: 'recibo' });
    mudar('imprimindo');
  };

  const escolher = (o: { rotulo: string; frase: string; escolha: Escolhas }): void => {
    mudar('pensando');
    void entenderFrase(o.frase, o.escolha, [...falas, { de: 'visitante', texto: o.rotulo }]);
  };

  const preencher = async (respostas: Respostas): Promise<void> => {
    if (recibo === null) return;
    const nav = await carregarEntendimento();
    const s = recibo.simulador;
    setRecibo(null);
    registrar('continha', { acao: 'preencher' });
    if (nav.simuladorDaPagina(caminho) === s && pedirPreenchimento(respostas)) {
      setFalas([...falas, { de: 'assistente', texto: 'Pronto, preenchi o formulário. O resultado é sempre do simulador, com a fonte de cada conta.' }]);
      mudar('achei');
      return;
    }
    location.assign(nav.urlPreenchida(s, respostas, nav.perguntasDe(s)));
  };

  const cancelarRecibo = (): void => {
    setRecibo(null);
    setFalas([...falas, { de: 'assistente', texto: 'Tudo bem, não mudei nada.' }]);
  };

  const enviarReceita = (): void => {
    const e = validarReceita(texto);
    if (e !== null) {
      setErro(e);
      return;
    }
    responder('receita', texto.trim(), texto.trim());
  };

  // Opens the report form filled in; nothing leaves the browser unless the visitor sends it.
  const relatar = (f: FalaContinha): void => {
    pedirRelato({ problema: textoRelatoContinha(f) });
    registrar('continha', { acao: 'relatar' });
  };

  const recomecar = (): void => {
    setRecibo(null);
    setTriagem({});
    setFalas([]);
    setTexto('');
    setErro(null);
  };

  // The free input takes questions and sentences about the business everywhere but the revenue step.
  const livre = passo.tipo !== 'dinheiro';

  return (
    <section class={compacto ? 'assistente assistente--compacto' : 'assistente'} aria-label="Assistente">
      <ol class="assistente__conversa" aria-live="polite">
        {passo.tipo === 'escolha' && passo.id === 'caminho' && falas.length === 0 ? null : (
          <li class="assistente__fala assistente__fala--assistente"><span class="assistente__quem">Assistente</span><p>Olá! O que você quer fazer?</p></li>
        )}
        {falas.map((f, i) => (
          <li key={i} class={`assistente__fala assistente__fala--${f.de}`}>
            <span class="assistente__quem">{f.de === 'visitante' ? 'Você' : 'Assistente'}</span>
            <p>{f.texto}</p>
            {f.de === 'assistente' && f.valores !== undefined && f.valores.length > 0 ? (
              <dl class="assistente__valores" aria-label="Com o que você preencheu nesta página">
                {f.valores.map((v) => <div key={v.rotulo}><dt>{v.rotulo}</dt><dd>{v.texto}</dd></div>)}
              </dl>
            ) : null}
            {f.de === 'assistente' && f.trecho !== undefined ? <blockquote class="assistente__trecho">“{f.trecho}”</blockquote> : null}
            {f.de === 'assistente' && f.fonte !== undefined ? <LinhaFonte f={f.fonte} /> : null}
            {f.de === 'assistente' && f.naoSei === true ? (
              <p class="assistente__fonte">
                <a href="/glossario">Glossário</a> · <a href="/guias">Guias</a>
              </p>
            ) : null}
            {f.de === 'assistente' && f.relato !== undefined ? (
              <button type="button" class="link assistente__relatar" onClick={() => { relatar(f.relato as FalaContinha); }}>
                {f.relato.tipo === 'resposta' ? 'Resposta errada? Avise a gente' : f.relato.tipo === 'nao-entendi' ? 'Avise a gente' : 'Pedir esta resposta'}
              </button>
            ) : null}
            {f.de === 'assistente' && f.opcoes !== undefined && i === falas.length - 1 ? (
              <div class="assistente__escolhas" role="group" aria-label={f.texto}>
                {f.opcoes.map((o) => <button key={o.rotulo} type="button" class="botao-sec" onClick={() => { escolher(o); }}>{o.rotulo}</button>)}
              </div>
            ) : null}
            {f.de === 'assistente' && f.triagem === true && i === falas.length - 1 && passoInicial.tipo === 'escolha' ? (
              <div class="assistente__escolhas" role="group" aria-label={passoInicial.rotulo}>
                {passoInicial.opcoes.map((o) => <button key={o.valor} type="button" class="botao-sec" onClick={() => { setTriagem({}); responder('caminho', o.valor, o.rotulo); }}>{o.rotulo}</button>)}
              </div>
            ) : null}
            {f.de === 'assistente' && f.link !== undefined ? <a class="botao" href={f.link.url}>{f.link.botao}</a> : null}
          </li>
        ))}
      </ol>
      {recibo !== null ? (
        <ReciboContinha key={recibo.linhas.map((l) => `${l.id}=${l.valor}`).join('|')} simulador={recibo.simulador} motivo={recibo.motivo} linhas={recibo.linhas} naoUsados={recibo.naoUsados}
          perguntas={recibo.perguntas} aoPreencher={(r) => { void preencher(r); }} aoCancelar={cancelarRecibo} />
      ) : null}
      <div ref={fim} />

      <div class="assistente__entrada">
        {passo.tipo === 'escolha' && !enxuto ? (
          <fieldset>
            <legend>{passo.rotulo}</legend>
            <div class="assistente__opcoes">
              {passo.opcoes.map((o) => (
                <button key={o.valor} type="button" class="botao-sec" onClick={() => { responder(passo.id, o.valor, o.rotulo); }}>{o.rotulo}</button>
              ))}
              {passo.naoSei ? <button type="button" class="botao-sec" onClick={() => { responder(passo.id, NAO_SEI, 'Não sei'); }}>Não sei</button> : null}
            </div>
          </fieldset>
        ) : null}

        {passo.tipo === 'dinheiro' ? (
          <form onSubmit={(e) => { e.preventDefault(); enviarReceita(); }}>
            <label for="assistente-receita">{passo.rotulo}</label>
            <p class="assistente__ajuda" id="assistente-receita-ajuda">{passo.ajuda}</p>
            <div class="assistente__linha">
              <span aria-hidden="true">R$</span>
              <input id="assistente-receita" inputMode="decimal" autocomplete="off" value={texto} aria-describedby="assistente-receita-ajuda" aria-invalid={erro !== null}
                onInput={(e) => { setTexto(e.currentTarget.value); }} />
              <button type="submit" class="botao">Continuar</button>
              <button type="button" class="botao-sec" onClick={() => { responder('receita', NAO_SEI, 'Não sei'); }}>Não sei</button>
            </div>
            {erro !== null ? <p class="assistente__erro" role="alert">{erro}</p> : null}
          </form>
        ) : null}

        {sugestoes.length > 0 || (livre && !enxuto && ofereceFrase(caminho)) ? (
          <div class="assistente__sugestoes" role="group" aria-label="Sugestões para esta página">
            {livre && !enxuto && ofereceFrase(caminho) ? (
              <button type="button" class="assistente__sugestao" onClick={() => { registrar('continha', { acao: 'sugestao' }); document.getElementById('assistente-pergunta')?.focus(); }}>{SUGESTAO_FRASE}</button>
            ) : null}
            {sugestoes.map((q) => (
              <button key={q} type="button" class="assistente__sugestao" onClick={() => { registrar('continha', { acao: 'sugestao' }); perguntar(q); }}>{q}</button>
            ))}
          </div>
        ) : null}
        {livre ? (
          <form onSubmit={(e) => { e.preventDefault(); perguntar(texto); }}>
            <label for="assistente-pergunta">Sua pergunta, ou sua empresa em uma frase</label>
            <div class="assistente__linha">
              <input id="assistente-pergunta" autocomplete="off" value={texto} placeholder="Ex.: sou programador e faturo 15 mil por mês" onInput={(e) => { setTexto(e.currentTarget.value); }} />
              <button type="submit" class="botao">Perguntar</button>
            </div>
          </form>
        ) : null}

        {falas.length > 0 ? <button type="button" class="link assistente__recomecar" onClick={recomecar}>Recomeçar</button> : null}
      </div>
      <p class="assistente__nota">Conteúdo educativo. As respostas vêm só de textos revisados (base {VERSAO_BASE}), sempre com a fonte, e {PROMESSAS.conversa}.</p>
    </section>
  );
}
