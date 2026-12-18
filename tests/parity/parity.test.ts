/**
 * Parity gate: the engine must answer every reference of the official API with the same
 * status, data headers and body (as ordered JSON), ignoring only the `timestamp` of error
 * bodies and the order of Bean Validation violations, which vary between runs upstream.
 * References come from the data release (`npm run data:fetch`) or `CALCULANF_REFERENCES`.
 */
import { join } from 'node:path';
import initSqlJs from 'sql.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { compareWithReference, readReferences, referenceInput } from '../../scripts/lib/parity.ts';
import type { Reference } from '../../scripts/lib/references.ts';
import { createEngine, type Engine } from '../../src/engine/index.ts';
import { bytesDoBanco, PASTA_REFERENCIAS, temBanco, temReferencias } from '../support/dados.ts';

const references: Reference[] = temReferencias ? readReferences(join(PASTA_REFERENCIAS, 'regime-geral')) : [];

describe.skipIf(!temBanco || !temReferencias)('parity with the official API', () => {
  let engine: Engine;
  beforeAll(async () => {
    engine = createEngine({ sqlJs: await initSqlJs(), database: bytesDoBanco() });
  });
  afterAll(() => {
    engine.fechar();
  });

  it('has references to check', () => {
    expect(references.length).toBeGreaterThan(100);
    for (const r of references) expect(r.input, r.request).toBeTypeOf('string');
  });

  it.each(references.map((r) => [r.request, r] as const))('%s', (_request, reference) => {
    const result = compareWithReference(reference, engine.calcularRegimeGeral(referenceInput(reference)));
    expect(result.difference, `${reference.request}: ${result.difference ?? ''}`).toBeUndefined();
    expect(result.ok).toBe(true);
  });

  describe('Any difference blocks the build', () => {
    const multiItem = references.find((r) => r.request.endsWith('Teste_Varios_Itens.json'));

    it('fails a reference altered in one field, naming the fixture, path and both values', () => {
      expect(multiItem).toBeDefined();
      if (multiItem === undefined) return;
      const altered = structuredClone(multiItem);
      const body = altered.body as { objetos: { tribCalc: { IBSCBS: { gIBSCBS: { gCBS: { vCBS: string } } } } }[] };
      const original = body.objetos[0]?.tribCalc.IBSCBS.gIBSCBS.gCBS.vCBS ?? '';
      const target = body.objetos[0]?.tribCalc.IBSCBS.gIBSCBS.gCBS;
      if (target !== undefined) target.vCBS = '999.99';
      const result = compareWithReference(altered, engine.calcularRegimeGeral(referenceInput(altered)));
      expect(result).toEqual({
        request: 'receita/calculoscorretos/varios_itens/Teste_Varios_Itens.json',
        ok: false,
        difference: `body.objetos[0].tribCalc.IBSCBS.gIBSCBS.gCBS.vCBS: "999.99" != "${original}"`,
      });
    });

    it('fails on a different data header or status', () => {
      if (multiItem === undefined) return;
      const header = { ...multiItem, headers: { ...multiItem.headers, 'x-calc-db-version': 'V0000' } };
      expect(compareWithReference(header, engine.calcularRegimeGeral(referenceInput(header))).difference).toMatch(
        /^headers\.x-calc-db-version: "V0000" != "V\d+"$/,
      );
      const status = { ...multiItem, status: 422 };
      expect(compareWithReference(status, engine.calcularRegimeGeral(referenceInput(status))).difference).toMatch(/^status 422 != 200/);
    });
  });
});
