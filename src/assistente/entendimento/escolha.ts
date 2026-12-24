/**
 * Which simulator a scenario goes to (assistant-form-filling spec, "Choosing the simulator";
 * design decision 6). Works on the normalized words and on what the other stages found.
 */
import type { BigDecimal } from 'bigdecimal.js';
import { moeda } from '../../comparativo/texto.ts';

/** The calculators Continha can fill or open. */
export type Simulador = 'pme' | 'empresa' | 'comparativo' | 'itens';

/** What the other stages found, as far as the choice needs it. */
export interface FatosDaEscolha {
  /** The normalized words of the sentence, in order. */
  palavras: readonly string[];
  /** The sentence compares Presumido and Real. */
  comparaPresumidoReal: boolean;
  /** The revenue per year, after any conversion, or null when not said. */
  receitaAnual: BigDecimal | null;
}

/** The result: one simulator (with the reason when it is not obvious), or two to ask about. */
export type Escolha =
  | { tipo: 'simulador'; simulador: Simulador; motivo: string | null; busca: string | null }
  | { tipo: 'perguntar'; opcoes: readonly [Simulador, Simulador] };

const junto = (p: readonly string[]): string => ` ${p.join(' ')} `;
const tem = (texto: string, padroes: readonly string[]): boolean => padroes.some((x) => texto.includes(` ${x} `));

const REFORMA = ['depois da reforma', 'com a reforma', 'apos a reforma', 'antes e depois', 'hoje e depois', 'como fica hoje', 'pagar a mais', 'vou pagar depois', 'na reforma', 'reforma tributaria'];
const PME = ['pro-labore', 'prolabore', 'pro labore', 'levar para casa', 'levar mais', 'pagar menos', 'menos imposto', 'pago menos'];
const PRODUTO = /^ quanto de imposto (?:tem |vem |paga |incide )?(?:num|numa|em um|em uma|de um|de uma|no|na|sobre um|sobre uma|sobre o|sobre a) ([a-z-]+) /;

/**
 * The product a sentence asks the tax of ("quanto de imposto tem num notebook").
 * @param palavras - The normalized words.
 * @returns The product word, or null.
 */
export function produtoPerguntado(palavras: readonly string[]): string | null {
  const t = junto(palavras);
  const i = t.indexOf(' quanto de imposto ');
  return i < 0 ? null : (PRODUTO.exec(t.slice(i))?.[1] ?? null);
}

/**
 * Applies the rules in the design's order: product, company, comparison, PME; two rules that
 * hit with different results are asked.
 * @param f - What the sentence said.
 * @param limiteSimples - The Simples revenue limit in force (`simples.json`).
 * @returns The simulator or the question.
 */
export function escolherSimulador(f: FatosDaEscolha, limiteSimples: BigDecimal): Escolha {
  const produto = produtoPerguntado(f.palavras);
  if (produto !== null) return { tipo: 'simulador', simulador: 'itens', motivo: null, busca: produto };
  const t = junto(f.palavras);
  const acimaDoSimples = f.receitaAnual !== null && f.receitaAnual.compareTo(limiteSimples) > 0;
  const reforma = tem(t, REFORMA) || f.palavras.some((p) => /^20(2[6-9]|3[0-3])$/.test(p));
  const pmeExplicito = tem(t, PME);
  if (acimaDoSimples) {
    return { tipo: 'simulador', simulador: 'empresa', motivo: `Acima de ${moeda(limiteSimples)} por ano a empresa não pode ficar no Simples: comparo o Lucro Presumido e o Lucro Real.`, busca: null };
  }
  const candidatos = new Set<Simulador>();
  if (f.comparaPresumidoReal) candidatos.add('empresa');
  if (reforma) candidatos.add('comparativo');
  if (pmeExplicito) candidatos.add('pme');
  const lista = [...candidatos];
  const [primeiro, segundo] = lista;
  if (primeiro !== undefined && segundo !== undefined) return { tipo: 'perguntar', opcoes: [primeiro, segundo] };
  return { tipo: 'simulador', simulador: primeiro ?? 'pme', motivo: null, busca: null };
}
