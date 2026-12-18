import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import type { SqlJsStatic } from 'sql.js';

/** Error raised when the official database cannot be built; names the script or path at fault. */
export class DatabaseBuildError extends Error {
  /** File name of the script that failed, when one did. */
  readonly script: string | undefined;

  /**
   * @param message - What went wrong, naming the script or path.
   * @param script - File name of the script that failed, when one did.
   */
  constructor(message: string, script?: string) {
    super(message);
    this.name = 'DatabaseBuildError';
    this.script = script;
  }
}

/** The database built from the upstream scripts. */
export interface BuiltDatabase {
  /** SQLite file contents. */
  bytes: Uint8Array;
  /** Latest `VRBD_VERSAO_BASE_DADO` recorded by the scripts. */
  versaoBaseDado: string;
  /** Script file names in the order they were applied. */
  scripts: string[];
}

const BASELINE = /^B\d+__.+\.sql$/;
const VERSIONED = /^V(\d+)__.+\.sql$/;
const FOREIGN_KEYS_PRAGMA = /^\s*PRAGMA\s+foreign_keys\b/im;

/**
 * Lists the upstream scripts in the order Flyway applies them: the
 * `beforeMigrate` callback, the baseline, every versioned script by number,
 * then the `afterMigrate` callback.
 *
 * @param sqlDir - Path of upstream's `flyway/sql` folder.
 * @returns Absolute paths of the scripts, in application order.
 * @throws {DatabaseBuildError} When the folder, a callback or the baseline is missing.
 */
export function listScripts(sqlDir: string): string[] {
  const creation = join(sqlDir, 'criacao');
  const maintenance = join(sqlDir, 'manutencao');
  for (const dir of [sqlDir, creation, maintenance]) {
    if (!existsSync(dir)) throw new DatabaseBuildError(`Pasta não encontrada: ${dir}`);
  }
  const before = join(creation, 'beforeMigrate.sql');
  const after = join(creation, 'afterMigrate.sql');
  for (const file of [before, after]) {
    if (!existsSync(file)) throw new DatabaseBuildError(`Script não encontrado: ${file}`);
  }
  const baselines = readdirSync(creation).filter((f) => BASELINE.test(f)).sort();
  if (baselines.length === 0) throw new DatabaseBuildError(`Baseline B*.sql não encontrado em ${creation}`);
  const versioned = readdirSync(maintenance)
    .flatMap((f) => {
      const match = VERSIONED.exec(f);
      return match?.[1] === undefined ? [] : [{ file: f, version: Number(match[1]) }];
    })
    .sort((a, b) => a.version - b.version)
    .map((v) => join(maintenance, v.file));
  return [before, ...baselines.map((f) => join(creation, f)), ...versioned, after];
}

/**
 * Builds the official database by applying the upstream scripts with sql.js.
 * Like Flyway, each script runs in its own transaction, except scripts that
 * change `PRAGMA foreign_keys`, which SQLite ignores inside a transaction.
 * The result must pass `integrity_check` and `foreign_key_check`.
 *
 * @param sqlDir - Path of upstream's `flyway/sql` folder.
 * @param sqlJs - Initialized sql.js module.
 * @returns The database bytes, its data version and the scripts applied.
 * @throws {DatabaseBuildError} When a script fails or a check finds a problem.
 */
export function buildDatabase(sqlDir: string, sqlJs: SqlJsStatic): BuiltDatabase {
  const scripts = listScripts(sqlDir);
  const db = new sqlJs.Database();
  try {
    for (const path of scripts) {
      const name = path.split(/[\\/]/).pop() ?? path;
      const sql = readFileSync(path, 'utf8');
      const inTransaction = !FOREIGN_KEYS_PRAGMA.test(sql);
      try {
        if (inTransaction) db.exec('BEGIN');
        db.exec(sql);
        if (inTransaction) db.exec('COMMIT');
      } catch (error) {
        throw new DatabaseBuildError(`Falha ao aplicar ${name}: ${errorMessage(error)}`, name);
      }
    }
    const integrity = db.exec('PRAGMA integrity_check')[0]?.values[0]?.[0];
    if (integrity !== 'ok') throw new DatabaseBuildError(`integrity_check falhou: ${String(integrity)}`);
    const foreignKeyErrors = db.exec('PRAGMA foreign_key_check')[0]?.values.length ?? 0;
    if (foreignKeyErrors > 0) {
      throw new DatabaseBuildError(`foreign_key_check encontrou ${String(foreignKeyErrors)} registro(s) inválido(s)`);
    }
    const version = db.exec('SELECT VRBD_VERSAO_BASE_DADO FROM VERSAO_BASE_DADO ORDER BY VRBD_ID DESC LIMIT 1')[0]
      ?.values[0]?.[0];
    if (typeof version !== 'string') throw new DatabaseBuildError('VERSAO_BASE_DADO vazia após a montagem');
    return { bytes: db.export(), versaoBaseDado: version, scripts: scripts.map((p) => p.split(/[\\/]/).pop() ?? p) };
  } finally {
    db.close();
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
