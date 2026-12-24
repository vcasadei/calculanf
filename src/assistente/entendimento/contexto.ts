import { type Token } from './texto.ts';
import { type Valor } from './valores.ts';

export type Medida =
  | 'receita'
  | 'prolabore'
  | 'folha'
  | 'compras'
  | 'custos'
  | 'lucro'
  | 'margem'
  | 'prejuizo';
export type Periodo = 'mes' | 'ano' | 'doze-meses';

/** An amount placed in its clause: what it measures and its period, with the words that said so. */
export interface ValorSituado extends Valor {
  medida: Medida | null;
  periodo: Periodo | null;
  /** Span of the trigger word in the original, or null. */
  gatilho: { inicio: number; fim: number } | null;
  /** True when the period came from the rest of the sentence, not from the amount's clause. */
  periodoHerdado: boolean;
}

/**
 * Map of trigger words to their measure.
 */
const TRIGGER_MAP: Record<string, Medida> = {
  faturo: 'receita',
  fatura: 'receita',
  faturamos: 'receita',
  faturam: 'receita',
  faturar: 'receita',
  faturando: 'receita',
  faturamento: 'receita',
  faturei: 'receita',
  faturou: 'receita',
  // "8 milhoes de fat": the short form people type for faturamento.
  fat: 'receita',
  vendi: 'receita',
  vendeu: 'receita',
  vendendo: 'receita',
  vendo: 'receita',
  vende: 'receita',
  vendemos: 'receita',
  vendas: 'receita',
  venda: 'receita',
  gero: 'receita',
  gera: 'receita',
  geramos: 'receita',
  receita: 'receita',
  'pro-labore': 'prolabore',
  prolabore: 'prolabore',
  tiro: 'prolabore',
  tiramos: 'prolabore',
  retirada: 'prolabore',
  folha: 'folha',
  salarios: 'folha',
  salario: 'folha',
  funcionarios: 'folha',
  empregados: 'folha',
  compro: 'compras',
  compra: 'compras',
  compramos: 'compras',
  compras: 'compras',
  insumos: 'compras',
  gasto: 'custos',
  gastos: 'custos',
  gastamos: 'custos',
  custo: 'custos',
  custos: 'custos',
  despesas: 'custos',
  aluguel: 'custos',
  lucro: 'lucro',
  lucros: 'lucro',
  lucramos: 'lucro',
  margem: 'margem',
  prejuizo: 'prejuizo',
  prejuizos: 'prejuizo',
};

/**
 * Checks if a token text is a trigger word.
 * @param texto - The normalized token text.
 * @returns The measure if it's a trigger, or null.
 */
function isTrigger(texto: string): Medida | null {
  return TRIGGER_MAP[texto] ?? null;
}

/**
 * Splits tokens into clauses at punctuation and "e" before a trigger word.
 * @param tokens - All tokens.
 * @returns The list of clauses.
 */
function splitClauses(tokens: readonly Token[]): Token[][] {
  const clauses: Token[][] = [];
  let currentClause: Token[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens.at(i);
    if (token === undefined) break;
    const t = token.texto;

    // Punctuation always splits
    if (t === '.' || t === ';' || t === '?' || t === '!' || t === ',') {
      if (currentClause.length > 0) {
        clauses.push(currentClause);
        currentClause = [];
      }
      continue;
    }

    // "e" before a trigger word splits
    if (t === 'e' && i + 1 < tokens.length) {
      const next = tokens.at(i + 1);
      if (next !== undefined && isTrigger(next.texto) !== null) {
        if (currentClause.length > 0) {
          clauses.push(currentClause);
          currentClause = [];
        }
        continue;
      }
    }

    currentClause.push(token);
  }

  if (currentClause.length > 0) {
    clauses.push(currentClause);
  }

  return clauses;
}

/**
 * Detects a period trigger within a clause.
 * @param clause - The tokens of the clause.
 * @returns The period, or null.
 */
