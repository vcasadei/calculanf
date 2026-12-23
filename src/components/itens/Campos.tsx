/**
 * Fields of the item calculator: a plain field bound to a path of the request, and a JSON field
 * for the advanced groups (design decision 2), which keeps every field an imported file carries.
 */
import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { JsonInvalidoError, lerJson, type ValorJson } from '../../engine/json.ts';
import { lerCampo, paraTexto, valorDigitado, type Caminho, type ObjetoJson, type TipoCampo } from '../../itens/estado.ts';

/** Changes a field of the request. */
export type Mudar = (caminho: Caminho, valor: ValorJson) => void;

/**
 * The value at a path of the request, of any kind.
 * @param op - The request.
 * @param caminho - Where.
 * @returns The value, or undefined when absent.
 */
export function valorNoCaminho(op: ObjetoJson, caminho: Caminho): ValorJson | undefined {
  let atual: ValorJson | undefined = op;
  for (const chave of caminho) {
    if (atual === null || atual === undefined || typeof atual !== 'object') return undefined;
    atual = (atual as Record<string | number, ValorJson | undefined>)[chave];
  }
  return atual;
}

interface PropsCampo {
  id: string;
  rotulo: string;
  ajuda?: string;
  op: ObjetoJson;
  caminho: Caminho;
  tipo: TipoCampo;
  erro: string | null;
  mudar: Mudar;
}

/** A text or number field of the request; numbers accept "1.234,56" and "1234.56". */
export function Campo({ id, rotulo, ajuda, op, caminho, tipo, erro, mudar }: PropsCampo): JSX.Element {
  const descricao = [ajuda !== undefined ? `${id}-ajuda` : '', erro !== null ? `${id}-erro` : ''].filter((x) => x !== '').join(' ');
  return (
    <div class="campo">
      <div class="campo__topo"><label for={id}>{rotulo}</label></div>
      <input id={id} inputMode={tipo === 'numero' ? 'decimal' : 'text'} autoComplete="off" value={lerCampo(op, caminho)}
        aria-invalid={erro !== null} aria-describedby={descricao === '' ? undefined : descricao}
        onInput={(e) => { mudar(caminho, valorDigitado(e.currentTarget.value, tipo)); }} />
      {ajuda !== undefined && <p id={`${id}-ajuda`} class="campo__padrao">{ajuda}</p>}
      {erro !== null && <p id={`${id}-erro`} class="campo__erro">{erro}</p>}
    </div>
  );
}

interface PropsJson {
  id: string;
  rotulo: string;
  op: ObjetoJson;
  caminho: Caminho;
  erro: string | null;
  mudar: Mudar;
}

/** An advanced group of the request written as JSON, with the API's own field names. */
export function CampoJson({ id, rotulo, op, caminho, erro, mudar }: PropsJson): JSX.Element {
  const atual = valorNoCaminho(op, caminho);
  const textoAtual = atual === undefined || atual === null ? '' : paraTexto(atual, '  ');
  const [texto, setTexto] = useState(textoAtual);
  const [invalido, setInvalido] = useState<string | null>(null);
  // An import or a link replaces the request: the text follows it.
  useEffect(() => { setTexto(textoAtual); setInvalido(null); }, [textoAtual]);

  const aplicar = (): void => {
    if (texto.trim() === '') { setInvalido(null); mudar(caminho, null); return; }
    try {
      mudar(caminho, lerJson(texto));
      setInvalido(null);
    } catch (e) {
      setInvalido(e instanceof JsonInvalidoError ? `JSON inválido: ${e.message}` : 'JSON inválido.');
    }
  };
  const mensagem = invalido ?? erro;
  return (
    <div class="campo">
      <div class="campo__topo"><label for={id}>{rotulo}</label></div>
      <textarea id={id} class="itens__json" rows={4} spellcheck={false} value={texto} aria-invalid={mensagem !== null} aria-describedby={mensagem !== null ? `${id}-erro` : undefined}
        onInput={(e) => { setTexto(e.currentTarget.value); }} onBlur={aplicar} />
      {mensagem !== null && <p id={`${id}-erro`} class="campo__erro">{mensagem}</p>}
    </div>
  );
}
