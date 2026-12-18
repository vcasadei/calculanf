import { readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/** Response headers that carry data and are part of the reference. */
export const DATA_HEADERS = ['x-calc-app-version', 'x-calc-db-version', 'x-warning-dados-simulados'] as const;

/** A response of the official API stored as the expected result for one request. */
export interface Reference {
  /** Fixture path (regime-geral) or open-data query (dados-abertos). */
  request: string;
  /** The request body sent (regime-geral only), so a reference can be replayed without the fixtures. */
  input?: string;
  /** Upstream commit of the API that produced it. */
  upstreamCommit: string;
  status: number;
  headers: Partial<Record<(typeof DATA_HEADERS)[number], string>>;
  /** Parsed JSON body, or the raw text when the body is not JSON. */
  body: unknown;
  /**
   * Other bodies the API returned for the same input on other runs. Upstream processes
   * items and taxes in parallel, so an input with several errors may report any of them.
   */
  alternatives?: unknown[];
}

/**
 * Lists the JSON fixtures sent to `POST /regime-geral`: every `.json` under the
 * given roots, recursively, except folders named `xml`.
 * @param roots - Folders to search, e.g. upstream's `src/test/resources/entradas` and `tests/parity/fixtures`.
 * @returns Pairs of root and path relative to it, sorted, with `/` separators.
 */
export function listFixtures(roots: readonly string[]): { root: string; path: string }[] {
  const found: { root: string; path: string }[] = [];
  const walk = (root: string, dir: string): void => {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) {
        if (name !== 'xml') walk(root, full);
      } else if (name.endsWith('.json')) {
        found.push({ root, path: relative(root, full).split(sep).join('/') });
      }
    }
  };
  for (const root of roots) walk(root, root);
  return found;
}

/**
 * Expands the open-data query templates for each date.
 * @param consultas - Paths under `calculadora/dados-abertos`, optionally with `{data}`.
 * @param datas - ISO dates.
 * @returns The distinct queries, in order.
 */
export function expandQueries(consultas: readonly string[], datas: readonly string[]): string[] {
  const all = consultas.flatMap((c) => (c.includes('{data}') ? datas.map((d) => c.replaceAll('{data}', d)) : [c]));
  return [...new Set(all)];
}

/**
 * Turns an open-data query into a file name: `aliquota-uf?codigoUf=35&data=2027-03-01`
 * becomes `aliquota-uf__codigoUf=35__data=2027-03-01.json`.
 * @param query - Query path with parameters.
 * @returns A file name safe on every OS.
 */
export function queryFileName(query: string): string {
  return `${query.replace(/[/?&]/g, '__')}.json`;
}

/**
 * Builds a reference from a fetch response.
 * @param request - Fixture path or query.
 * @param upstreamCommit - Commit of the API.
 * @param response - The HTTP response.
 * @returns The reference, with the body parsed when it is JSON.
 */
export async function toReference(request: string, upstreamCommit: string, response: Response): Promise<Reference> {
  const text = await response.text();
  let body: unknown = text;
  try {
    body = JSON.parse(text);
  } catch {
    // Not JSON: keep the raw text, which is also compared.
  }
  const headers: Reference['headers'] = {};
  for (const name of DATA_HEADERS) {
    const value = response.headers.get(name);
    if (value !== null) headers[name] = value;
  }
  return { request, upstreamCommit, status: response.status, headers, body };
}

/** One violation, "[path: message] "; paths such as "itens[0].cst" contain brackets. */
const VIOLATION = /\[(?:[^\]]|\](?! ))*\] /g;
const VALIDATION_DETAIL = /^(Um ou mais campos são inválidos - )((?:\[(?:[^\]]|\](?! ))*\] )+)$/;

/**
 * Removes what legitimately varies between two runs of the official API on the same
 * input, so responses can be compared: the `timestamp` of error bodies, and the order of
 * Bean Validation violations in a validation `detail` (upstream collects them in a set).
 * @param body - A response body.
 * @returns A copy that is equal for equivalent responses.
 */
export function normalizeBody(body: unknown): unknown {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return body;
  const copy: Record<string, unknown> = { ...(body as Record<string, unknown>) };
  delete copy['timestamp'];
  const detail = copy['detail'];
  if (typeof detail === 'string') {
    const match = VALIDATION_DETAIL.exec(detail);
    if (match?.[1] !== undefined && match[2] !== undefined) {
      const violations = match[2].match(VIOLATION) ?? [];
      copy['detail'] = match[1] + [...violations].sort().join('');
    }
  }
  return copy;
}
