import { describe, expect, it } from 'vitest';
import { compareWithReference, firstDifference, referenceInput } from './parity.ts';
import type { Reference } from './references.ts';

const reference = (over: Partial<Reference> = {}): Reference => ({
  request: 'receita/x.json',
  upstreamCommit: 'abc',
  status: 200,
  headers: { 'x-calc-app-version': '1.7.3' },
  body: { a: '1', b: ['x', 'y'] },
  ...over,
});

describe('firstDifference', () => {
  it('compares keys in order, lengths, missing and extra keys', () => {
    expect(firstDifference({ a: 1, b: 2 }, { a: 1, b: 2 })).toBeNull();
    expect(firstDifference({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(': key order a,b != b,a');
    expect(firstDifference({ a: 1 }, {})).toBe('.a: missing');
    expect(firstDifference({}, { z: 'n' })).toBe('.z: unexpected "n"');
    expect(firstDifference([1, 2], [1])).toBe(': length 2 != 1');
    expect(firstDifference({ l: [1, { v: '1.0' }] }, { l: [1, { v: '1.00' }] })).toBe('.l[1].v: "1.0" != "1.00"');
    expect(firstDifference(null, {})).toBe(': null != {}');
  });
});

describe('compareWithReference', () => {
  const answer = { status: 200, body: { a: '1', b: ['x', 'y'] }, headers: { 'x-calc-app-version': '1.7.3' } };

  it('accepts an equal answer and any listed alternative', () => {
    expect(compareWithReference(reference(), answer)).toEqual({ request: 'receita/x.json', ok: true });
    const varying = reference({ body: { a: '2', b: [] }, alternatives: [{ a: '1', b: ['x', 'y'] }] });
    expect(compareWithReference(varying, answer).ok).toBe(true);
  });

  it('ignores timestamps and the order of validation violations', () => {
    const erro = (detail: string, timestamp: string) => ({ detail, status: 400, timestamp });
    const ref = reference({ status: 400, headers: {}, body: erro('Um ou mais campos são inválidos - [itens[0].cst: b] [uf: a] ', 't1') });
    const res = { status: 400, headers: {}, body: erro('Um ou mais campos são inválidos - [uf: a] [itens[0].cst: b] ', 't2') };
    expect(compareWithReference(ref, res).ok).toBe(true);
  });

  it('reports status, header and body differences', () => {
    expect(compareWithReference(reference({ status: 422 }), answer).difference).toMatch(/^status 422 != 200: /);
    expect(compareWithReference(reference(), { ...answer, headers: {} }).difference).toBe('headers.x-calc-app-version: missing');
    expect(compareWithReference(reference(), { ...answer, body: { a: '9', b: ['x', 'y'] } }).difference).toBe('body.a: "1" != "9"');
  });
});

describe('referenceInput', () => {
  it('uses the stored input, and needs a checkout otherwise', () => {
    expect(referenceInput(reference({ input: '{"id":"1"}' }))).toBe('{"id":"1"}');
    expect(() => referenceInput(reference())).toThrow('A referência receita/x.json não traz a entrada; informe o checkout da Receita.');
  });
});
