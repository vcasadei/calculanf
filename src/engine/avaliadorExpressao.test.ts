import { existsSync, readFileSync } from 'node:fs';
import { Big, type BigDecimal } from 'bigdecimal.js';
import initSqlJs from 'sql.js';
import { describe, expect, it } from 'vitest';
import { avaliarExpressao, ExpressaoInvalidaError } from './avaliadorExpressao.ts';

const vars = (entries: Record<string, string | null>) =>
  new Map<string, BigDecimal | null>(Object.entries(entries).map(([k, v]) => [k, v === null ? null : Big(v)]));

describe('avaliarExpressao', () => {
  it('Valid stored formula: biodiesel ad rem blend', () => {
    const v = vars({ pBio: '0.15', aliquotaAdRemPrincipal: '1.1234', aliquotaAdRemSecundaria: '0.9876' });
    const esperado = Big(1).subtract(Big('0.15')).multiply(Big('1.1234')).add(Big('0.15').multiply(Big('0.9876')));
    const resultado = avaliarExpressao('(1-pBio)*aliquotaAdRemPrincipal+pBio*aliquotaAdRemSecundaria', v);
    expect(resultado.toPlainString()).toBe(esperado.toPlainString());
    expect(resultado.toPlainString()).toBe('1.103030');
  });

  it('respects precedence, parentheses and the division context', () => {
    const v = vars({ a: '10', b: '4' });
    expect(avaliarExpressao('a-b*2', v).toPlainString()).toBe('2');
    expect(avaliarExpressao('(a-b)*2', v).toPlainString()).toBe('12');
    expect(avaliarExpressao('a/b/5', v).toPlainString()).toBe('0.5');
    expect(avaliarExpressao('1/3', v).toPlainString()).toBe('0.3333333333333333333333333333333333');
    expect(avaliarExpressao('a*(1-100/100)', v).toPlainString()).toBe('0');
  });

  it('reads decimal literals like a Java Double', () => {
    const v = vars({ x: '2' });
    expect(avaliarExpressao('x*1.10', v).toPlainString()).toBe('2.2');
    expect(avaliarExpressao('x*2.0', v).toPlainString()).toBe('4.0');
  });

  it('returns a bare variable as is, and fails when it has no value', () => {
    expect(avaliarExpressao(' baseCalculo ', vars({ baseCalculo: '247.30' })).toPlainString()).toBe('247.30');
    expect(() => avaliarExpressao('baseCalculo', vars({ baseCalculo: null }))).toThrow(/Valor não mapeado corretamente: baseCalculo/);
  });

  it('Formula with an unknown variable or construct: rejected, nothing executed', () => {
    const v = vars({ a: '1' });
    const casos = ['a+naoExiste', 'Math.max(a, 2)', 'a.constructor', '"texto"', 'alert(1)', 'a;a', 'a = 2', '-a', 'a+', '(a', 'a)'];
    for (const formula of casos) {
      let erro: unknown;
      try {
        avaliarExpressao(formula, v);
      } catch (e) {
        erro = e;
      }
      expect(erro, formula).toBeInstanceOf(ExpressaoInvalidaError);
      expect((erro as ExpressaoInvalidaError).expressao).toBe(formula);
      expect((erro as Error).message).toContain(formula);
    }
  });

  it('fails on division by zero and on a variable without value inside a formula', () => {
    expect(() => avaliarExpressao('a/(a-a)', vars({ a: '1' }))).toThrow(/Division by zero/);
    expect(() => avaliarExpressao('a+b', vars({ a: '1', b: null }))).toThrow(/variável sem valor: b/);
  });
});

const DB = 'data/calculadora.db';

describe.skipIf(!existsSync(DB))('formulas in the official database', () => {
  // Blank formulas are skipped by upstream's callers (isNotBlank) before evaluation.
  it('every distinct non-blank stored formula parses and evaluates', async () => {
    const SQL = await initSqlJs();
    const db = new SQL.Database(readFileSync(DB));
    const colunas = (db.exec("SELECT name FROM pragma_table_info('TRATAMENTO_TRIBUTARIO') WHERE name LIKE '%EXPRESSAO%'")[0]?.values ?? []).map(
      (r) => String(r[0]),
    );
    const formulas = new Set<string>();
    for (const coluna of colunas) {
      for (const [f] of db.exec(`SELECT DISTINCT ${coluna} FROM TRATAMENTO_TRIBUTARIO WHERE ${coluna} IS NOT NULL`)[0]?.values ?? []) {
        if (String(f).trim() !== '') formulas.add(String(f));
      }
    }
    db.close();
    expect(formulas.size).toBeGreaterThan(0);
    const nomes = new Set([...formulas].flatMap((f) => f.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? []));
    const todas = new Map<string, BigDecimal | null>([...nomes].map((n) => [n, Big('0.5')]));
    for (const formula of formulas) expect(() => avaliarExpressao(formula, todas), formula).not.toThrow();
  });
});
