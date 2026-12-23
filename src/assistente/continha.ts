/**
 * Continha's states and animations (assistant-mascot spec, "States and animations"; design
 * decision 3). Pure: the random draw is injected so tests are deterministic.
 */

/** What Continha is doing. */
export type EstadoContinha = 'pronta' | 'digitando' | 'imprimindo' | 'pensando' | 'achei' | 'naosei';

/** The three animations of each state, as drawn on the design canvas (A1 to F3). */
export const ANIMACOES: Readonly<Record<EstadoContinha, readonly [string, string, string]>> = {
  pronta: ['a1', 'a2', 'a3'],
  digitando: ['b1', 'b2', 'b3'],
  imprimindo: ['c1', 'c2', 'c3'],
  pensando: ['d1', 'd2', 'd3'],
  achei: ['e1', 'e2', 'e3'],
  naosei: ['f1', 'f2', 'f3'],
};

/** Accessible description of each state, read by screen readers instead of the animation. */
export const DESCRICOES: Readonly<Record<EstadoContinha, string>> = {
  pronta: 'Continha, pronta para ajudar',
  digitando: 'Continha está fazendo a conta',
  imprimindo: 'Continha está imprimindo a resposta',
  pensando: 'Continha está procurando a resposta',
  achei: 'Continha achou a resposta',
  naosei: 'Continha não encontrou resposta revisada',
};

/**
 * Picks the animation to play on entering a state: one of the state's three, never the one
 * played last, so the same animation never shows twice in a row.
 * @param estado - The state being entered.
 * @param ultima - The animation played last, if any.
 * @param sorteio - Returns a number in [0, 1); defaults to `Math.random`.
 * @returns The class of the animation to play.
 */
export function proximaAnimacao(estado: EstadoContinha, ultima: string | null, sorteio: () => number = Math.random): string {
  const opcoes = ANIMACOES[estado].filter((a) => a !== ultima);
  const i = Math.min(opcoes.length - 1, Math.floor(sorteio() * opcoes.length));
  return opcoes[i] ?? ANIMACOES[estado][0];
}
