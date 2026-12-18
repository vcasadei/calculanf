import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { expandQueries, listFixtures, normalizeBody, queryFileName, toReference } from './references.ts';

const root = mkdtempSync(join(tmpdir(), 'refs-test-'));
afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('listFixtures', () => {
  it('lists every JSON fixture recursively, sorted, except the xml folder', () => {
    for (const dir of ['calculoscorretos/totais', 'validacoes', 'xml']) mkdirSync(join(root, dir), { recursive: true });
    writeFileSync(join(root, 'validacoes', 'b.json'), '{}');
    writeFileSync(join(root, 'calculoscorretos', 'totais', 'a.json'), '{}');
    writeFileSync(join(root, 'calculoscorretos', 'leiame.txt'), '');
    writeFileSync(join(root, 'xml', 'c.json'), '{}');
    expect(listFixtures([root]).map((f) => f.path)).toEqual(['calculoscorretos/totais/a.json', 'validacoes/b.json']);
  });
});

describe('open-data queries', () => {
  it('expands {data} for each date and keeps queries without it once', () => {
    expect(expandQueries(['ufs', 'aliquota-uniao?data={data}'], ['2026-01-01', '2027-03-01'])).toEqual([
      'ufs',
      'aliquota-uniao?data=2026-01-01',
      'aliquota-uniao?data=2027-03-01',
    ]);
  });

  it('turns a query into a safe file name', () => {
    expect(queryFileName('aliquota-uf?codigoUf=35&data=2027-03-01')).toBe('aliquota-uf__codigoUf=35__data=2027-03-01.json');
    expect(queryFileName('classificacoes-tributarias/cbs-ibs?data=2027-03-01')).toBe(
      'classificacoes-tributarias__cbs-ibs__data=2027-03-01.json',
    );
  });
});

describe('toReference', () => {
  it('keeps status, data headers and the parsed body', async () => {
    const response = new Response('{"objetos":[]}', {
      status: 200,
      headers: { 'X-CALC-DB-VERSION': 'V0074', 'X-CALC-APP-VERSION': '1.7.3', 'x-outro': 'ignorado' },
    });
    expect(await toReference('receita/a.json', 'abc', response)).toEqual({
      request: 'receita/a.json',
      upstreamCommit: 'abc',
      status: 200,
      headers: { 'x-calc-app-version': '1.7.3', 'x-calc-db-version': 'V0074' },
      body: { objetos: [] },
    });
  });

  it('keeps a non-JSON body as text', async () => {
    const reference = await toReference('q', 'abc', new Response('erro', { status: 500 }));
    expect(reference.body).toBe('erro');
  });
});

describe('normalizeBody', () => {
  it('drops the timestamp and sorts validation violations', () => {
    const a = { status: 400, timestamp: '2026-12-18T15:00:00Z', detail: 'Um ou mais campos são inválidos - [versao: x] [id: y] ' };
    const b = { status: 400, timestamp: '2026-12-18T15:00:01Z', detail: 'Um ou mais campos são inválidos - [id: y] [versao: x] ' };
    expect(normalizeBody(a)).toEqual(normalizeBody(b));
    expect(normalizeBody(a)).toEqual({ status: 400, detail: 'Um ou mais campos são inválidos - [id: y] [versao: x] ' });
  });

  it('leaves other bodies unchanged', () => {
    expect(normalizeBody({ detail: 'Classificação tributária não encontrada' })).toEqual({ detail: 'Classificação tributária não encontrada' });
    expect(normalizeBody([1, 2])).toEqual([1, 2]);
    expect(normalizeBody('texto')).toBe('texto');
  });
});
