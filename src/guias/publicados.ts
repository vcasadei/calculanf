/** Which guides go to the site (change add-monetization, tasks 5.1 and 5.5). */
import type { Guia } from './esquema.ts';
import type { NumerosGuias } from './numeros.ts';

/**
 * Whether a guide is published: approved and, in the activity group, with its rate treatment,
 * example and legal basis in the official tables.
 * @param g - The front matter.
 * @param numeros - The calculated numbers.
 * @returns False for drafts and for activities without the data.
 */
export function publicado(g: Guia, numeros: NumerosGuias): boolean {
  return !g.rascunho && (g.grupo !== 'atividade' || (g.atividade !== undefined && Object.hasOwn(numeros.atividades, g.atividade)));
}

/**
 * A date as people write it.
 * @param dia - `AAAA-MM-DD`.
 * @returns `DD/MM/AAAA`.
 */
export function dataBr(dia: string): string {
  return dia.split('-').reverse().join('/');
}
