/**
 * The official data never reaches some checks the engine ports from upstream (negative
 * rates, missing treatments, monophase groups on V0074...). These tests run the engine on
 * copies of the official database changed in memory, to show each check answers with the
 * upstream exception's status and problem type instead of failing in another way.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import initSqlJs, { type SqlJsStatic } from 'sql.js';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Reference } from '../../scripts/lib/references.ts';
import { bytesDoBanco, PASTA_REFERENCIAS, temBanco, temReferencias } from '../../tests/support/dados.ts';
import { createEngine, type RespostaCalculo } from './index.ts';

describe.skipIf(!temBanco || !temReferencias)('engine on changed copies of the official data', () => {
  let sqlJs: SqlJsStatic;
  let original: Uint8Array;
  let entrada: string;

  beforeAll(async () => {
    sqlJs = await initSqlJs();
    original = bytesDoBanco();
    const ref = JSON.parse(
      readFileSync(join(PASTA_REFERENCIAS, 'regime-geral', 'receita', 'calculoscorretos', 'Teste_000001_1.json'), 'utf8'),
    ) as Reference;
    entrada = ref.input ?? '';
  });

  /** Runs the 2026 single-item fixture (cClassTrib 000001, standard rate) on a changed copy. */
  function calcular(sql: string): RespostaCalculo {
    // sql.js writes changes back into the array it was given: always work on a copy.
    const db = new sqlJs.Database(Uint8Array.from(original));
    db.run('PRAGMA ignore_check_constraints = ON');
    db.run(sql);
    const bytes = db.export();
    db.close();
    const motor = createEngine({ sqlJs, database: bytes });
    const resposta = motor.calcularRegimeGeral(entrada);
    motor.fechar();
    return resposta;
  }

  const tipo = (r: RespostaCalculo) => String(r.body['type']).replace('http://localhost/errors/', '');
  const valor = (r: RespostaCalculo, caminho: string) =>
    caminho.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], r.body);
  const padrao = (v: string, forma: string) => `INSERT INTO ALIQUOTA_PADRAO VALUES (1, ${v}, NULL, NULL, 1, '${forma}', '2026-01-01', NULL)`;
  const tipoAliquota = (t: string) => `UPDATE CLASSIFICACAO_TRIBUTARIA SET CLTR_TIPO_ALIQUOTA = '${t}' WHERE CLTR_ID = 1`;

  it('leaves the original bytes untouched', () => {
    calcular('DELETE FROM UF');
    expect(calcular('SELECT 1').status).toBe(200);
  });

  describe('standard rate (AliquotaPadraoService and AliquotaResultadoDTO)', () => {
    it.each([
      ['a negative reference rate', 'UPDATE ALIQUOTA_REFERENCIA SET ALRE_VALOR = -1', 422, 'aliquota-negativa', 'Alíquota de referência não pode ter valor negativo'],
      ['a negative own rate', padrao('-1', 'SUBSTITUICAO'), 422, 'aliquota-negativa', 'Alíquota padrão não pode ter valor negativo'],
      ['a decrease below zero', padrao('5', 'DECRESCIMO'), 422, 'aliquota-negativa', 'Alíquota aplicável resultante não pode ter valor negativo'],
      ['an unknown way to apply the own rate', padrao('1.5', 'OUTRA'), 500, 'erro-de-sistema-nao-previsto', 'Forma de aplicação da alíquota própria não tratada'],
      ['no reference rate', 'DELETE FROM ALIQUOTA_REFERENCIA', 404, 'aliquota-nao-encontrada', 'Alíquota de referencia ou padrão não encontrada para o tributo com id 2, UF null, município null e data 2026-01-01'],
      ['two reference rates on the date', "INSERT INTO ALIQUOTA_REFERENCIA VALUES (9, 0.5, '2026-01-01', NULL, 2)", 500, 'erro-de-sistema-nao-previsto', 'Query did not return a unique result: 2 results were returned'],
    ])('answers %s', (_caso, sql, status, problema, detalhe) => {
      const r = calcular(sql);
      expect([r.status, tipo(r), r.body['detail']]).toEqual([status, problema, detalhe]);
    });

    it.each([
      ['SUBSTITUICAO', '1.50', '3.00'],
      ['ACRESCIMO', '1.10', '2.20'],
      ['DECRESCIMO', '0.70', '1.40'],
    ])('applies an own CBS rate of 0.2 or 1.5 by %s', (forma, pCBS, vCBS) => {
      const r = calcular(padrao(forma === 'SUBSTITUICAO' ? '1.5' : '0.2', forma));
      expect(r.status).toBe(200);
      expect(valor(r, 'objetos.0.tribCalc.IBSCBS.gIBSCBS.gCBS')).toEqual({ pCBS, vCBS });
    });
  });

  describe('rate types', () => {
    it.each([
      ['Uniforme setorial', 422, 'erro-generico-validacao', 'Alíquota uniforme setorial não encontrada em 2026-01-01'],
      ['Fixa', 422, 'erro-generico-validacao', 'Alíquota fixa não encontrada em 2026-01-01'],
      ['Nova', 422, 'tipo-aliquota-desconhecido', 'Tipo de alíquota (Nova) desconhecido para cClassTrib null e CST null'],
    ])('answers %s without a rate in the tables', (t, status, problema, detalhe) => {
      const r = calcular(tipoAliquota(t));
      expect([r.status, tipo(r), r.body['detail']]).toEqual([status, problema, detalhe]);
    });

    it('uses the reference rate for "Uniforme nacional (referência)", and fails without it', () => {
      const r = calcular(tipoAliquota('Uniforme nacional (referência)'));
      expect(valor(r, 'objetos.0.tribCalc.IBSCBS.gIBSCBS.gCBS')).toEqual({ pCBS: '0.90', vCBS: '1.80' });
      const sem = calcular(`${tipoAliquota('Uniforme nacional (referência)')}; DELETE FROM ALIQUOTA_REFERENCIA WHERE ALRE_TBTO_ID = 2`);
      expect([sem.status, tipo(sem), sem.body['detail']]).toEqual([
        404,
        'aliquota-referencia-nao-encontrada',
        'Alíquota de referência não encontrada para o tributo com id 2 e data 2026-01-01',
      ]);
    });
  });

  describe('treatment and legal basis', () => {
    it.each([
      ['no legal basis', 'DELETE FROM FUNDAMENTACAO_CLASSIFICACAO', 404, 'fundamentacao-nao-encontrada'],
      ['no treatment link', 'DELETE FROM TRATAMENTO_CLASSIFICACAO', 404, 'tratamento-classificacao-nao-encontrado'],
      ['a treatment with an adjustment', 'UPDATE TRATAMENTO_TRIBUTARIO SET TRTR_IN_POSSUI_AJUSTE = 1 WHERE TRTR_ID = 3', 422, 'erro-falta-implementacao'],
      ['a reduction without a percentage', 'UPDATE TRATAMENTO_TRIBUTARIO SET TRTR_IN_POSSUI_PERCENTUAL_REDUCAO = 1 WHERE TRTR_ID = 3; DELETE FROM PERCENTUAL_REDUCAO', 404, 'percentual-reducao-nao-encontrado'],
      ['an invalid formula', "UPDATE TRATAMENTO_TRIBUTARIO SET TRTR_EXPRESSAO_BASE_CALCULO = 'baseCalculoInformada +' WHERE TRTR_ID = 3", 500, 'erro-de-sistema-nao-previsto'],
    ])('answers %s', (_caso, sql, status, problema) => {
      const r = calcular(sql);
      expect([r.status, tipo(r)]).toEqual([status, problema]);
    });

    it('omits the IBS/CBS group when the CST has no such group', () => {
      const r = calcular("UPDATE SITUACAO_TRIBUTARIA SET SITR_IND_GIBSCBS = 0 WHERE SITR_CD = '000'");
      expect(r.status).toBe(200);
      expect(valor(r, 'objetos.0.tribCalc.IBSCBS.gIBSCBS')).toBeUndefined();
    });

    it('fills the deferral group from the deferral formulas', () => {
      const r = calcular(
        "UPDATE TRATAMENTO_TRIBUTARIO SET TRTR_EXPRESSAO_PERCENTUAL_DIFERIMENTO = '0.3', TRTR_EXPRESSAO_VALOR_DIFERIMENTO = 'tributoCalculado*percentualDiferimento' WHERE TRTR_ID = 3",
      );
      expect(valor(r, 'objetos.0.tribCalc.IBSCBS.gIBSCBS.gCBS')).toEqual({ pCBS: '0.90', gDif: { pDif: '30.00', vDif: '0.54' }, vCBS: '1.26' });
    });
  });

  describe('monophase (fuel) groups', () => {
    it('fills the standard, retention and previously retained groups for a monophase treatment', () => {
      const r = calcular(
        `${tipoAliquota('Uniforme setorial')}; UPDATE CLASSIFICACAO_TRIBUTARIA SET CLTR_IND_GMONOPADRAO = 1, CLTR_IND_GMONORET = 1, CLTR_IND_GMONORETEN = 1 WHERE CLTR_ID = 1;
         UPDATE TRATAMENTO_TRIBUTARIO SET TRTR_IN_POSSUI_MONOFASIA = 1, TRTR_EXPRESSAO_TRIBUTO_DEVIDO = 'tributoCalculado/2' WHERE TRTR_ID = 3`,
      );
      expect(r.status).toBe(200);
      expect(Object.keys(valor(r, 'objetos.0.tribCalc.IBSCBS.gIBSCBSMono') as object)).toEqual([
        'gMonoPadrao',
        'gMonoReten',
        'gMonoRet',
        'vTotIBSMonoItem',
        'vTotCBSMonoItem',
      ]);
    });

    it.each([
      ['a deferral group with nothing calculated', 'CLTR_IND_GMONOPADRAO = 1, CLTR_IND_GMONODIF = 1', 'Division undefined'],
      ['a retained group without the fuel variation', 'CLTR_IND_GMONOPADRAO = 1, CLTR_IND_GMONORET = 1', 'variacaoPontoPercentual'],
    ])('fails like upstream on %s', (_caso, flags, detalhe) => {
      const r = calcular(`UPDATE CLASSIFICACAO_TRIBUTARIA SET ${flags} WHERE CLTR_ID = 1`);
      expect([r.status, tipo(r), r.body['detail']]).toEqual([500, 'erro-de-sistema-nao-previsto', detalhe]);
    });
  });
});
