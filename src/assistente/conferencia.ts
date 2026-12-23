/**
 * The check that keeps answers from inventing (assistant-mascot spec, "A large base, only from
 * reviewed sources"; design decision 6): every number, percentage, year and month an answer
 * mentions must be in the excerpt it comes from.
 */

const MESES = /\b(janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/giu;

function normal(t: string): string {
  return t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ');
}

/**
 * What an answer mentions that its excerpt does not: numbers (with their separators) and months.
 * @param resposta - The answer shown.
 * @param trecho - The excerpt of the source.
 * @returns The numbers and months absent from the excerpt; empty when the answer adds nothing.
 */
export function acrescimos(resposta: string, trecho: string): string[] {
  const t = normal(trecho);
  const numeros = (resposta.match(/\d[\d.,]*/g) ?? []).map((n) => n.replace(/[.,]+$/, ''));
  const meses = resposta.match(MESES) ?? [];
  return [...numeros, ...meses].filter((x) => !t.includes(normal(x)));
}
