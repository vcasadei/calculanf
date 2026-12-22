/**
 * Button cuts (owner, 22/12/2026): every button has an irregular shape, and buttons next to
 * each other do not share one. The six shapes are the `--forma-N` tokens in
 * `src/styles/tokens.css`.
 */
import { semente } from './folha.ts';

/** How many button shapes the tokens define. */
export const QUANTAS_FORMAS = 6;

/**
 * Picks a button's shape from its label, so the same button keeps its shape between visits and
 * when it switches between primary and secondary.
 * @param rotulo - The button's text.
 * @param anterior - The shape of the button just before it in the same group, if any.
 * @returns The shape number, 1 to {@link QUANTAS_FORMAS}, never equal to `anterior`.
 */
export function formaDoBotao(rotulo: string, anterior?: number): number {
  const n = (semente(rotulo.trim()) % QUANTAS_FORMAS) + 1;
  return n === anterior ? (n % QUANTAS_FORMAS) + 1 : n;
}
