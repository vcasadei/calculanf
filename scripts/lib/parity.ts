import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { normalizeBody, type Reference } from './references.ts';

/** Result of comparing one engine answer with its reference. */
export interface ParityResult {
  request: string;
  ok: boolean;
  /** First differing path, when not ok. */
  difference?: string;
}

/** Reads every regime-geral reference under `dir`. */
export function readReferences(dir: string): Reference[] {
  const out: Reference[] = [];
  const walk = (d: string): void => {
    for (const name of readdirSync(d).sort()) {
      const full = join(d, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (name.endsWith('.json')) out.push(JSON.parse(readFileSync(full, 'utf8')) as Reference);
    }
  };
  walk(dir);
  return out;
}

/**
 * Finds the first difference between two JSON values, comparing objects by keys in order
 * (the official API's property order is part of the contract).
 * @returns A path such as `objetos[0].tribCalc.IBSCBS.CST: "000" != "200"`, or null when equal.
 */
export function firstDifference(expected: unknown, actual: unknown, path = ''): string | null {
  if (Array.isArray(expected) && Array.isArray(actual)) {
    if (expected.length !== actual.length) return `${path}: length ${String(expected.length)} != ${String(actual.length)}`;
    for (let i = 0; i < expected.length; i++) {
      const d = firstDifference(expected[i], actual[i], `${path}[${String(i)}]`);
      if (d !== null) return d;
    }
    return null;
  }
  if (typeof expected === 'object' && expected !== null && typeof actual === 'object' && actual !== null && !Array.isArray(actual)) {
    const ek = Object.keys(expected);
    const ak = Object.keys(actual);
    for (const k of ek) {
      if (!(k in actual)) return `${path}.${k}: missing`;
      const d = firstDifference((expected as Record<string, unknown>)[k], (actual as Record<string, unknown>)[k], `${path}.${k}`);
      if (d !== null) return d;
    }
    for (const k of ak) if (!(k in expected)) return `${path}.${k}: unexpected ${JSON.stringify((actual as Record<string, unknown>)[k])}`;
    if (ek.join() !== ak.join()) return `${path}: key order ${ek.join()} != ${ak.join()}`;
    return null;
  }
  return Object.is(expected, actual) ? null : `${path}: ${JSON.stringify(expected)} != ${JSON.stringify(actual)}`;
}

/**
 * Compares an engine answer with a reference, accepting any of the reference's alternatives
 * and ignoring timestamps and the order of bean-validation violations.
 */
export function compareWithReference(
  reference: Reference,
  answer: { status: number; body: unknown; headers: Record<string, string> },
): ParityResult {
  if (answer.status !== reference.status) {
    return { request: reference.request, ok: false, difference: `status ${String(reference.status)} != ${String(answer.status)}: ${JSON.stringify(answer.body).slice(0, 300)}` };
  }
  const headerDiff = firstDifference(reference.headers, answer.headers, 'headers');
  const actual = normalizeBody(answer.body);
  let bodyDiff: string | null = null;
  for (const candidate of [reference.body, ...(reference.alternatives ?? [])]) {
    bodyDiff = firstDifference(normalizeBody(candidate), actual, 'body');
    if (bodyDiff === null) break;
  }
  const difference = headerDiff ?? bodyDiff;
  return difference === null ? { request: reference.request, ok: true } : { request: reference.request, ok: false, difference };
}

/** Path of a reference's request relative to its origin folder, with `/`. */
export function relativeRequest(root: string, full: string): string {
  return relative(root, full).split(sep).join('/');
}

/**
 * The request body of a regime-geral reference: its stored `input`, or, for references
 * generated before they carried it, the fixture file read from an upstream checkout.
 * @param reference - The reference.
 * @param upstream - Upstream checkout, used only when the reference has no input.
 * @throws Error when the reference has no input and no checkout is given.
 */
export function referenceInput(reference: Reference, upstream?: string): string {
  if (reference.input !== undefined) return reference.input;
  if (upstream === undefined) throw new Error(`A referência ${reference.request} não traz a entrada; informe o checkout da Receita.`);
  const [origin = '', ...rest] = reference.request.split('/');
  const root = origin === 'calculanf' ? join('tests', 'parity', 'fixtures') : join(upstream, 'src', 'test', 'resources', 'entradas');
  return readFileSync(join(root, ...rest), 'utf8');
}
