import { Big, type BigDecimal } from 'bigdecimal.js';
import { type Token } from './texto.ts';

/** An amount or a percentage found in the sentence, with the span it covers in the original. */
export interface Valor {
  tipo: 'dinheiro' | 'percentual';
  valor: BigDecimal;
  inicio: number;
  fim: number;
}

/**
 * Multiplier words and their factors.
 */
const MULTIPLIERS: Record<string, number> = {
  mil: 1000,
  k: 1000,
  milhao: 1000000,
  milhoes: 1000000,
  mi: 1000000,
  mm: 1000000,
};

/**
 * Word-to-value mapping for Portuguese number words.
 */
const WORD_VALUES: Record<string, number> = {
  zero: 0,
  um: 1,
  uma: 1,
  dois: 2,
  duas: 2,
  tres: 3,
  quatro: 4,
  cinco: 5,
  seis: 6,
  sete: 7,
  oito: 8,
  nove: 9,
  dez: 10,
  onze: 11,
  doze: 12,
  treze: 13,
  quatorze: 14,
  quinze: 15,
  dezesseis: 16,
  dezessete: 17,
  dezoito: 18,
  dezenove: 19,
  vinte: 20,
  trinta: 30,
  quarenta: 40,
  cinquenta: 50,
  sessenta: 60,
  setenta: 70,
  oitenta: 80,
  noventa: 90,
  cem: 100,
  cento: 100,
  duzentos: 200,
  duzentas: 200,
  trezentos: 300,
  trezentas: 300,
  quatrocentos: 400,
  quatrocentas: 400,
  quinhentos: 500,
  quinhentas: 500,
  seiscentos: 600,
  seiscentas: 600,
  setecentos: 700,
  setecentas: 700,
  oitocentos: 800,
  oitocentas: 800,
  novecentos: 900,
  novecentas: 900,
  mil: 1000,
  milhão: 1000000,
};

/**
 * Parses a digit-based number string into a BigDecimal.
 * @param texto - The number string (e.g. "20.000,50" or "1,2").
 * @returns The parsed value, or null if invalid.
 */
function parseNumber(texto: string): BigDecimal | null {
  if (!texto || !/^\d/.test(texto)) return null;

  let result = '';
  let i = 0;
  let hasDecimal = false;

  while (i < texto.length) {
    const c = texto.at(i);
    if (c === undefined) break;

    if (c >= '0' && c <= '9') {
      result += c;
      i++;
    } else if (c === ',') {
      if (hasDecimal) return null; // Multiple commas
      hasDecimal = true;
      result += '.';
      i++;
    } else if (c === '.') {
      // Count digits after this dot
      let j = i + 1;
      while (j < texto.length) {
        const ch = texto.at(j);
        if (ch === undefined || ch < '0' || ch > '9') break;
        j++;
      }
      const digitCount = j - i - 1;

      // Thousands separator: exactly 3 digits after dot
      if (digitCount === 3) {
        i++; // skip just the dot; digits consumed next iteration
      } else {
        // Decimal point (1-2 digits after dot): keep it
        result += '.';
        result += texto.slice(i + 1, j);
        i = j;
      }
    } else {
      break;
    }
  }

  if (!result) return null;
  return Big(result);
}

/**
 * Validates whether a digit-based value should be accepted.
 * @param tokenTexto - The original digit token text.
 * @param valor - The parsed value.
 * @param tokenIndex - The index of the token in the tokens array.
 * @param tokens - All tokens.
 * @param hasMultiplier - Whether a multiplier was found after the token.
 * @returns True if the value is valid.
 */
function isValidDigitValue(
  tokenTexto: string,
  valor: BigDecimal,
  tokenIndex: number,
  tokens: readonly Token[],
  hasMultiplier = false,
): boolean {
  // Check if it's a year (4 digits, 2020-2040)
  const isYear = /^\d{4}$/.test(tokenTexto);
  if (isYear) {
    const year = Number.parseInt(tokenTexto, 10);
    if (year >= 2020 && year <= 2040) {
      const prev = tokens.at(tokenIndex - 1);
      const next = tokens.at(tokenIndex + 1);
      const hasR$ = tokenIndex > 0 && prev?.texto === 'r$';
      const hasReais =
        next !== undefined &&
        (next.texto === 'reais' || next.texto === 'real');
      if (!hasR$ && !hasReais && !hasMultiplier) {
        return false; // It's a year, not a value
      }
    }
  }

  const prev = tokens.at(tokenIndex - 1);
  const next = tokens.at(tokenIndex + 1);
  const hasR$ = tokenIndex > 0 && prev?.texto === 'r$';
  const hasReais =
    next !== undefined &&
    (next.texto === 'reais' || next.texto === 'real');

  if (!hasMultiplier && !hasR$ && !hasReais && valor.compareTo(Big(100)) < 0) {
    return false;
  }

  return true;
}

/**
 * Parses a word-based number sequence starting at the given token index.
 * @param tokens - All tokens.
 * @param start - The index of the first number word.
 * @returns The parsed value with its span and consumed indices, or null if invalid.
 */
