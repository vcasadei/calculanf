/**
 * The operation on the screen, kept as the official request itself (`OperacaoInput`): a JSON
 * tree whose numbers stay as written ({@link NumeroJson}), so export, import and the engine call
 * see exactly what the visitor typed, including fields the screen does not show.
 */
import { NumeroJson, type ValorJson } from '../engine/json.ts';

/** A JSON object of the request. */
export type ObjetoJson = { [chave: string]: ValorJson };

/** A path into the request, such as `['itens', 0, 'cClassTrib']`. */
export type Caminho = readonly (string | number)[];

/** How a typed value is written into the request. */
export type TipoCampo = 'texto' | 'numero';

/** Identifier and version the screen puts in a new request (both are required by the API). */
export const ID_PADRAO = 'calculanf-itens';
/** See {@link ID_PADRAO}. */
export const VERSAO_PADRAO = '1.0.0';

/**
 * Copies a JSON tree, keeping number literals as {@link NumeroJson}.
 * @param v - Any value of the request.
 * @returns An independent copy.
 */
export function copiar<T extends ValorJson>(v: T): T {
  if (v === null || typeof v !== 'object' || v instanceof NumeroJson) return v;
  if (Array.isArray(v)) return v.map((x) => copiar(x)) as T;
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copiar(x)])) as T;
}

/**
 * A new operation with one empty item.
 * @param dhFatoGerador - Date and time of the taxable event, `YYYY-MM-DDTHH:mm:ss-03:00`.
 * @returns The request.
 */
export function novaOperacao(dhFatoGerador: string): ObjetoJson {
  return { id: ID_PADRAO, versao: VERSAO_PADRAO, dhFatoGerador, itens: [novoItem(1)] };
}

function novoItem(numero: number): ObjetoJson {
  return { numero: new NumeroJson(String(numero)) };
}

/**
 * The items of the request (an empty list when there are none or the field is not a list).
 * @param op - The request.
 * @returns The item objects, in order.
 */
export function itensDe(op: ObjetoJson): ObjetoJson[] {
  const itens = op['itens'];
  return Array.isArray(itens) ? itens.filter((i): i is ObjetoJson => i !== null && typeof i === 'object' && !Array.isArray(i) && !(i instanceof NumeroJson)) : [];
}

function proximoNumero(op: ObjetoJson): number {
  return itensDe(op).reduce((m, i) => {
    const n = i['numero'];
    const v = n instanceof NumeroJson && /^\d+$/.test(n.texto) ? Number.parseInt(n.texto, 10) : 0;
    return v > m ? v : m;
  }, 0) + 1;
}

/**
 * Adds an empty item with the next number.
 * @param op - The request.
 * @returns A new request.
 */
export function adicionarItem(op: ObjetoJson): ObjetoJson {
  return { ...copiar(op), itens: [...itensDe(copiar(op)), novoItem(proximoNumero(op))] };
}

/**
 * Duplicates an item, giving the copy the next number and placing it right after the original.
 * @param op - The request.
 * @param indice - Position of the item.
 * @returns A new request.
 */
export function duplicarItem(op: ObjetoJson, indice: number): ObjetoJson {
  const itens = itensDe(copiar(op));
  const original = itens[indice];
  if (original === undefined) return copiar(op);
  const copia = { ...copiar(original), numero: new NumeroJson(String(proximoNumero(op))) };
  return { ...copiar(op), itens: [...itens.slice(0, indice + 1), copia, ...itens.slice(indice + 1)] };
}

/**
 * Removes an item. The other items keep their numbers.
 * @param op - The request.
 * @param indice - Position of the item.
 * @returns A new request.
 */
export function removerItem(op: ObjetoJson, indice: number): ObjetoJson {
  return { ...copiar(op), itens: itensDe(copiar(op)).filter((_, i) => i !== indice) };
}

/**
 * Turns what the visitor typed into a request value. Numbers accept the Brazilian form
 * (`1.234,56`) and the API's (`1234.56`); anything else is kept as text, so the engine answers
 * with the official error for that field.
 * @param digitado - The typed text.
 * @param tipo - How the field is written.
 * @returns The value, or null when the field was cleared.
 */
export function valorDigitado(digitado: string, tipo: TipoCampo): ValorJson {
  const t = digitado.trim();
  if (t === '') return null;
  if (tipo === 'texto') return t;
  const normal = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t;
  return /^-?\d+(\.\d+)?$/.test(normal) ? new NumeroJson(normal) : t;
}

/**
 * Sets a field of the request, creating the objects on the way; a null value removes the field.
 * @param op - The request.
 * @param caminho - Where, such as `['itens', 0, 'baseCalculo']`.
 * @param valor - The new value.
 * @returns A new request.
 */
export function definirCampo(op: ObjetoJson, caminho: Caminho, valor: ValorJson): ObjetoJson {
  const raiz = copiar(op);
  let atual: ValorJson = raiz;
  for (let i = 0; i < caminho.length - 1; i++) {
    const chave = caminho[i] as string | number;
    const proxima = caminho[i + 1];
    const alvo = atual as Record<string | number, ValorJson>;
    const filho = alvo[chave];
    if (filho === null || filho === undefined || typeof filho !== 'object' || filho instanceof NumeroJson) {
      alvo[chave] = typeof proxima === 'number' ? [] : {};
    }
    atual = alvo[chave] as ValorJson;
  }
  const ultima = caminho[caminho.length - 1] as string | number;
  const alvo = atual as Record<string | number, ValorJson>;
  if (valor === null) {
    if (Array.isArray(alvo)) alvo[ultima as number] = null;
    else Reflect.deleteProperty(alvo, ultima);
  } else {
    alvo[ultima] = valor;
  }
  return raiz;
}

/**
 * Reads a field of the request as the screen shows it.
 * @param op - The request.
 * @param caminho - Where.
 * @returns The text of a string or number; empty when absent or not a scalar.
 */
export function lerCampo(op: ObjetoJson, caminho: Caminho): string {
  let atual: ValorJson | undefined = op;
  for (const chave of caminho) {
    if (atual === null || atual === undefined || typeof atual !== 'object' || atual instanceof NumeroJson) return '';
    atual = (atual as Record<string | number, ValorJson | undefined>)[chave];
  }
  if (atual instanceof NumeroJson) return atual.texto;
  return typeof atual === 'string' ? atual : '';
}

/**
 * Writes the request as JSON text, numbers exactly as kept.
 * @param v - The request or any part of it.
 * @param recuo - Indentation for files; none for the engine call and the link.
 * @returns JSON text.
 */
export function paraTexto(v: ValorJson, recuo = ''): string {
  const escrever = (x: ValorJson, nivel: string): string => {
    if (x === null) return 'null';
    if (x instanceof NumeroJson) return x.texto;
    if (typeof x === 'string' || typeof x === 'boolean') return JSON.stringify(x);
    const dentro = nivel + recuo;
    const quebra = recuo === '' ? '' : '\n';
    const sep = recuo === '' ? ':' : ': ';
    if (Array.isArray(x)) {
      if (x.length === 0) return '[]';
      return `[${quebra}${x.map((y) => dentro + escrever(y, dentro)).join(`,${quebra}`)}${quebra}${nivel}]`;
    }
    const entradas = Object.entries(x);
    if (entradas.length === 0) return '{}';
    return `{${quebra}${entradas.map(([k, y]) => `${dentro}${JSON.stringify(k)}${sep}${escrever(y, dentro)}`).join(`,${quebra}`)}${quebra}${nivel}}`;
  };
  return escrever(v, '');
}