function detectPeriodInClause(clause: readonly Token[]): Periodo | null {
  for (let i = 0; i < clause.length; i++) {
    const token = clause.at(i);
    if (token === undefined) break;
    const t = token.texto;

    // "por mes", "ao mes", "no mes"
    if (t === 'por' && i + 1 < clause.length) {
      const next = clause.at(i + 1);
      if (next?.texto === 'mes') return 'mes';
    }
    if (t === 'ao' && i + 1 < clause.length) {
      const next = clause.at(i + 1);
      if (next?.texto === 'mes') return 'mes';
    }
    if (t === 'no' && i + 1 < clause.length) {
      const next = clause.at(i + 1);
      if (next?.texto === 'mes') return 'mes';
    }

    // "por ano", "ao ano", "no ano"
    if (t === 'por' && i + 1 < clause.length) {
      const next = clause.at(i + 1);
      if (next?.texto === 'ano') return 'ano';
    }
    if (t === 'ao' && i + 1 < clause.length) {
      const next = clause.at(i + 1);
      if (next?.texto === 'ano') return 'ano';
    }
    if (t === 'no' && i + 1 < clause.length) {
      const next = clause.at(i + 1);
      if (next?.texto === 'ano') return 'ano';
    }

    // mensal, mensais, mensalmente
    if (
      t === 'mensal' ||
      t === 'mensais' ||
      t === 'mensalmente'
    )
      return 'mes';

    // anual, anuais, anualmente
    if (t === 'anual' || t === 'anuais' || t === 'anualmente') return 'ano';

    // "/ mes", "/ ano"
    if (t === '/' && i + 1 < clause.length) {
      const next = clause.at(i + 1);
      if (next?.texto === 'mes') return 'mes';
      if (next?.texto === 'ano') return 'ano';
    }
  }

  // "ultimos 12 meses", "ultimos doze meses"
  for (let i = 0; i < clause.length; i++) {
    const ti = clause.at(i);
    if (ti === undefined) break;
    if (ti.texto === 'ultimos' && i + 1 < clause.length) {
      const ti1 = clause.at(i + 1);
      const ti2 = clause.at(i + 2);
      if (
        ti1 !== undefined &&
        ti2 !== undefined &&
        (ti1.texto === '12' || ti1.texto === 'doze') &&
        ti2.texto === 'meses'
      ) {
        return 'doze-meses';
      }
    }
  }

  // "em 12 meses"
  for (let i = 0; i < clause.length; i++) {
    const ti = clause.at(i);
    if (ti === undefined) break;
    if (ti.texto === 'em' && i + 1 < clause.length) {
      const ti1 = clause.at(i + 1);
      const ti2 = clause.at(i + 2);
      if (
        ti1 !== undefined &&
        (ti1.texto === '12' || ti1.texto === 'doze') &&
        ti2 !== undefined &&
        ti2.texto === 'meses'
      ) {
        return 'doze-meses';
      }
    }
  }

  return periodoPorExtenso(clause);
}

/** Words before "mês" or "ano" that name one month or one year ("esse mês", "no último ano"). */
const ESTE = new Set(['esse', 'este', 'neste', 'nesse', 'ultimo', 'primeiro', 'atual']);
/** The months, as the visitor writes them: an amount "em abril" is that month's. */
const MESES = new Set(['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']);

/**
 * Periods said in other words: "esse mês", "no primeiro mês", "mês passado", "em abril" (a month);
 * "este ano", "no último ano", "ano passado" (a year); "no período de 12 meses", "nos 12 meses"
 * (the last twelve months). "Trimestre", "semana" and "dia" are not periods a simulator asks, so
 * they stay unknown and Continha asks.
 * @param clause - The tokens of the clause.
 * @returns The period, or null.
 */
function periodoPorExtenso(clause: readonly Token[]): Periodo | null {
  const t = clause.map((k) => k.texto);
  for (let i = 0; i < t.length; i++) {
    const p = t[i] ?? '';
    const antes = t[i - 1] ?? '';
    const depois = t[i + 1] ?? '';
    if ((p === 'mes' || p === 'ano') && (ESTE.has(antes) || depois === 'passado' || depois === 'atual')) return p;
    if ((p === 'em' || p === 'no' || p === 'de') && MESES.has(depois)) return 'mes';
    if ((p === '12' || p === 'doze') && depois === 'meses' && ['de', 'nos', 'os'].includes(antes)) return 'doze-meses';
  }
  return null;
}

/**
 * The period written for one amount: between it and the next amount of the clause, or else
 * between the previous amount and it ("20 mil por mês e 300 mil por ano" gives each its own).
 * @param clause - The amount's clause.
 * @param valor - The amount.
 * @param valores - All the amounts of the sentence.
 * @returns The period, or null when the clause names none for it.
 */
function periodoDoValor(clause: readonly Token[], valor: Valor, valores: readonly Valor[]): Periodo | null {
  const proximo = valores.filter((v) => v.inicio > valor.inicio).reduce((a, v) => (v.inicio < a ? v.inicio : a), Number.POSITIVE_INFINITY);
  const anterior = valores.filter((v) => v.fim <= valor.inicio).reduce((a, v) => (v.fim > a ? v.fim : a), Number.NEGATIVE_INFINITY);
  const depois = clause.filter((t) => t.inicio >= valor.fim && t.inicio < proximo);
  const antes = clause.filter((t) => t.inicio >= anterior && t.fim <= valor.inicio);
  return detectPeriodInClause(depois) ?? detectPeriodInClause(antes);
}

