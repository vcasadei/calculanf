import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { compareDatabases } from './compare-databases.ts';

let SQL: SqlJsStatic;
beforeAll(async () => {
  SQL = await initSqlJs();
});

function db(sql: string): Database {
  const d = new SQL.Database();
  d.exec(sql);
  return d;
}

const base =
  'CREATE TABLE VERSAO_BASE_DADO (VRBD_ID INTEGER PRIMARY KEY, VRBD_DATA TEXT);' +
  "INSERT INTO VERSAO_BASE_DADO VALUES (1, '2025-02-04'), (2, '2026-12-18 14:28:42');" +
  'CREATE TABLE NCM (ID INTEGER PRIMARY KEY, DESCRICAO TEXT);' +
  "INSERT INTO NCM VALUES (1, 'Café'), (2, 'Chá');";

describe('compareDatabases', () => {
  it('finds no difference between equal databases, ignoring Flyway history', () => {
    const flyway = db(base + 'CREATE TABLE flyway_schema_history (x INTEGER);');
    expect(compareDatabases(flyway, db(base))).toEqual([]);
  });

  it('ignores only the build timestamps of VERSAO_BASE_DADO', () => {
    const other = db(base.replace('2026-12-18 14:28:42', '2026-12-19 09:00:00'));
    expect(compareDatabases(db(base), other)).toEqual([]);
    const realChange = db(base.replace("'2025-02-04'", "'2025-02-05'"));
    expect(compareDatabases(db(base), realChange)).toHaveLength(1);
  });

  it('reports a different cell with table, row, column and both values', () => {
    const other = db(base.replace("'Chá'", "'Cha'"));
    expect(compareDatabases(db(base), other)).toEqual([{ table: 'NCM', detail: 'linha 2, coluna DESCRICAO: "Chá" x "Cha"' }]);
  });

  it('reports missing tables, extra tables, different columns and row counts', () => {
    expect(compareDatabases(db(base), db(base + 'CREATE TABLE EXTRA (a);'))).toEqual([{ table: 'EXTRA', detail: 'tabela a mais' }]);
    expect(compareDatabases(db(base + 'CREATE TABLE EXTRA (a);'), db(base))).toEqual([{ table: 'EXTRA', detail: 'tabela ausente' }]);
    const moreColumns = db(base.replace('DESCRICAO TEXT)', 'DESCRICAO TEXT, NOVA TEXT)').replace(/'Café'\)/, "'Café', NULL)").replace(/'Chá'\)/, "'Chá', NULL)"));
    expect(compareDatabases(db(base), moreColumns)[0]?.detail).toMatch(/^colunas diferentes/);
    const moreRows = db(base + "INSERT INTO NCM VALUES (3, 'Mate');");
    expect(compareDatabases(db(base), moreRows)).toEqual([{ table: 'NCM', detail: '2 linhas x 3 linhas' }]);
  });
});
