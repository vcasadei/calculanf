/**
 * Search over an official code list (NCM, NBS or cClassTrib) by code or by words of the
 * description. The list is already filtered to the operation date by `src/data/lookups/codigos.ts`.
 */

/** A code and its description, as the lists give them. */
export interface CodigoComDescricao {
  codigo: string;
  descricao: string;
}

/** Most results a search returns. */
export const LIMITE_RESULTADOS = 30;

/** What a search found. */
export interface ResultadoBusca<T extends CodigoComDescricao> {
  itens: T[];
  /** True when more codes matched than {@link LIMITE_RESULTADOS}. */
  cortado: boolean;
}

/**
 * Lowercase words without accents, for matching descriptions.
 * @param texto - Any text.
 * @returns The words, in order.
 */
export function palavrasDaBusca(texto: string): string[] {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((p) => p !== '');
}

/**
 * Finds codes by code prefix (when the query is only digits, dots, dashes and spaces) or by
 * words of the description (every word must start a word of the description). An empty query
 * lists only the codes in `primeiro`, as suggestions. Codes in
 * `primeiro` come first; within each group the list's own order (by code) is kept.
 * @param lista - The list valid on the date.
 * @param consulta - What the visitor typed.
 * @param primeiro - Codes to list first, such as the classifications linked to the chosen NCM.
 * @returns At most {@link LIMITE_RESULTADOS} matches, and whether more were left out.
 */
export function buscarCodigos<T extends CodigoComDescricao>(lista: readonly T[], consulta: string, primeiro: readonly string[] = []): ResultadoBusca<T> {
  const q = consulta.trim();
  let achados: T[];
  if (q === '') {
    const sugeridos = new Set(primeiro);
    achados = lista.filter((c) => sugeridos.has(c.codigo));
  } else if (/^[\d.\s-]+$/.test(q)) {
    const prefixo = q.replace(/[^\d]/g, '');
    achados = lista.filter((c) => c.codigo.startsWith(prefixo));
  } else {
    const termos = palavrasDaBusca(q);
    achados = lista.filter((c) => {
      const palavras = palavrasDaBusca(c.descricao);
      return termos.every((t) => palavras.some((p) => p.startsWith(t)));
    });
  }
  const preferidos = new Set(primeiro);
  const ordenados = [...achados.filter((c) => preferidos.has(c.codigo)), ...achados.filter((c) => !preferidos.has(c.codigo))];
  return { itens: ordenados.slice(0, LIMITE_RESULTADOS), cortado: ordenados.length > LIMITE_RESULTADOS };
}

/** What the screen says when a search finds nothing. */
export const NADA_ENCONTRADO = 'Nenhum código encontrado para esta data. Tente com menos palavras ou só o começo do código.';
