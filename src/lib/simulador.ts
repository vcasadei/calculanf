/**
 * Questions of a simulator, shared by the form and the guided assistant (spec `guided-input`):
 * one answer store, the "Não sei" path and the share-link encoding. Pure TypeScript, so the
 * rules are tested without a browser.
 */

/** Answers by question id. "Não sei" is stored as {@link NAO_SEI}. */
export type Respostas = Record<string, string>;

/** The value stored when the visitor answers "Não sei". */
export const NAO_SEI = '?';

/** One option of a choice question. */
export interface Opcao {
  valor: string;
  rotulo: string;
}

/** What "Não sei" offers before a default (roadmap: easier questions or where to find the answer). */
export interface CaminhoNaoSei {
  /** An easier question whose options lead to the answer (option value = the answer's value). */
  perguntaFacil?: { pergunta: string; opcoes: Opcao[] };
  /** Where to find the answer. */
  ondeEncontrar: string;
  /** What is assumed when the visitor still does not know, shown in the result. */
  suposicao: string;
}

/** One question. */
export interface Pergunta {
  id: string;
  rotulo: string;
  /** Plain-language help (the post-it). */
  ajuda: string;
  tipo: 'escolha' | 'dinheiro' | 'percentual';
  /** Options of a choice; may depend on other answers. */
  opcoes?: Opcao[] | ((r: Respostas) => Opcao[]);
  naoSei?: CaminhoNaoSei;
  /** Asked only when this returns true. */
  visivel?: (r: Respostas) => boolean;
  /** Not required to calculate (may depend on other answers). */
  opcional?: boolean | ((r: Respostas) => boolean);
  /**
   * The value used when the visitor leaves the field empty, in Brazilian format, shown in the field
   * so it can be edited (owner decision of 22/12/2026); null when there is none for these answers.
   */
  padrao?: (r: Respostas) => { valor: string; origem: string } | null;
}

/**
 * The questions to show for the current answers.
 * @param perguntas - All questions, in order.
 * @param r - The answers.
 * @returns The visible questions.
 */
export function perguntasVisiveis(perguntas: readonly Pergunta[], r: Respostas): Pergunta[] {
  return perguntas.filter((p) => p.visivel === undefined || p.visivel(r));
}

/**
 * Whether the simulator needs this question answered to calculate ("Não sei" counts as an answer).
 * @param p - The question.
 * @param r - The answers.
 * @returns True when the question is required.
 */
export function obrigatoria(p: Pergunta, r: Respostas): boolean {
  return !(typeof p.opcional === 'function' ? p.opcional(r) : p.opcional === true);
}

/**
 * The visible, required questions not answered yet (the assistant asks the first one).
 * @param perguntas - All questions.
 * @param r - The answers.
 * @returns The ids still missing.
 */
export function faltando(perguntas: readonly Pergunta[], r: Respostas): string[] {
  return perguntasVisiveis(perguntas, r)
    .filter((p) => obrigatoria(p, r) && (r[p.id] ?? '') === '')
    .map((p) => p.id);
}

/**
 * The options of a choice question for the current answers.
 * @param p - The question.
 * @param r - The answers.
 * @returns The options, empty for other types.
 */
export function opcoesDe(p: Pergunta, r: Respostas): Opcao[] {
  if (p.opcoes === undefined) return [];
  return typeof p.opcoes === 'function' ? p.opcoes(r) : p.opcoes;
}

const DINHEIRO = /^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/;
const PERCENTUAL = /^\d{1,3}(,\d{1,4})?$/;

/**
 * Reads an amount typed in Brazilian format ("10.000,50" or "10000,5").
 * @param texto - What the visitor typed.
 * @returns The amount as a plain decimal string ("10000.50"), or null when it is not an amount.
 */
export function lerDinheiro(texto: string): string | null {
  const t = texto.trim().replace(/^R\$\s*/, '');
  if (!DINHEIRO.test(t)) return null;
  return t.replace(/\./g, '').replace(',', '.');
}

/**
 * Reads a percentage typed in Brazilian format ("5" or "2,5").
 * @param texto - What the visitor typed, without the % sign.
 * @returns The percentage points as a plain decimal string ("2.5"), or null.
 */
export function lerPercentual(texto: string): string | null {
  const t = texto.trim().replace(/\s*%$/, '');
  if (!PERCENTUAL.test(t)) return null;
  return t.replace(',', '.');
}

/**
 * Checks an answer against its question.
 * @param p - The question.
 * @param valor - The answer.
 * @param r - All answers (for options that depend on them).
 * @returns An error message in Portuguese, or null when valid.
 */
export function validar(p: Pergunta, valor: string, r: Respostas): string | null {
  if (valor === '' || valor === NAO_SEI) return null;
  if (p.tipo === 'dinheiro') return lerDinheiro(valor) === null ? 'Digite um valor em reais, por exemplo 10.000,00' : null;
  if (p.tipo === 'percentual') return lerPercentual(valor) === null ? 'Digite um percentual, por exemplo 2,5' : null;
  return opcoesDe(p, r).some((o) => o.valor === valor) ? null : 'Escolha uma das opções';
}

/**
 * Encodes the answers for the share link (URL fragment, never sent to a server).
 * @param r - The answers.
 * @returns The fragment without `#`.
 */
export function codificarRespostas(r: Respostas): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(r)) if (v !== '') p.set(k, v);
  return p.toString();
}

/**
 * Reads answers from a share-link fragment, keeping only known question ids.
 * @param fragmento - `location.hash`, with or without `#`.
 * @param perguntas - The questions.
 * @returns The answers found.
 */
export function decodificarRespostas(fragmento: string, perguntas: readonly Pergunta[]): Respostas {
  const p = new URLSearchParams(fragmento.replace(/^#/, ''));
  const ids = new Set(perguntas.map((q) => q.id));
  const r: Respostas = {};
  for (const [k, v] of p) if (ids.has(k)) r[k] = v;
  return r;
}
