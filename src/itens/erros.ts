/**
 * Places the official error of a calculation next to the item or field it is about. The
 * messages are shown exactly as the engine (and the API) wrote them; this module only decides
 * where.
 */
import { lerCampo, itensDe, type ObjetoJson } from './estado.ts';

/** One `[campo: mensagem]` of a validation error. */
export interface Violacao {
  campo: string;
  mensagem: string;
}

/** Where each part of an error goes on the screen. */
export interface ErrosPosicionados {
  /** Title of the official problem, such as "Grupo de tributação regular não informado". */
  titulo: string;
  /** By item position: field (relative to the item; empty for the whole item) and message. */
  porItem: Map<number, Violacao[]>;
  /** Fields of the operation (date, place, document, government purchase). */
  operacao: Violacao[];
  /** What could not be placed, shown above the items. */
  geral: string[];
}

const PREFIXO_VIOLACOES = 'Um ou mais campos são inválidos - ';

/**
 * Reads the field list of a validation error (`Um ou mais campos são inválidos - [a: m] [b: n]`).
 * @param detalhe - The `detail` of the problem.
 * @returns The violations in order; empty when the detail is not a field list.
 */
export function lerViolacoes(detalhe: string): Violacao[] {
  if (!detalhe.startsWith(PREFIXO_VIOLACOES)) return [];
  return [...detalhe.slice(PREFIXO_VIOLACOES.length).matchAll(/\[((?:[^:[\]]|\[\d+\])+): ([^\]]*)\]/g)].map((m) => ({ campo: m[1] ?? '', mensagem: m[2] ?? '' }));
}

const CAMPOS_DO_ITEM = ['cClassTrib', 'ncm', 'nbs', 'cst'] as const;

/**
 * Finds the one item a business error is about, by the codes the message quotes (cClassTrib,
 * NCM, NBS or CST of exactly one item).
 */
function itemCitado(detalhe: string, op: ObjetoJson): number | null {
  const codigos = new Set(detalhe.match(/\b\d{3,9}\b/g) ?? []);
  const achados = itensDe(op)
    .map((item, i) => (CAMPOS_DO_ITEM.some((c) => codigos.has(lerCampo(item, [c]))) ? i : -1))
    .filter((i) => i >= 0);
  return achados.length === 1 ? (achados[0] ?? null) : null;
}

/**
 * Decides where each part of an error answer goes.
 * @param corpo - The problem body the engine returned (status 4xx or 5xx).
 * @param op - The request that was calculated.
 * @returns The title and the messages by item, by operation field and general.
 */
export function posicionarErros(corpo: Record<string, unknown>, op: ObjetoJson): ErrosPosicionados {
  const titulo = typeof corpo['title'] === 'string' ? corpo['title'] : 'Erro no cálculo';
  const detalhe = typeof corpo['detail'] === 'string' ? corpo['detail'] : '';
  const resultado: ErrosPosicionados = { titulo, porItem: new Map(), operacao: [], geral: [] };
  const noItem = (i: number, v: Violacao): void => {
    resultado.porItem.set(i, [...(resultado.porItem.get(i) ?? []), v]);
  };
  const violacoes = lerViolacoes(detalhe);
  if (violacoes.length === 0) {
    const i = itemCitado(detalhe, op);
    if (i === null) resultado.geral.push(detalhe);
    else noItem(i, { campo: '', mensagem: detalhe });
    return resultado;
  }
  for (const v of violacoes) {
    const m = /^itens\[(\d+)\](?:\.(.*))?$/.exec(v.campo);
    if (m === null) resultado.operacao.push(v);
    else noItem(Number.parseInt(m[1] ?? '0', 10), { campo: m[2] ?? '', mensagem: v.mensagem });
  }
  return resultado;
}
