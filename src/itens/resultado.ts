/**
 * The values the result table shows, read from the ROC as the engine wrote them: per item the
 * base and the value of each tax, and the operation totals. Nothing is added up here; the totals
 * are the ROC's own `total` group.
 */

/** One row of the result table. */
export interface LinhaResultado {
  nObj: string;
  base: string | null;
  cbs: string | null;
  ibsUf: string | null;
  ibsMun: string | null;
  is: string | null;
}

/** The ROC's totals. */
export interface TotaisResultado {
  base: string | null;
  cbs: string | null;
  ibsUf: string | null;
  ibsMun: string | null;
  ibs: string | null;
  is: string | null;
}

/**
 * Reads a path of a JSON value.
 * @param v - Any parsed JSON.
 * @param caminho - Keys to follow.
 * @returns The text of the value found (a string or a number), or null.
 */
export function valorEm(v: unknown, ...caminho: string[]): string | null {
  let atual = v;
  for (const chave of caminho) {
    if (atual === null || typeof atual !== 'object' || Array.isArray(atual)) return null;
    atual = (atual as Record<string, unknown>)[chave];
  }
  if (typeof atual === 'string') return atual;
  if (typeof atual === 'number') return String(atual);
  return null;
}

/**
 * The table rows of a ROC, one per item in the ROC's order.
 * @param roc - The body of a successful answer.
 * @returns The base and the value of each tax per item; null where the ROC has no such value.
 */
export function linhasDoResultado(roc: Record<string, unknown>): LinhaResultado[] {
  const objetos = Array.isArray(roc['objetos']) ? (roc['objetos'] as unknown[]) : [];
  return objetos.map((o) => {
    const g = ['tribCalc', 'IBSCBS', 'gIBSCBS'];
    return {
      nObj: valorEm(o, 'nObj') ?? '',
      base: valorEm(o, ...g, 'vBC') ?? valorEm(o, 'tribCalc', 'IS', 'vBCIS'),
      cbs: valorEm(o, ...g, 'gCBS', 'vCBS'),
      ibsUf: valorEm(o, ...g, 'gIBSUF', 'vIBSUF'),
      ibsMun: valorEm(o, ...g, 'gIBSMun', 'vIBSMun'),
      is: valorEm(o, 'tribCalc', 'IS', 'vIS'),
    };
  });
}

/**
 * The totals of a ROC.
 * @param roc - The body of a successful answer.
 * @returns The ROC's `total.tribCalc` values.
 */
export function totaisDoResultado(roc: Record<string, unknown>): TotaisResultado {
  const t = ['total', 'tribCalc', 'IBSCBSTot'];
  return {
    base: valorEm(roc, ...t, 'vBCIBSCBS'),
    cbs: valorEm(roc, ...t, 'gCBS', 'vCBS'),
    ibsUf: valorEm(roc, ...t, 'gIBS', 'gIBSUF', 'vIBSUF'),
    ibsMun: valorEm(roc, ...t, 'gIBS', 'gIBSMun', 'vIBSMun'),
    ibs: valorEm(roc, ...t, 'gIBS', 'vIBS'),
    is: valorEm(roc, 'total', 'tribCalc', 'ISTot', 'vIS'),
  };
}

/**
 * Band of the number of items for the analytics event (design: never the exact count).
 * @param n - Number of items.
 * @returns `1`, `2-5` or `6+`.
 */
export function faixaDeItens(n: number): '1' | '2-5' | '6+' {
  return n <= 1 ? '1' : n <= 5 ? '2-5' : '6+';
}
