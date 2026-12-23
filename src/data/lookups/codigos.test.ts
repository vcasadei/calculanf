import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { abrirBancoDeTeste, PASTA_REFERENCIAS, referenciaDadosAbertos, temBanco, temReferencias } from '../../../tests/support/dados.ts';
import type { BancoDados } from '../db.ts';
import {
  listarClassificacoesCbsIbs,
  listarClassificacoesDaNbs,
  listarClassificacoesDoNcm,
  listarCstsCbsIbs,
  listarFundamentacoesLegais,
  listarNbs,
  listarNcmsVigentes,
} from './codigos.ts';

const DATAS = ['2026-01-01', '2027-03-01', '2029-06-15', '2033-01-01'];
/** References recorded by the CI `references` job; new queries only have them after a push. */
const temArquivo = (arquivo: string): boolean => existsSync(join(PASTA_REFERENCIAS, 'dados-abertos', arquivo));

describe.skipIf(!temBanco || !temReferencias)('official code lists (parity with the open-data endpoints)', () => {
  let db: BancoDados;
  beforeAll(async () => {
    db = await abrirBancoDeTeste();
  });
  afterAll(() => {
    db.fechar();
  });

  describe.each(DATAS)('on %s', (data) => {
    it('lists the CBS/IBS classifications as the API does', () => {
      expect(listarClassificacoesCbsIbs(db, data)).toEqual(referenciaDadosAbertos(`classificacoes-tributarias__cbs-ibs__data=${data}.json`).body);
    });

    it('lists the CBS/IBS CSTs with their classifications as the API does', () => {
      expect(listarCstsCbsIbs(db, data)).toEqual(referenciaDadosAbertos(`situacoes-tributarias__cbs-ibs__data=${data}.json`).body);
    });

    it('lists the legal bases as the API does', () => {
      expect(listarFundamentacoesLegais(db, data)).toEqual(referenciaDadosAbertos(`fundamentacoes-legais__data=${data}.json`).body);
    });

    it.skipIf(!temArquivo(`ncm__vigentes__data=${data}.json`))('lists the valid NCM codes as the API does', () => {
      expect(listarNcmsVigentes(db, data)).toEqual(referenciaDadosAbertos(`ncm__vigentes__data=${data}.json`).body);
    });

    it.skipIf(!temArquivo(`nbs__lista__data=${data}.json`))('lists the valid NBS codes as the API does', () => {
      expect(listarNbs(db, data)).toEqual(referenciaDadosAbertos(`nbs__lista__data=${data}.json`).body);
    });

    it.skipIf(!temArquivo(`classificacoes-tributarias__nbs__nbs=115022000__data=${data}.json`))('lists the classifications of an NBS as the API does', () => {
      const ref = referenciaDadosAbertos(`classificacoes-tributarias__nbs__nbs=115022000__data=${data}.json`);
      expect(listarClassificacoesDaNbs(db, '115022000', data)).toEqual(ref.status === 200 ? ref.body : null);
    });
  });

  it('finds one classification by code, and none for an unknown code', () => {
    expect(listarClassificacoesCbsIbs(db, '2027-03-01', '000001').map((c) => c.codigo)).toEqual(['000001']);
    expect(listarClassificacoesCbsIbs(db, '2027-03-01', '999999')).toEqual([]);
  });

  it('answers null for an NBS that is not valid on the date', () => {
    expect(listarClassificacoesDaNbs(db, '000000000', '2027-03-01')).toBeNull();
  });

  it('lists only 8-digit NCM and 9-digit NBS codes, ordered', () => {
    const ncms = listarNcmsVigentes(db, '2027-03-01');
    const nbs = listarNbs(db, '2027-03-01');
    expect(ncms.length).toBeGreaterThan(10_000);
    expect(ncms.every((n) => n.ncm.length === 8)).toBe(true);
    expect(nbs.every((n) => n.codigo.length === 9)).toBe(true);
    expect(ncms.map((n) => n.ncm)).toEqual([...ncms.map((n) => n.ncm)].sort());
  });

  it('links an NCM to the classifications of its prefixes', () => {
    const linha = db.selecionarUm('SELECT NCMA_NCM_CD AS c FROM NCM_APLICAVEL WHERE LENGTH(NCMA_NCM_CD) < 8 LIMIT 1');
    const prefixo = String(linha?.['c'] ?? '');
    const ncm = listarNcmsVigentes(db, '2027-03-01').find((n) => n.ncm.startsWith(prefixo))?.ncm ?? '';
    expect(listarClassificacoesDoNcm(db, ncm, '2027-03-01').length).toBeGreaterThan(0);
    expect(listarClassificacoesDoNcm(db, '00000000', '2027-03-01')).toEqual([]);
  });
});
