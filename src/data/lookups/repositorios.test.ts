import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { abrirBancoDeTeste, referenciaDadosAbertos, temBanco, temReferencias } from '../../../tests/support/dados.ts';
import type { BancoDados, Linha } from '../db.ts';
import * as repo from './repositorios.ts';

const CBS = 2;
const IBS_UF = 3;
const IBS_MUN = 4;
const IS = 1;
const DATAS = ['2026-01-01', '2027-03-01', '2029-06-15', '2033-01-01'] as const;

interface ClassificacaoAberta {
  codigo: string;
  percentualReducaoCbs: number;
  percentualReducaoIbsUf: number;
  percentualReducaoIbsMun: number;
  tiposDfeClassificacao: { sigla: string; tipo: number }[];
}

/** A fake database that returns fixed rows, for the single-result rule. */
function bancoFixo(linhas: Linha[]): BancoDados {
  return { selecionar: () => linhas, selecionarUm: () => linhas[0] ?? null, fechar: () => undefined };
}

describe('unique-result rule', () => {
  it('fails like Hibernate when a single-result query returns more than one row', () => {
    const db = bancoFixo([{ valor: '1' }, { valor: '2' }]);
    expect(() => repo.buscarAliquotaReferencia(db, CBS, '2026-01-01')).toThrow(repo.ResultadoNaoUnicoError);
    expect(() => repo.buscarAliquotaReferencia(db, CBS, '2026-01-01')).toThrow(
      'Query did not return a unique result: 2 results were returned',
    );
  });

  it('reads a missing row as not found', () => {
    expect(repo.buscarAliquotaReferencia(bancoFixo([]), CBS, '2026-01-01')).toBeNull();
    expect(repo.validarMunicipio(bancoFixo([]), 1, 'SP')).toBe(1);
  });
});

