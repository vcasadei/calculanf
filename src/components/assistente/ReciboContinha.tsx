/**
 * Continha's "Entendi" receipt (assistant-form-filling spec, "The 'Entendi' receipt"; design
 * decision 9): one line per field the sentence fills, with the simulator's own label, an editable
 * value, the words it came from and any conversion. Nothing is filled until "Preencher".
 */
import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { NOMES } from '../../assistente/entendimento/entender.ts';
import type { Simulador } from '../../assistente/entendimento/escolha.ts';
import type { LinhaRecibo } from '../../assistente/entendimento/recibo.ts';
import { opcoesDe, validar, type Pergunta, type Respostas } from '../../lib/simulador.ts';

/** Props of the receipt. */
export interface PropsRecibo {
  simulador: Exclude<Simulador, 'itens'>;
  motivo: string | null;
  linhas: readonly LinhaRecibo[];
  naoUsados: readonly string[];
  perguntas: readonly Pergunta[];
  /** Receives the confirmed answers, by question id. */
  aoPreencher: (respostas: Respostas) => void;
  aoCancelar: () => void;
}

/**
 * The receipt.
 * @param props - The lines, the simulator's questions and what to do on each button.
 * @returns The receipt element.
 */
export default function ReciboContinha({ simulador, motivo, linhas, naoUsados, perguntas, aoPreencher, aoCancelar }: PropsRecibo): JSX.Element {
  const [valores, setValores] = useState<Respostas>(() => Object.fromEntries(linhas.map((l) => [l.id, l.valor])));
  const [tirados, setTirados] = useState<ReadonlySet<string>>(new Set());
  const [erros, setErros] = useState<Readonly<Record<string, string>>>({});
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => { titulo.current?.focus(); }, []);

  const ficam = linhas.filter((l) => !tirados.has(l.id));
  const respostas: Respostas = Object.fromEntries(ficam.map((l) => [l.id, valores[l.id] ?? '']));

  const preencher = (): void => {
    const novos: Record<string, string> = {};
    for (const l of ficam) {
      const q = perguntas.find((p) => p.id === l.id);
      const erro = q === undefined ? null : validar(q, respostas[l.id] ?? '', respostas);
      if (erro !== null) novos[l.id] = erro;
    }
    setErros(novos);
    if (Object.keys(novos).length === 0) aoPreencher(respostas);
  };

  return (
    <section class="recibo-continha" aria-labelledby="recibo-continha-titulo">
      <h3 id="recibo-continha-titulo" ref={titulo} tabIndex={-1}>Entendi: {NOMES[simulador]}</h3>
      {motivo !== null ? <p class="recibo-continha__motivo">{motivo}</p> : null}
      {ficam.length === 0 ? <p>Você tirou todas as linhas. Nada será preenchido.</p> : null}
      <ol class="recibo-continha__linhas">
        {ficam.map((l) => {
          const q = perguntas.find((p) => p.id === l.id);
          const campo = `recibo-${l.id}`;
          const valor = valores[l.id] ?? '';
          const erro = erros[l.id];
          const mudar = (v: string): void => { setValores({ ...valores, [l.id]: v }); };
          return (
            <li key={l.id} class="recibo-continha__linha">
              <label for={campo}>{l.rotulo}</label>
              <div class="recibo-continha__valor">
                {l.antes !== null ? <span class="recibo-continha__antes"><s>{l.antes}</s> <span aria-hidden="true">→</span><span class="sr-only">passa a ser</span> </span> : null}
                {q?.tipo === 'escolha' ? (
                  <select id={campo} value={valor} onChange={(e) => { mudar(e.currentTarget.value); }}>
                    {opcoesDe(q, respostas).map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
                  </select>
                ) : (
                  <span class="recibo-continha__entrada">
                    {q?.tipo === 'dinheiro' ? <span aria-hidden="true">R$</span> : null}
                    <input id={campo} inputMode="decimal" autocomplete="off" value={valor} aria-invalid={erro !== undefined}
                      {...(erro === undefined ? {} : { 'aria-describedby': `${campo}-erro` })} onInput={(e) => { mudar(e.currentTarget.value); }} />
                    {q?.tipo === 'percentual' ? <span aria-hidden="true">%</span> : null}
                  </span>
                )}
                <button type="button" class="link" onClick={() => { setTirados(new Set([...tirados, l.id])); }} aria-label={`Tirar ${l.rotulo}`}>Tirar</button>
              </div>
              <small class="recibo-continha__origem">de: “{l.origem}”{l.conta !== null ? ` (${l.conta})` : ''}</small>
              {erro !== undefined ? <p class="assistente__erro" id={`${campo}-erro`} role="alert">{erro}</p> : null}
            </li>
          );
        })}
      </ol>
      {naoUsados.length > 0 ? (
        <div class="recibo-continha__nao-usados">
          <p>Entendi, mas não usei:</p>
          <ul>{naoUsados.map((n) => <li key={n}>{n}</li>)}</ul>
        </div>
      ) : null}
      <div class="recibo-continha__botoes">
        <button type="button" class="botao" onClick={preencher} disabled={ficam.length === 0}>Preencher</button>
        <button type="button" class="botao-sec" onClick={aoCancelar}>Cancelar</button>
      </div>
    </section>
  );
}
