import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { abrirBancoDeTeste, temBanco } from '../../tests/support/dados.ts';
import type { BancoDados } from '../data/db.ts';
import { listarClassificacoesDoNcm } from '../data/lookups/codigos.ts';
import { codigosDoItem, dataDaOperacao, listasDaData } from './consultas.ts';

describe('date of the operation', () => {
  it('takes the day of dhFatoGerador', () => {
    expect(dataDaOperacao('2027-03-01T10:00:00-03:00')).toBe('2027-03-01');
    expect(dataDaOperacao('01/03/2027')).toBeNull();
    expect(dataDaOperacao(undefined)).toBeNull();
  });
});

describe.skipIf(!temBanco)('lists of a date for the screen', () => {
  let db: BancoDados;
  beforeAll(async () => {
    db = await abrirBancoDeTeste();
  });
  afterAll(() => {
    db.fechar();
  });

  it('gives each cClassTrib its CST, reductions and legal basis', () => {
    const l = listasDaData(db, '2027-03-01');
    expect(l.ncms.length).toBeGreaterThan(1000);
    expect(l.nbs.length).toBeGreaterThan(100);
    const integral = l.classificacoes.find((c) => c.codigo === '000001');
    expect(integral).toMatchObject({ cst: '000' });
    expect(integral?.reducaoCbs).toBeUndefined();
    const reduzida = l.classificacoes.find((c) => c.reducaoCbs !== undefined);
    expect(reduzida?.cst).toMatch(/^\d{3}$/);
    expect(l.classificacoes.some((c) => c.basesLegais.some((b) => b.referenciaNormativa !== undefined))).toBe(true);
    expect(l.classificacoes.every((c) => c.cst !== '')).toBe(true);
  });

  it('links the codes of an NCM and of an NBS, and nothing for an incomplete code', () => {
    const ncm = db.selecionarUm("select NCM_CD as c from NCM where length(NCM_CD) = 8 and NCM_CD like '1006%' limit 1");
    const codigoNcm = String(ncm?.['c']);
    expect(codigosDoItem(db, '2027-03-01', codigoNcm, null)).toEqual(listarClassificacoesDoNcm(db, codigoNcm, '2027-03-01'));
    expect(codigosDoItem(db, '2027-03-01', null, '115022000').length).toBeGreaterThan(0);
    expect(codigosDoItem(db, '2027-03-01', '1006', '1150')).toEqual([]);
  });
});