function parseWordNumber(
  tokens: readonly Token[],
  start: number,
): { valor: BigDecimal; inicio: number; fim: number; used: Set<number> } | null {
  const startToken = tokens.at(start);
  if (startToken === undefined) return null;
  const valor = WORD_VALUES[startToken.texto];
  if (valor === undefined) return null;

  let total = Big(0);
  let currentValue = Big(valor);
  let lastMultiplier: string | null = null;
  const inicio = startToken.inicio;
  let fim = startToken.fim;
  const used = new Set<number>([start]);
  let i = start + 1;

  while (i < tokens.length) {
    const token = tokens.at(i);
    if (token === undefined) break;
    const t = token.texto;

    // "e" connects number words within the same group
    if (t === 'e') {
      i++;
      continue;
    }

    // Multiplier
    if (t in MULTIPLIERS) {
      const mult = MULTIPLIERS[t] as number;
      if (currentValue.compareTo(Big(0)) > 0) {
        total = total.add(currentValue.multiply(Big(mult)));
      }
      lastMultiplier = t;
      fim = token.fim;
      used.add(i);
      currentValue = Big(0);
      i++;
      continue;
    }

    // "meio" after a multiplier
    if (t === 'meio' && lastMultiplier !== null) {
      const mult = MULTIPLIERS[lastMultiplier] as number;
      const half = Big(mult).divide(Big(2));
      total = total.add(half);
      fim = token.fim;
      used.add(i);
      i++;
      continue;
    }

    // Number word
    if (t in WORD_VALUES) {
      const wv = WORD_VALUES[t];
      if (wv === undefined) break;
      if (t === 'cem') {
        currentValue = currentValue.add(Big(100));
      } else if (t === 'cento') {
        currentValue = currentValue.add(Big(100));
      } else {
        currentValue = currentValue.add(Big(wv));
      }
      fim = token.fim;
      used.add(i);
      i++;
      continue;
    }

    // Non-number word: stop
    break;
  }

  // Add remaining value
  if (currentValue.compareTo(Big(0)) > 0) {
    total = total.add(currentValue);
  }

  if (total.compareTo(Big(0)) === 0) return null;

  // Validate: word-based without multiplier and < 100 is not a value
  const hasMultiplier = lastMultiplier !== null;
  if (!hasMultiplier && total.compareTo(Big(100)) < 0) {
    return null;
  }

  return { valor: total, inicio, fim, used };
}

/**
 * Reads the amounts and percentages of the tokens.
 * @param tokens - The list of tokens.
 * @returns The list of values (amounts and percentages) found.
 */
export function lerValores(tokens: readonly Token[]): Valor[] {
  const results: Valor[] = [];
  const used = new Set<number>();

  // 1. Find percentages
  for (let i = 0; i < tokens.length; i++) {
    if (used.has(i)) continue;

    const token = tokens.at(i);
    if (token === undefined) break;

    // "%" after a number
    if (token.texto === '%') {
      for (let j = i - 1; j >= 0; j--) {
        if (used.has(j)) continue;
        const prev = tokens.at(j);
        if (prev === undefined) break;
        const num = parseNumber(prev.texto);
        if (num !== null) {
          used.add(i);
          used.add(j);
          results.push({
            tipo: 'percentual',
            valor: num,
            inicio: prev.inicio,
            fim: token.fim,
          });
          break;
        }
      }
    }

    // "por cento" after a number
    if (
      token.texto === 'por' &&
      i + 1 < tokens.length
    ) {
      const next = tokens.at(i + 1);
      if (
        next !== undefined &&
        next.texto === 'cento' &&
        !used.has(i) &&
        !used.has(i + 1)
      ) {
        for (let j = i - 1; j >= 0; j--) {
          if (used.has(j)) continue;
          const prev = tokens.at(j);
          if (prev === undefined) break;
          const num = parseNumber(prev.texto);
          if (num !== null) {
            used.add(i);
            used.add(i + 1);
            used.add(j);
            results.push({
              tipo: 'percentual',
              valor: num,
              inicio: prev.inicio,
              fim: next.fim,
            });
            break;
          }
        }
      }
    }
  }

  // 2. Find digit-based values
  for (let i = 0; i < tokens.length; i++) {
    if (used.has(i)) continue;
    const token = tokens.at(i);
    if (token === undefined) break;
    if (!/^\d/.test(token.texto)) continue;

    const num = parseNumber(token.texto);
    if (num === null) continue;

    let valor = num;
    let inicio = token.inicio;
    let fim = token.fim;

    // Check r$ before
    const prev = tokens.at(i - 1);
    if (prev !== undefined && prev.texto === 'r$') {
      inicio = prev.inicio;
    }

    // Check multiplier
    let hasMultiplier = false;
    if (i + 1 < tokens.length) {
      const next = tokens.at(i + 1);
      if (next !== undefined && next.texto in MULTIPLIERS) {
        const mult = MULTIPLIERS[next.texto] as number;
        valor = num.multiply(Big(mult));
        fim = next.fim;
        used.add(i + 1);
        hasMultiplier = true;
      }
    }

    // Check reais/real after (may be after multiplier)
    const checkIndex = hasMultiplier ? i + 2 : i + 1;
    if (checkIndex < tokens.length) {
      const checkToken = tokens.at(checkIndex);
      if (checkToken !== undefined && (checkToken.texto === 'reais' || checkToken.texto === 'real')) {
        fim = checkToken.fim;
        used.add(checkIndex);
      }
    }

    // Validate
    if (!isValidDigitValue(token.texto, valor, i, tokens, hasMultiplier)) continue;

    used.add(i);
    results.push({ tipo: 'dinheiro', valor, inicio, fim });
  }

  // 3. Find word-based values
  for (let i = 0; i < tokens.length; i++) {
    if (used.has(i)) continue;
    const token = tokens.at(i);
    if (token === undefined) break;
    if (!(token.texto in WORD_VALUES)) continue;

    const wordResult = parseWordNumber(tokens, i);
    if (wordResult && wordResult.valor.compareTo(Big(0)) > 0) {
      for (const idx of wordResult.used) {
        used.add(idx);
      }
      results.push({
        tipo: 'dinheiro',
        valor: wordResult.valor,
        inicio: wordResult.inicio,
        fim: wordResult.fim,
      });
    }
  }

  results.sort((a, b) => a.inicio - b.inicio);
  return results;
}
