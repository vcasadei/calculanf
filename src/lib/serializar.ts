/**
 * Moves calculation results between the page and the Web Worker. Structured clone keeps plain
 * data only, so every BigDecimal is sent as its exact decimal text and rebuilt on arrival.
 */
import { Big, BigDecimal } from 'bigdecimal.js';

/** Marker of a BigDecimal sent as text. */
interface Decimal {
  $decimal: string;
}

/**
 * Turns a value into plain data: each BigDecimal becomes `{ $decimal: "…" }`.
 * @param v - Any result made of objects, arrays, strings, numbers, booleans, null and BigDecimal.
 * @returns A copy that structured clone can send.
 */
export function serializar(v: unknown): unknown {
  if (v instanceof BigDecimal) return { $decimal: v.toString() } satisfies Decimal;
  if (Array.isArray(v)) return v.map(serializar);
  if (typeof v === 'object' && v !== null) {
    const o: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) o[k] = serializar(x);
    return o;
  }
  return v;
}

/**
 * Rebuilds what {@link serializar} produced.
 * @param v - The received data.
 * @returns The value with every `{ $decimal }` back as a BigDecimal, with the same scale; the caller states its type.
 */
export function desserializar(v: unknown): unknown {
  return reviver(v);
}

function reviver(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(reviver);
  if (typeof v === 'object' && v !== null) {
    if ('$decimal' in v && typeof v.$decimal === 'string' && Object.keys(v).length === 1) return Big(v.$decimal);
    const o: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) o[k] = reviver(x);
    return o;
  }
  return v;
}
