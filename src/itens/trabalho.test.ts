import { readFileSync } from 'node:fs';
import initSqlJs from 'sql.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bytesDoBanco, temBanco } from '../../tests/support/dados.ts';
import { abrirBanco, type BancoDados } from '../data/db.ts';
import { createEngine, type Engine } from '../engine/index.ts';
import { criarTrabalho, type Trabalho } from './trabalho.ts';

const FIXTURE = 'tests/parity/fixtures/calculo/aliquotas_nominais_2027.json';
const AGORA = (): Date => new Date('2026-12-23T12:00:00Z');

describe.skipIf(!temBanco)('work of the item calculator worker', () => {
  let motor: Engine;
  let referencia: Engine;
  let db: BancoDados;
  let t: Trabalho;
  beforeAll(async () => {
    const sqlJs = await initSqlJs();
    motor = createEngine({ sqlJs, database: Uint8Array.from(bytesDoBanco()), agora: AGORA });
    referencia = createEngine({ sqlJs, database: Uint8Array.from(bytesDoBanco()), agora: AGORA });
    db = abrirBanco(sqlJs, Uint8Array.from(bytesDoBanco()));
    t = criarTrabalho(motor, db);
  });
  afterAll(() => {
    motor.fechar();
    referencia.fechar();
    db.fechar();
  });

  it("answers exactly what calcularRegimeGeral answers for a parity fixture", () => {
    const texto = readFileSync(FIXTURE, 'utf8');
    const corpo = (JSON.parse(texto) as { request?: unknown }).request;
    const requisicao = corpo === undefined ? texto : JSON.stringify(corpo);
    const r = t.calcular(requisicao);
    expect(r.status).toBe(200);
    expect(r).toEqual(referencia.calcularRegimeGeral(requisicao));
  });

  it('searches each list on the date, linked codes first', () => {
    const ncm = t.buscar({ lista: 'ncm', consulta: 'arroz', data: '2027-03-01', ncm: null, nbs: null });
    expect(ncm.itens.length).toBeGreaterThan(0);
    expect(ncm.itens.every((i) => /arroz/i.test(i.descricao))).toBe(true);
    expect(t.buscar({ lista: 'nbs', consulta: '1150', data: '2027-03-01', ncm: null, nbs: null }).itens[0]?.codigo).toMatch(/^1150/);
    const comNbs = t.buscar({ lista: 'cClassTrib', consulta: '', data: '2027-03-01', ncm: null, nbs: '115022000' });
    const semNbs = t.buscar({ lista: 'cClassTrib', consulta: '', data: '2027-03-01', ncm: null, nbs: null });
    expect(comNbs.itens[0]?.codigo).not.toBe(semNbs.itens[0]?.codigo);
  });

  it('details chosen codes in the order asked, leaving unknown ones out', () => {
    expect(t.detalhar('2027-03-01', ['000001', '999999']).map((d) => d.codigo)).toEqual(['000001']);
  });
});
