/**
 * What Continha offers on each page (assistant-mascot spec, "Uses what the visitor filled in"):
 * questions of the reviewed base about the page's subject, and, on a calculator with values
 * filled in, the summary of those values.
 */
import type { ContextoPagina } from '../lib/contexto-pagina.ts';
import type { Entrada } from './busca.ts';

/** Ids of reviewed entries offered on each page, by path prefix; the first match wins. */
export const SUGESTOES_POR_PAGINA: readonly (readonly [string, readonly string[]])[] = [
  ['/simulador-pme', ['fator-r', 'pro-labore', 'rbt12', 'mei', 'nao-sei']],
  ['/simulador-empresa', ['credito', 'por-fora', 'valores-futuros', 'nao-sei']],
  ['/comparativo', ['anexo', 'por-fora', 'credito', 'valores-futuros']],
  ['/calculadora-itens', ['cbs', 'ibs', 'is']],
  ['/', ['reforma', 'quando', 'cbs', 'ibs', 'motor']],
];

/** The question that asks for the summary of what was filled in. */
export const PERGUNTA_RESUMO = 'O que eu preenchi nesta página?';

/**
 * The questions to offer on a page.
 * @param caminho - The page's path.
 * @param base - The reviewed base.
 * @param contexto - What the visitor filled in, if anything.
 * @returns Up to five questions, the summary first when there are values.
 */
export function sugestoesDaPagina(caminho: string, base: readonly Entrada[], contexto: ContextoPagina | null): string[] {
  const ids = SUGESTOES_POR_PAGINA.find(([prefixo]) => caminho.startsWith(prefixo))?.[1] ?? [];
  const perguntas = ids.flatMap((id) => base.find((e) => e.id === id)?.perguntas.slice(0, 1) ?? []);
  const temValores = contexto !== null && Object.keys(contexto.respostas).length > 0;
  return [...(temValores ? [PERGUNTA_RESUMO] : []), ...perguntas].slice(0, 5);
}

/**
 * The values of the page an answer quotes: those of the entry's `usa` the visitor filled in.
 * @param entrada - The answer's entry.
 * @param contexto - What the visitor filled in, if anything.
 * @returns Label and text of each value, in the entry's order.
 */
export function valoresCitados(entrada: Entrada, contexto: ContextoPagina | null): { rotulo: string; texto: string }[] {
  if (contexto === null) return [];
  return (entrada.usa ?? []).flatMap((id) => {
    const v = contexto.respostas[id];
    return v === undefined ? [] : [v];
  });
}

/** The suggestion that invites a sentence about the visitor's business (assistant-form-filling spec). */
export const SUGESTAO_FRASE = 'Descreva sua empresa em uma frase';

const PAGINAS_DA_FRASE = new Set(['/', '/simulador-pme', '/simulador-empresa', '/comparativo']);

/**
 * Whether a page offers "Descreva sua empresa em uma frase": the home page and every simulator.
 * @param caminho - The page's path.
 * @returns True on those pages.
 */
export function ofereceFrase(caminho: string): boolean {
  const limpo = caminho.length > 1 ? caminho.replace(/\/+$/, '') : caminho;
  return PAGINAS_DA_FRASE.has(limpo);
}
