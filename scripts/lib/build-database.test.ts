import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import initSqlJs, { type SqlJsStatic } from 'sql.js';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { buildDatabase, DatabaseBuildError, listScripts } from './build-database.ts';

let sqlJs: SqlJsStatic;
const dirs: string[] = [];

beforeAll(async () => {
  sqlJs = await initSqlJs();
});

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** Writes a minimal upstream-like `flyway/sql` tree and returns its path. */
function fixture(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'build-db-test-'));
  dirs.push(root);
  mkdirSync(join(root, 'criacao'));
  mkdirSync(join(root, 'manutencao'));
  for (const [path, sql] of Object.entries(files)) writeFileSync(join(root, path), sql);
  return root;
}

const valid = {
  'criacao/beforeMigrate.sql': 'PRAGMA foreign_keys = ON;',
  'criacao/B0001__base.sql':
    'CREATE TABLE VERSAO_BASE_DADO (VRBD_ID INTEGER PRIMARY KEY, VRBD_VERSAO_BASE_DADO TEXT);' +
    "INSERT INTO VERSAO_BASE_DADO VALUES (1, '0.0.1');" +
    'CREATE TABLE PAI (ID INTEGER PRIMARY KEY);' +
    'CREATE TABLE FILHO (ID INTEGER PRIMARY KEY, PAI_ID INTEGER REFERENCES PAI(ID));',
  'manutencao/V0010__dez.sql': "INSERT INTO VERSAO_BASE_DADO VALUES (10, 'V0010');",
  'manutencao/V0002__dois.sql':
    // Child before parent only works because the check is deferred to COMMIT, as Flyway's transaction allows.
    'PRAGMA defer_foreign_keys = ON; INSERT INTO FILHO VALUES (1, 7); INSERT INTO PAI VALUES (7);' +
    "INSERT INTO VERSAO_BASE_DADO VALUES (2, 'V0002');",
  'criacao/afterMigrate.sql': 'ANALYZE;',
};

describe('listScripts', () => {
  it('orders callbacks, baseline and versioned scripts like Flyway', () => {
    const names = listScripts(fixture(valid)).map((p) => p.split(/[\\/]/).pop());
    expect(names).toEqual(['beforeMigrate.sql', 'B0001__base.sql', 'V0002__dois.sql', 'V0010__dez.sql', 'afterMigrate.sql']);
  });

  it('fails naming the path when the baseline is missing', () => {
    const noBaseline: Record<string, string> = { ...valid };
    delete noBaseline['criacao/B0001__base.sql'];
    expect(() => listScripts(fixture(noBaseline))).toThrow(/Baseline B\*\.sql não encontrado/);
  });

  it('fails naming the path when the sql folder is missing', () => {
    expect(() => listScripts(join(tmpdir(), 'nao-existe-calculanf'))).toThrow(/Pasta não encontrada: .*nao-existe-calculanf/);
  });
});

describe('buildDatabase', () => {
  it('Successful build: one database and its data version', () => {
    const built = buildDatabase(fixture(valid), sqlJs);
    expect(built.versaoBaseDado).toBe('V0010');
    expect(built.scripts).toHaveLength(5);
    const db = new sqlJs.Database(built.bytes);
    expect(db.exec('SELECT COUNT(*) FROM FILHO')[0]?.values[0]?.[0]).toBe(1);
    db.close();
  });

  it('A script fails: the error names the script', () => {
    const broken = { ...valid, 'manutencao/V0003__quebrado.sql': 'INSERT INTO TABELA_QUE_NAO_EXISTE VALUES (1);' };
    let caught: unknown;
    try {
      buildDatabase(fixture(broken), sqlJs);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(DatabaseBuildError);
    expect((caught as DatabaseBuildError).script).toBe('V0003__quebrado.sql');
    expect((caught as DatabaseBuildError).message).toMatch(/V0003__quebrado\.sql/);
  });

  it('fails when foreign keys are left broken', () => {
    const orphan = { ...valid, 'manutencao/V0004__orfao.sql': 'PRAGMA foreign_keys = OFF; INSERT INTO FILHO VALUES (2, 99);' };
    expect(() => buildDatabase(fixture(orphan), sqlJs)).toThrow(/foreign_key_check/);
  });
});
