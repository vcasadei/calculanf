/**
 * Read-only access to the official tax database.
 * The database is opened from bytes with a caller-provided sql.js module, so the same code
 * runs in the browser (sql.js loaded from the data release) and in Node tests.
 */
import type { Database, SqlJsStatic, SqlValue } from 'sql.js';

/** A row as returned by {@link BancoDados.selecionar}: column name to value. */
export type Linha = Record<string, SqlValue>;

/** Parameters bound to `:name` placeholders. Dates are passed as ISO strings `YYYY-MM-DD`. */
export type Parametros = Record<string, string | number | bigint | null>;

/** Raised when a statement other than a read is sent to the database. */
export class EscritaNaoPermitidaError extends Error {
  constructor(sql: string) {
    super(`Somente consultas são permitidas no banco de dados: ${sql.trim().split(/\s+/)[0] ?? ''}`);
    this.name = 'EscritaNaoPermitidaError';
  }
}

const SOMENTE_LEITURA = /^\s*(SELECT|WITH)\b/i;

/** Read-only view of the database. */
export interface BancoDados {
  /**
   * Runs a read query and returns every row.
   * @param sql - A `SELECT` (or `WITH ... SELECT`) statement with `:name` placeholders.
   * @param parametros - Values for the placeholders.
   * @returns The rows, in the order the query returns them.
   * @throws EscritaNaoPermitidaError when the statement is not a read.
   */
  selecionar(sql: string, parametros?: Parametros): Linha[];
  /**
   * Runs a read query and returns the first row.
   * @returns The first row, or null when there is none.
   */
  selecionarUm(sql: string, parametros?: Parametros): Linha | null;
  /** Closes the database and frees its memory. */
  fechar(): void;
}

function vincular(parametros: Parametros): Record<string, SqlValue> {
  const vinculados: Record<string, SqlValue> = {};
  for (const [nome, valor] of Object.entries(parametros)) {
    vinculados[`:${nome}`] = typeof valor === 'bigint' ? valor.toString() : valor;
  }
  return vinculados;
}

/**
 * Opens the database from its bytes, read-only.
 * @param sqlJs - An initialized sql.js module.
 * @param bytes - The SQLite file.
 * @returns A read-only view; prepared statements are cached by SQL text.
 */
export function abrirBanco(sqlJs: SqlJsStatic, bytes: Uint8Array): BancoDados {
  const db: Database = new sqlJs.Database(bytes);
  db.run('PRAGMA query_only = ON');
  const preparadas = new Map<string, ReturnType<Database['prepare']>>();

  function preparar(sql: string) {
    if (!SOMENTE_LEITURA.test(sql)) throw new EscritaNaoPermitidaError(sql);
    let stmt = preparadas.get(sql);
    if (stmt === undefined) {
      stmt = db.prepare(sql);
      preparadas.set(sql, stmt);
    }
    return stmt;
  }

  function selecionar(sql: string, parametros: Parametros = {}): Linha[] {
    const stmt = preparar(sql);
    try {
      stmt.bind(vincular(parametros));
      const linhas: Linha[] = [];
      while (stmt.step()) linhas.push(stmt.getAsObject());
      return linhas;
    } finally {
      stmt.reset();
    }
  }

  return {
    selecionar,
    selecionarUm(sql, parametros) {
      return selecionar(sql, parametros)[0] ?? null;
    },
    fechar() {
      for (const stmt of preparadas.values()) stmt.free();
      preparadas.clear();
      db.close();
    },
  };
}
