import initSqlJs, { type SqlJsStatic } from 'sql.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { abrirBanco, EscritaNaoPermitidaError } from './db.ts';

let sqlJs: SqlJsStatic;
let bytes: Uint8Array;

beforeAll(async () => {
  sqlJs = await initSqlJs();
  const db = new sqlJs.Database();
  db.run(`CREATE TABLE T (ID INTEGER PRIMARY KEY, NOME TEXT, VALOR REAL);
          INSERT INTO T VALUES (1, 'um', 1.5), (2, 'dois', 2.25), (3, NULL, NULL);`);
  bytes = db.export();
  db.close();
});

describe('abrirBanco', () => {
  it('runs reads with named parameters and returns rows in order', () => {
    const db = abrirBanco(sqlJs, bytes);
    expect(db.selecionar('SELECT ID, NOME FROM T WHERE ID >= :min ORDER BY ID', { min: 2 })).toEqual([
      { ID: 2, NOME: 'dois' },
      { ID: 3, NOME: null },
    ]);
    expect(db.selecionarUm('SELECT NOME FROM T WHERE ID = :id', { id: 1n })).toEqual({ NOME: 'um' });
    expect(db.selecionarUm('SELECT NOME FROM T WHERE ID = :id', { id: 99 })).toBeNull();
    expect(db.selecionar('WITH X AS (SELECT COUNT(*) AS N FROM T) SELECT N FROM X')).toEqual([{ N: 3 }]);
    db.fechar();
  });

  it('reuses a prepared statement with new parameters', () => {
    const db = abrirBanco(sqlJs, bytes);
    const sql = 'SELECT NOME FROM T WHERE ID = :id';
    expect(db.selecionarUm(sql, { id: 1 })).toEqual({ NOME: 'um' });
    expect(db.selecionarUm(sql, { id: 2 })).toEqual({ NOME: 'dois' });
    db.fechar();
  });

  describe('Write attempt', () => {
    it.each([
      "INSERT INTO T VALUES (4, 'quatro', 4)",
      "UPDATE T SET NOME = 'x'",
      'DELETE FROM T',
      'DROP TABLE T',
      '  insert into T values (5, null, null)',
    ])('rejects %s and leaves the data unchanged', (sql) => {
      const db = abrirBanco(sqlJs, bytes);
      expect(() => db.selecionar(sql)).toThrow(EscritaNaoPermitidaError);
      expect(db.selecionarUm('SELECT COUNT(*) AS N FROM T')).toEqual({ N: 3 });
      expect(db.selecionarUm("SELECT NOME FROM T WHERE ID = 1")).toEqual({ NOME: 'um' });
      db.fechar();
    });

    it('blocks a write hidden in a read statement through query_only', () => {
      const db = abrirBanco(sqlJs, bytes);
      expect(() => db.selecionar("WITH X AS (SELECT 1) INSERT INTO T VALUES (6, 'seis', 6)")).toThrow(/readonly|read-only|query_only/i);
      expect(db.selecionarUm('SELECT COUNT(*) AS N FROM T')).toEqual({ N: 3 });
      db.fechar();
    });

    it('names the rejected statement in the message', () => {
      const db = abrirBanco(sqlJs, bytes);
      expect(() => db.selecionar('DELETE FROM T')).toThrow('Somente consultas são permitidas no banco de dados: DELETE');
      db.fechar();
    });
  });
});
