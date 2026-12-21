/**
 * JSON reading that keeps number literals as text, so a decimal such as `100.00` reaches
 * the calculation with its exact digits and scale, as Jackson gives them to BigDecimal.
 */

/** A JSON number literal, kept as written. */
export class NumeroJson {
  /** The literal as it appears in the JSON text, e.g. `100.00` or `1e3`. */
  readonly texto: string;
  constructor(texto: string) {
    this.texto = texto;
  }
  toString(): string {
    return this.texto;
  }
}

/** A parsed JSON value: numbers stay as {@link NumeroJson}. */
export type ValorJson = null | boolean | string | NumeroJson | ValorJson[] | { [chave: string]: ValorJson };

/** Raised for text that is not valid JSON. */
export class JsonInvalidoError extends Error {
  /** Zero-based offset of the problem in the text. */
  readonly posicao: number;
  constructor(mensagem: string, posicao: number) {
    super(mensagem);
    this.name = 'JsonInvalidoError';
    this.posicao = posicao;
  }
}

const ESCAPES: Record<string, string> = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' };
const NUMERO = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;

/**
 * Parses JSON text. Duplicate keys keep the last value, as Jackson does.
 * @param texto - The JSON document.
 * @returns The value, with numbers as {@link NumeroJson}.
 * @throws JsonInvalidoError when the text is not valid JSON.
 */
export function lerJson(texto: string): ValorJson {
  let i = 0;

  function espacos(): void {
    while (i < texto.length && ' \t\n\r'.includes(texto.charAt(i))) i++;
  }

  /** Jackson's "Unexpected character ('x' (code N))" prefix for the character at a position. */
  function inesperado(pos: number, esperado: string): never {
    const c = texto.charAt(pos);
    const codigo = c.charCodeAt(0);
    const descricao = codigo < 32 ? `(CTRL-CHAR, code ${String(codigo)})` : `'${c}' (code ${String(codigo)})`;
    i = pos;
    return erro(`Unexpected character (${descricao}): ${esperado}`);
  }

  /** Jackson's message for a word that is not true, false or null. */
  function tokenDesconhecido(): never {
    const palavra = /^[\p{L}\p{N}_$]+/u.exec(texto.slice(i))?.[0] ?? texto.charAt(i);
    return erro(`Unrecognized token '${palavra}': was expecting (JSON String, Number, Array, Object or token 'null', 'true' or 'false')`);
  }

  function erro(mensagem: string): never {
    throw new JsonInvalidoError(mensagem, i);
  }

  function valor(): ValorJson {
    espacos();
    const c = texto.charAt(i);
    if (c === '{') return objeto();
    if (c === '[') return lista();
    if (c === '"') return cadeia();
    if (c === '-' || (c >= '0' && c <= '9')) return numero();
    for (const [palavra, v] of [
      ['true', true],
      ['false', false],
      ['null', null],
    ] as const) {
      if (texto.startsWith(palavra, i)) {
        i += palavra.length;
        return v;
      }
    }
    if (c === '') return erro('Unexpected end-of-input');
    return /[\p{L}_$]/u.test(c) ? tokenDesconhecido() : inesperado(i, 'expected a value');
  }

  function numero(): NumeroJson {
    NUMERO.lastIndex = i;
    const m = NUMERO.exec(texto);
    if (m === null) return erro('Invalid numeric value');
    i += m[0].length;
    return new NumeroJson(m[0]);
  }

  function cadeia(): string {
    i++;
    let saida = '';
    for (;;) {
      if (i >= texto.length) erro('Unexpected end-of-input in string');
      const c = texto.charAt(i++);
      if (c === '"') return saida;
      if (c === '\\') {
        const e = texto.charAt(i++);
        if (e === 'u') {
          const hex = texto.slice(i, i + 4);
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) erro('Invalid unicode escape');
          saida += String.fromCharCode(parseInt(hex, 16));
          i += 4;
        } else {
          const traduzido = ESCAPES[e];
          if (traduzido === undefined) erro(`Unrecognized character escape '${e}'`);
          saida += traduzido;
        }
      } else if (c < ' ') {
        erro('Illegal unquoted character in string');
      } else {
        saida += c;
      }
    }
  }

  function lista(): ValorJson[] {
    i++;
    const itens: ValorJson[] = [];
    espacos();
    if (texto.charAt(i) === ']') {
      i++;
      return itens;
    }
    for (;;) {
      itens.push(valor());
      espacos();
      const c = texto.charAt(i++);
      if (c === ']') return itens;
      if (c !== ',') inesperado(i - 1, 'was expecting comma to separate Array entries');
    }
  }

  function objeto(): { [chave: string]: ValorJson } {
    i++;
    const obj: { [chave: string]: ValorJson } = {};
    espacos();
    if (texto.charAt(i) === '}') {
      i++;
      return obj;
    }
    for (;;) {
      espacos();
      if (texto.charAt(i) !== '"') inesperado(i, 'was expecting double-quote to start field name');
      const chave = cadeia();
      espacos();
      if (texto.charAt(i++) !== ':') inesperado(i - 1, 'was expecting a colon to separate field name and value');
      Object.defineProperty(obj, chave, { value: valor(), enumerable: true, writable: true, configurable: true });
      espacos();
      const c = texto.charAt(i++);
      if (c === '}') return obj;
      if (c !== ',') inesperado(i - 1, 'was expecting comma to separate Object entries');
    }
  }

  const resultado = valor();
  espacos();
  // Jackson 3 fails on trailing tokens; a word that is no token fails earlier, in the tokenizer.
  if (i < texto.length) {
    if (/[\p{L}_$]/u.test(texto.charAt(i)) && !/^(true|false|null)\b/.test(texto.slice(i))) tokenDesconhecido();
    erro('Trailing token');
  }
  return resultado;
}
