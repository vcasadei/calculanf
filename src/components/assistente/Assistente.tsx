/**
 * The tax assistant (change add-tax-assistant, phase 1): a conversation that picks the right tool
 * and answers questions only from the reviewed base. Everything stays in component state: nothing
 * is sent or stored (spec "Nothing leaves the browser").
 */
import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { buscar, VERSAO_BASE, type Fonte } from '../../assistente/busca.ts';
import { proximoPasso, validarReceita, type RespostasTriagem } from '../../assistente/triagem.ts';
import { NAO_SEI } from '../../lib/simulador.ts';
import './Assistente.css';

/** One line of the conversation. */
type Fala =
  | { de: 'visitante'; texto: string }
  | { de: 'assistente'; texto: string; fonte?: Fonte; link?: { url: string; botao: string }; naoSei?: boolean };

const NAO_ENCONTREI = 'Não encontrei essa resposta nos textos revisados do site. Prefiro não arriscar: veja o glossário e os guias, ou conte o que faltou pelo "Encontrou um erro?".';

/** The assistant island. */
export default function Assistente(): JSX.Element {
  const [triagem, setTriagem] = useState<RespostasTriagem>({});
  const [falas, setFalas] = useState<Fala[]>([]);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const fim = useRef<HTMLDivElement>(null);
  const passo = proximoPasso(triagem);

  useEffect(() => {
    fim.current?.scrollIntoView?.({ block: 'nearest' });
  }, [falas.length]);

  const responder = (id: keyof RespostasTriagem, valor: string, rotulo: string): void => {
    const nova = { ...triagem, [id]: valor };
    const seguinte = proximoPasso(nova);
    const resposta: Fala[] = [{ de: 'visitante', texto: rotulo }];
    if (seguinte.tipo === 'destino') resposta.push({ de: 'assistente', texto: seguinte.frase, link: { url: seguinte.url, botao: seguinte.botao } });
    if (seguinte.tipo === 'duvida') resposta.push({ de: 'assistente', texto: 'Pode perguntar. Respondo só com os textos revisados do site, sempre com o link de onde veio.' });
    setFalas([...falas, ...resposta]);
    setTriagem(nova);
    setErro(null);
    setTexto('');
  };

  const perguntar = (pergunta: string): void => {
    const p = pergunta.trim();
    if (p === '') return;
    const achado = buscar(p);
    const resposta: Fala = achado.tipo === 'resposta'
      ? { de: 'assistente', texto: achado.entrada.resposta, fonte: achado.entrada.fonte }
      : { de: 'assistente', texto: NAO_ENCONTREI, naoSei: true };
    setFalas([...falas, { de: 'visitante', texto: p }, resposta]);
    setTexto('');
  };

  const enviarReceita = (): void => {
    const e = validarReceita(texto);
    if (e !== null) {
      setErro(e);
      return;
    }
    responder('receita', texto.trim(), texto.trim());
  };

  const recomecar = (): void => {
    setTriagem({});
    setFalas([]);
    setTexto('');
    setErro(null);
  };

  const livre = passo.tipo === 'duvida' || passo.tipo === 'destino';

  return (
    <section class="assistente" aria-label="Assistente">
      <ol class="assistente__conversa" aria-live="polite">
        {passo.tipo === 'escolha' && passo.id === 'caminho' && falas.length === 0 ? null : (
          <li class="assistente__fala assistente__fala--assistente"><span class="assistente__quem">Assistente</span><p>Olá! O que você quer fazer?</p></li>
        )}
        {falas.map((f, i) => (
          <li key={i} class={`assistente__fala assistente__fala--${f.de}`}>
            <span class="assistente__quem">{f.de === 'visitante' ? 'Você' : 'Assistente'}</span>
            <p>{f.texto}</p>
            {f.de === 'assistente' && f.fonte !== undefined ? (
              <p class="assistente__fonte">Fonte: <a href={f.fonte.url}>{f.fonte.titulo}</a></p>
            ) : null}
            {f.de === 'assistente' && f.naoSei === true ? (
              <p class="assistente__fonte">
                <a href="/glossario">Glossário</a> · <a href="/guias">Guias</a> · <button type="button" class="link" data-relatar>Encontrou um erro?</button>
              </p>
            ) : null}
            {f.de === 'assistente' && f.link !== undefined ? <a class="botao" href={f.link.url}>{f.link.botao}</a> : null}
          </li>
        ))}
      </ol>
      <div ref={fim} />

      <div class="assistente__entrada">
        {passo.tipo === 'escolha' ? (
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

        {livre ? (
          <form onSubmit={(e) => { e.preventDefault(); perguntar(texto); }}>
            <label for="assistente-pergunta">Sua pergunta</label>
            <div class="assistente__linha">
              <input id="assistente-pergunta" autocomplete="off" value={texto} placeholder="Ex.: o que é fator R?" onInput={(e) => { setTexto(e.currentTarget.value); }} />
              <button type="submit" class="botao">Perguntar</button>
            </div>
          </form>
        ) : null}

        {falas.length > 0 ? <button type="button" class="link assistente__recomecar" onClick={recomecar}>Recomeçar</button> : null}
      </div>
      <p class="assistente__nota">Conteúdo educativo. As respostas vêm só de textos revisados do site (base {VERSAO_BASE}) e nada do que você digita sai do seu navegador.</p>
    </section>
  );
}
