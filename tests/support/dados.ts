/**
 * Locates the official data for tests that need it: the database built by `npm run data:build`
 * (or downloaded by `npm run data:fetch`) and the reference responses of the official API.
 * Both live in the git-ignored `data/` folder; `CALCULANF_DB` and `CALCULANF_REFERENCES`
 * point elsewhere. Suites that need them are skipped when they are missing, and CI provides them.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import initSqlJs from 'sql.js';
import { abrirBanco, type BancoDados } from '../../src/data/db.ts';

/** Path of the database file. */
export const CAMINHO_BANCO = process.env['CALCULANF_DB'] ?? join('data', 'calculadora.db');
/** Folder with `regime-geral/` and `dados-abertos/` references. */
export const PASTA_REFERENCIAS = process.env['CALCULANF_REFERENCES'] ?? join('data', 'references');

/** True when the database file exists. */
export const temBanco = existsSync(CAMINHO_BANCO);
/** True when the references folder exists. */
export const temReferencias = existsSync(join(PASTA_REFERENCIAS, 'regime-geral'));

/** The database bytes. */
export function bytesDoBanco(): Uint8Array {
  return readFileSync(CAMINHO_BANCO);
}

/** Opens the database read-only for a test. */
export async function abrirBancoDeTeste(): Promise<BancoDados> {
  return abrirBanco(await initSqlJs(), bytesDoBanco());
}

/** Reads one open-data reference by file name, e.g. `aliquota-uniao__data=2026-01-01.json`. */
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- the caller names the body shape of the file it reads
export function referenciaDadosAbertos<T = unknown>(arquivo: string): { status: number; body: T } {
  return JSON.parse(readFileSync(join(PASTA_REFERENCIAS, 'dados-abertos', arquivo), 'utf8')) as { status: number; body: T };
}
