/**
 * The simulator's questions in two modes sharing one answer store (spec `guided-input`):
 * form (all questions) and guided assistant (one at a time). Each question has the post-it help
 * and the "Não sei" index card of the brand guide.
 */
import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { assinarPreenchimento, contextoDoSimulador, publicarContexto } from '../../lib/contexto-pagina.ts';
import { calculadoraDaPagina, definirModo, registrar } from '../../lib/medicao.ts';
import { faltando, NAO_SEI, obrigatoria, opcoesDe, perguntasVisiveis, validar, type Pergunta, type Respostas } from '../../lib/simulador.ts';
import './Simulador.css';

interface PropsPergunta {
  p: Pergunta;
  respostas: Respostas;
  responder: (id: string, valor: string) => void;
}

/** One question with its help and "Não sei" path. */
export function CampoPergunta({ p, respostas, responder }: PropsPergunta): JSX.Element {
  const [ajuda, setAjuda] = useState(false);
  const [ficha, setFicha] = useState(false);
  const valor = respostas[p.id] ?? '';
  const naoSei = valor === NAO_SEI;
  const erro = validar(p, valor, respostas);
  const id = `campo-${p.id}`;
  const opcoes = opcoesDe(p, respostas);
  const padrao = p.padrao?.(respostas) ?? null;
  const exigida = obrigatoria(p, respostas);

  return (
    <div class="campo">
      <div class="campo__topo">
        <label for={id}>{p.rotulo}</label>
        <span class={exigida ? 'campo__exigida' : 'campo__opcional'} aria-hidden="true">{exigida ? 'obrigatória' : 'opcional'}</span>
        <button type="button" class="campo__ajuda-botao" aria-expanded={ajuda} aria-controls={`${id}-ajuda`} onClick={() => { setAjuda(!ajuda); }}>
          <span aria-hidden="true">?</span>
          <span class="sr-only">Ajuda sobre: {p.rotulo}</span>
        </button>
      </div>
      {ajuda && <p id={`${id}-ajuda`} class="postit">{p.ajuda}</p>}
      {naoSei ? (
        <p class="campo__naosei">
          Você respondeu "Não sei". <button type="button" class="link-botao" onClick={() => { responder(p.id, ''); }}>Responder agora</button>
        </p>
      ) : p.tipo === 'escolha' ? (
        <select id={id} value={valor} aria-required={exigida} onChange={(e) => { responder(p.id, e.currentTarget.value); }}>
          <option value="">Escolha…</option>
          {opcoes.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
        </select>
      ) : (
        <div class="campo__entrada">
          {p.tipo === 'dinheiro' && <span aria-hidden="true">R$</span>}
          <input
            id={id} inputMode="decimal" autoComplete="off" value={valor} aria-invalid={erro !== null} aria-required={exigida}
            aria-describedby={erro === null ? undefined : `${id}-erro`}
            onInput={(e) => { responder(p.id, e.currentTarget.value); }}
            placeholder={padrao?.valor ?? (p.tipo === 'dinheiro' ? '10.000,00' : '5')}
          />
          {p.tipo === 'percentual' && <span aria-hidden="true">%</span>}
        </div>
      )}
      {erro !== null && <p id={`${id}-erro`} class="campo__erro">{erro}</p>}
      {padrao !== null && valor === '' && <p class="campo__padrao">Usando {padrao.valor}% ({padrao.origem}). Digite outro valor para alterar.</p>}
      {p.naoSei !== undefined && !naoSei && (
        <button type="button" class="link-botao campo__naosei-botao" aria-expanded={ficha} onClick={() => { setFicha(!ficha); }}>Não sei</button>
      )}
      {ficha && p.naoSei !== undefined && !naoSei && (
        <div class="ficha" role="group" aria-label={`Ajuda para responder: ${p.rotulo}`}>
          {p.naoSei.perguntaFacil !== undefined && (
            <fieldset>
              <legend>{p.naoSei.perguntaFacil.pergunta}</legend>
              {p.naoSei.perguntaFacil.opcoes.map((o) => (
                <button type="button" class="botao-sec" key={o.valor} onClick={() => { responder(p.id, o.valor); setFicha(false); }}>{o.rotulo}</button>
              ))}
            </fieldset>
          )}
          <p><strong>Onde encontrar:</strong> {p.naoSei.ondeEncontrar}</p>
          {p.naoSei.suposicao !== '' && (
            <button type="button" class="link-botao" onClick={() => { responder(p.id, NAO_SEI); setFicha(false); }}>
              Continuar sem saber ({p.naoSei.suposicao})
            </button>
          )}
        </div>
      )}
    </div>
  );
}

interface Props {
  perguntas: readonly Pergunta[];
  respostas: Respostas;
  responder: (id: string, valor: string) => void;
}

/** Form and guided-assistant modes over the same answers. */
export default function Simulador({ perguntas, respostas, responder: responderFora }: Props): JSX.Element {
  const responder = (id: string, valor: string): void => {
    if (valor === NAO_SEI) registrar('nao-sei', { calculadora: calculadoraDaPagina(location.pathname), pergunta: id });
    responderFora(id, valor);
  };
  const [modo, setModo] = useState<'formulario' | 'assistente'>('formulario');
  const [passo, setPasso] = useState(0);
  const visiveis = perguntasVisiveis(perguntas, respostas);
  const atual = visiveis[Math.min(passo, visiveis.length - 1)];
  const restantes = faltando(perguntas, respostas);
  // One question at a time moves on only when the question on screen has a valid answer, or is
  // optional and left empty: skipping required ones left the visitor not knowing what was missing.
  const valorAtual = atual === undefined ? '' : respostas[atual.id] ?? '';
  const bloqueada = atual !== undefined && (validar(atual, valorAtual, respostas) !== null || (valorAtual === '' && obrigatoria(atual, respostas)));
  const irPara = (id: string): void => {
    const i = visiveis.findIndex((p) => p.id === id);
    if (modo === 'assistente') { setPasso(i); return; }
    document.getElementById(`campo-${id}`)?.focus();
  };

  const trocar = (m: 'formulario' | 'assistente'): void => {
    setModo(m);
    definirModo(m);
    if (m === 'assistente') {
      const primeira = visiveis.findIndex((p) => restantes.includes(p.id));
      setPasso(primeira < 0 ? 0 : primeira);
    }
  };

  // Continha reads what was filled in from memory (assistant-mascot design, decision 4).
  useEffect(() => {
    publicarContexto(contextoDoSimulador(calculadoraDaPagina(location.pathname) ?? 'outra', perguntas, respostas));
  }, [perguntas, respostas]);

  // Continha fills this form after the visitor confirms her receipt (assistant-form-filling
  // design, decision 8): in question order, so conditional questions appear before their answers,
  // then one question at a time from the first one still missing.
  const preenchido = useRef(false);
  useEffect(() => assinarPreenchimento((pedido) => {
    for (const p of perguntas) {
      const valor = pedido[p.id];
      if (valor !== undefined) responderFora(p.id, valor);
    }
    preenchido.current = true;
  }), [perguntas, responderFora]);
  useEffect(() => {
    if (!preenchido.current) return;
    preenchido.current = false;
    if (restantes.length > 0) trocar('assistente');
  }, [respostas]);

  // `?modo=assistente` (from the assistant page) starts one question at a time, at the first
  // unanswered one; the answers of the fragment may arrive a render later.
  const pedidoAssistente = useRef<boolean | null>(null);
  useEffect(() => {
    pedidoAssistente.current ??= new URLSearchParams(location.search).get('modo') === 'assistente';
    if (!pedidoAssistente.current) return;
    trocar('assistente');
    if (Object.keys(respostas).length > 0) pedidoAssistente.current = false;
  }, [respostas]);

  return (
    <div class="simulador">
      <div class="simulador__modos" role="group" aria-label="Como responder">
        <button type="button" class={modo === 'formulario' ? 'botao' : 'botao-sec'} aria-pressed={modo === 'formulario'} onClick={() => { trocar('formulario'); }}>Formulário</button>
        <button type="button" class={modo === 'assistente' ? 'botao' : 'botao-sec'} aria-pressed={modo === 'assistente'} onClick={() => { trocar('assistente'); }}>Uma pergunta por vez</button>
      </div>
      {modo === 'formulario' || atual === undefined ? (
        visiveis.map((p) => <CampoPergunta key={p.id} p={p} respostas={respostas} responder={responder} />)
      ) : (
        <div class="simulador__assistente" aria-live="polite">
          <p class="rotulo">Pergunta {passo + 1} de {visiveis.length}</p>
          <CampoPergunta key={atual.id} p={atual} respostas={respostas} responder={responder} />
          <div class="simulador__nav">
            <button type="button" class="botao-sec" disabled={passo === 0} onClick={() => { setPasso(passo - 1); }}>Anterior</button>
            {passo < visiveis.length - 1 && <button type="button" class="botao" disabled={bloqueada} aria-describedby={bloqueada ? 'simulador-bloqueio' : undefined} onClick={() => { setPasso(passo + 1); }}>Próxima</button>}
          </div>
          {bloqueada && <p id="simulador-bloqueio" class="simulador__bloqueio">Responda esta pergunta para seguir.{atual.naoSei !== undefined && ' Se não souber, use "Não sei".'}</p>}
        </div>
      )}
      {restantes.length > 0 && (
        <div class="simulador__falta">
          <p>Faltam {restantes.length} resposta(s) obrigatória(s) para calcular:</p>
          <ul>
            {restantes.map((id) => (
              <li key={id}><button type="button" class="link-botao" onClick={() => { irPara(id); }}>{visiveis.find((p) => p.id === id)?.rotulo ?? id}</button></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