/**
 * Finds which clause contains the value (by matching token positions).
 * @param value - The value to locate.
 * @param clauses - The list of clauses.
 * @returns The clause containing the value, or the first clause when none matches.
 */
function findValueClause(
  value: Valor,
  clauses: Token[][],
): Token[] {
  return clauses.find(clause =>
    clause.some(t => t.inicio >= value.inicio && t.inicio < value.fim),
  ) ?? clauses[0] as Token[];
}

/**
 * Finds the nearest trigger word to a value within a clause.
 * Prefers the nearest trigger before the value; if none, the nearest after.
 * @param clause - The clause tokens.
 * @param value - The value.
 * @returns The trigger info, or null.
 */
function findNearestTrigger(
  clause: readonly Token[],
  value: Valor,
): { medida: Medida; inicio: number; fim: number } | null {
  let best:
    | { medida: Medida; inicio: number; fim: number; dist: number }
    | null = null;

  for (const token of clause) {
    const t = token.texto;

    // Single-token trigger
    let medida = isTrigger(t);

    // Two-token trigger: "pro labore"
    const idx = clause.indexOf(token);
    const triggerStart = token.inicio;
    let triggerEnd = token.fim;
    if (medida === null && t === 'pro' && idx + 1 < clause.length) {
      const next = clause[idx + 1];
      if (next && next.texto === 'labore') {
        medida = 'prolabore';
        triggerEnd = next.fim;
      }
    }

    // Skip "lucro" when part of "margem de lucro"
    if (t === 'lucro' && idx >= 2) {
      const prev1 = clause[idx - 1] as Token;
      const prev2 = clause[idx - 2] as Token;
      if (prev1.texto === 'de' && prev2.texto === 'margem') {
        continue;
      }
    }

    if (medida === null) continue;

    // Calculate distance: closest edge of trigger to closest edge of value
    const dist =
      triggerEnd <= value.inicio
        ? value.inicio - triggerEnd
        : triggerStart - value.fim;

    if (!best || dist < best.dist) {
      best = { medida, inicio: triggerStart, fim: triggerEnd, dist };
    }
  }

  return best ? { medida: best.medida, inicio: best.inicio, fim: best.fim } : null;
}

/**
 * Finds all periods in the sentence (across all clauses).
 * @param clauses - The list of clauses.
 * @returns A set of distinct periods found.
 */
function findAllPeriods(clauses: Token[][]): Set<Periodo> {
  const periods = new Set<Periodo>();
  for (const clause of clauses) {
    const p = detectPeriodInClause(clause);
    if (p !== null) {
      periods.add(p);
    }
  }
  return periods;
}

/**
 * Places each amount in its clause: finds the measure (trigger) and period.
 * @param tokens - All tokens.
 * @param valores - The values to place.
 * @returns The values with their measure, period, and trigger span.
 */
export function situarValores(
  tokens: readonly Token[],
  valores: readonly Valor[],
): ValorSituado[] {
  const clauses = splitClauses(tokens);
  const allPeriods = findAllPeriods(clauses);
  const results: ValorSituado[] = [];

  for (const valor of valores) {
    const clause = findValueClause(valor, clauses);

    // Percentual: only measure is "margem" (with "margem" trigger in clause)
    if (valor.tipo === 'percentual') {
      let medida: Medida | null = null;
      let gatilho: { inicio: number; fim: number } | null = null;

      const trigger = findNearestTrigger(clause, valor);
      if (trigger && trigger.medida === 'margem') {
        medida = 'margem';
        gatilho = { inicio: trigger.inicio, fim: trigger.fim };
      }

      results.push({
        ...valor,
        medida,
        periodo: null,
        periodoHerdado: false,
        gatilho,
      });
      continue;
    }

    // Find the nearest trigger in the clause
    let medida: Medida | null = null;
    let gatilho: { inicio: number; fim: number } | null = null;

    const trigger = findNearestTrigger(clause, valor);
    if (trigger) {
      medida = trigger.medida;
      gatilho = { inicio: trigger.inicio, fim: trigger.fim };
    }

    // Determine period
    let periodo: Periodo | null = null;
    let periodoHerdado = false;

    // prejuizo and margem never have a period
    if (medida !== 'prejuizo' && medida !== 'margem') {
      const clausePeriod = periodoDoValor(clause, valor, valores);
      if (clausePeriod !== null) {
        periodo = clausePeriod;
        periodoHerdado = false;
      } else if (allPeriods.size === 1) {
        // Inherit from sentence
        const periodArray = [...allPeriods];
        periodo = periodArray[0] as Periodo;
        periodoHerdado = true;
      }
    }

    results.push({
      ...valor,
      medida,
      periodo,
      periodoHerdado,
      gatilho,
    });
  }

  return results;
}