describe.skipIf(!temBanco || !temReferencias)('lookups on the official database', () => {
  let db: BancoDados;
  let codigos: string[];

  beforeAll(async () => {
    db = await abrirBancoDeTeste();
    codigos = db.selecionar('SELECT DISTINCT CLTR_CD AS c FROM CLASSIFICACAO_TRIBUTARIA ORDER BY 1').map((l) => String(l['c']));
  });
  afterAll(() => {
    db.fechar();
  });

  describe('cClassTrib valid on a date', () => {
    it.each(DATAS)('the CBS/IBS classifications valid on %s are exactly those of the open data', (data) => {
      const esperado = referenciaDadosAbertos<ClassificacaoAberta[]>(`classificacoes-tributarias__cbs-ibs__data=${data}.json`).body;
      const encontrados = codigos.filter((c) => repo.buscarClassificacaoTributaria(db, c, CBS, data) !== null);
      expect(encontrados).toEqual(esperado.map((c) => c.codigo).sort());
    });

    it.each(DATAS)('the IS classifications valid on %s are exactly those of the open data', (data) => {
      const esperado = referenciaDadosAbertos<ClassificacaoAberta[]>(`classificacoes-tributarias__imposto-seletivo__data=${data}.json`).body;
      const encontrados = codigos.filter((c) => repo.buscarClassificacaoTributaria(db, c, IS, data) !== null);
      expect(encontrados).toEqual(esperado.map((c) => c.codigo).sort());
    });

    it('returns the reduction percentages and document types of the open data on 2027-03-01', () => {
      const data = '2027-03-01';
      const esperado = referenciaDadosAbertos<ClassificacaoAberta[]>(`classificacoes-tributarias__cbs-ibs__data=${data}.json`).body;
      for (const c of esperado) {
        const cl = repo.buscarClassificacaoTributaria(db, c.codigo, CBS, data);
        expect(cl, c.codigo).not.toBeNull();
        if (cl === null) continue;
        const reducao = (tributo: number) => repo.buscarPercentualReducao(db, cl.id, tributo, data)?.toPlainString() ?? '0';
        expect([reducao(CBS), reducao(IBS_UF), reducao(IBS_MUN)].map(Number), c.codigo).toEqual([
          c.percentualReducaoCbs,
          c.percentualReducaoIbsUf,
          c.percentualReducaoIbsMun,
        ]);
        expect(repo.buscarTiposDfeDaClassificacao(db, cl.id, data).map((t) => t.sigla).sort(), c.codigo).toEqual(
          c.tiposDfeClassificacao.map((t) => t.sigla).sort(),
        );
      }
    });

    it('does not find a classification on a date before it exists', () => {
      expect(repo.buscarClassificacaoTributaria(db, '000001', CBS, '2020-01-01')).toBeNull();
      expect(repo.buscarClassificacaoTributaria(db, '999999', CBS, '2027-03-01')).toBeNull();
    });

    it('reads the calculation flags of a classification', () => {
      const cl = repo.buscarClassificacaoTributaria(db, '000001', CBS, '2027-03-01');
      expect(cl).toMatchObject({ codigo: '000001', cst: '000' });
      const calculo = repo.buscarClassificacaoTributariaCalculo(db, cl?.id ?? -1);
      expect(calculo).toMatchObject({ codigo: '000001', tipoAliquota: 'Padrão', inGrupoReducao: false });
      expect(repo.buscarClassificacaoTributariaCalculo(db, -1)).toBeNull();
    });
  });

  describe('Date with no valid record', () => {
    it('finds the reference rates the open data reports on 2026-01-01', () => {
      const casos = [
        [CBS, null, null, 'aliquota-uniao__data=2026-01-01.json'],
        [IBS_UF, 35, null, 'aliquota-uf__codigoUf=35__data=2026-01-01.json'],
        [IBS_MUN, null, 3550308, 'aliquota-municipio__codigoMunicipio=3550308__data=2026-01-01.json'],
      ] as const;
      for (const [tributo, uf, municipio, arquivo] of casos) {
        const esperado = referenciaDadosAbertos<{ aliquotaReferencia: number }>(arquivo).body.aliquotaReferencia;
        const linha = repo.buscarAliquotaPadrao(db, tributo, uf, municipio, '2026-01-01');
        expect(Number(linha?.valorReferencia?.toPlainString()), arquivo).toBe(esperado);
      }
    });

    it.each(DATAS.slice(1))('returns an explicit not found for the União rate on %s, where the open data answers 404', (data) => {
      expect(referenciaDadosAbertos(`aliquota-uniao__data=${data}.json`).status).toBe(404);
      expect(repo.buscarAliquotaPadrao(db, CBS, null, null, data)).toBeNull();
      expect(repo.buscarAliquotaReferencia(db, CBS, data)).toBeNull();
    });

    it('returns not found before any rate exists', () => {
      expect(repo.buscarAliquotaReferencia(db, CBS, '1990-01-01')).toBeNull();
      expect(repo.buscarValorRedutorCompraGov(db, '1990-01-01')).toBeNull();
      expect(repo.buscarPercentualTransferenciaCbs(db, '1990-01-01')).toBeNull();
    });
  });

  describe('UF, município and document type', () => {
    it('knows every UF of the open data', () => {
      const ufs = referenciaDadosAbertos<{ codigo: number; sigla: string }[]>('ufs.json').body;
      for (const uf of ufs) {
        expect(repo.existeUf(db, uf.sigla.toLowerCase()), uf.sigla).toBe(true);
        expect(repo.consultarUfPorSigla(db, uf.sigla), uf.sigla).toBe(uf.codigo);
      }
      expect(repo.existeUf(db, 'XX')).toBe(false);
      expect(repo.consultarUfPorSigla(db, 'XX')).toBeNull();
    });

    it('validates a município against its UF', () => {
      expect(repo.buscarSiglaUfDoMunicipio(db, 3550308)).toEqual({ encontrado: true, siglaUf: 'SP' });
      expect(repo.buscarSiglaUfDoMunicipio(db, 1)).toEqual({ encontrado: false, siglaUf: null });
      expect(repo.validarMunicipio(db, 3550308, 'SP')).toBe(0);
      expect(repo.validarMunicipio(db, 3550308, 'RJ')).toBe(2);
      expect(repo.validarMunicipio(db, 1, 'SP')).toBe(1);
    });

    it('reads the NF-e document type', () => {
      expect(repo.buscarTipoDfePorTipo(db, 55, '2027-03-01')).toMatchObject({ tipo: 55, sigla: 'NF-e' });
      expect(repo.buscarTipoDfePorTipo(db, 1, '2027-03-01')).toBeNull();
    });

    it('reads CST codes by tax', () => {
      expect(repo.existeCst(db, '000', CBS, '2027-03-01')).toBe(true);
      expect(repo.existeCst(db, '999', CBS, '2027-03-01')).toBe(false);
      expect(repo.consultarSituacaoTributariaPorCodigo(db, '000', CBS, '2027-03-01')).toMatchObject({ codigo: '000' });
      expect(repo.consultarSituacaoTributariaPorCodigo(db, '999', CBS, '2027-03-01')).toBeNull();
    });
  });

  describe('NCM and NBS', () => {
    it.each(DATAS)('matches the open data for NCM 22030000 (beer) on %s', (data) => {
      const esperado = referenciaDadosAbertos<{ temAliquotaAdValorem: boolean; temAliquotaAdRem: boolean }>(
        `ncm__ncm=22030000__data=${data}.json`,
      ).body;
      expect(repo.existeNcm(db, '22030000', data)).toBe(true);
      expect(repo.existeNcmAdValorem(db, '22030000', IS, data)).toBe(esperado.temAliquotaAdValorem);
      expect(repo.buscarAliquotaAdRemProduto(db, '22030000', IS, data) !== null).toBe(esperado.temAliquotaAdRem);
    });

    it.each(DATAS)('matches the open data for NBS 115022000 (software) on %s', (data) => {
      const esperado = referenciaDadosAbertos<{ temAliquotaAdValorem: boolean }>(`nbs__nbs=115022000__data=${data}.json`).body;
      expect(repo.existeNbs(db, '115022000', data)).toBe(true);
      expect(repo.existeNbsAdValorem(db, '115022000', IS, data)).toBe(esperado.temAliquotaAdValorem);
    });

    it('does not find unknown codes', () => {
      expect(repo.existeNcm(db, '00000000', '2027-03-01')).toBe(false);
      expect(repo.existeNbs(db, '000000000', '2027-03-01')).toBe(false);
    });
  });

  it('reads the database version recorded at build time', () => {
    const versao = JSON.parse(readFileSync('data/version.json', 'utf8')) as { versaoBaseDado: string };
    expect(repo.buscarUltimaVersaoBaseDados(db)).toBe(versao.versaoBaseDado);
  });
});
