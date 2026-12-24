
/** A token of the sentence: its normalized text and where it is in the original. */
export interface Token {
  /** Normalized text (lower case, no accents). */
  texto: string;
  /** Start position in the original string (inclusive). */
  inicio: number;
  /** End position in the original string (exclusive). */
  fim: number;
}

/**
 * Lower case, without accents (NFD and removing the combining marks U+0300 to U+036F).
 * @param texto - The text to normalize.
 * @returns The normalized text.
 */
export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Checks if a character is a letter (a-z, accented a-z range, or ç).
 * @param c - The character to check.
 * @returns True if the character is a letter.
 */
function isLetter(c: string): boolean {
  const code = c.charCodeAt(0);
  return (code >= 0x61 && code <= 0x7a) || // a-z
    (code >= 0xe0 && code <= 0xfc);        // à-ü (covers à-ú, ã, õ, ü, ç)
}

/**
 * Splits the sentence into tokens.
 * @param frase - The sentence to tokenize.
 * @returns The list of tokens with their normalized text and original spans.
 */
export function tokenizar(frase: string): Token[] {
  const normalized = normalizar(frase);
  const tokens: Token[] = [];
  let pos = 0;

  while (pos < normalized.length) {
    const c = normalized.at(pos);
    if (c === undefined) break;

    // Try to match a word: letters and internal hyphens
    if (isLetter(c)) {
      // Check for r$ before treating r as a letter
      if (c === 'r') {
        const next = normalized.at(pos + 1);
        if (next === '$') {
          tokens.push({ texto: 'r$', inicio: pos, fim: pos + 2 });
          pos += 2;
          continue;
        }
      }
      const start = pos;
      pos++;
      while (pos < normalized.length) {
        const ch = normalized.at(pos);
        if (ch === undefined || !isLetter(ch)) break;
        pos++;
      }
      // Check for internal hyphen: letter followed by hyphen followed by letter
      while (pos < normalized.length) {
        const ch = normalized.at(pos);
        if (ch !== '-' || pos + 1 >= normalized.length) break;
        const after = normalized.at(pos + 1);
        if (after === undefined || !isLetter(after)) break;
        pos += 2;
        while (pos < normalized.length) {
          const inner = normalized.at(pos);
          if (inner === undefined || !isLetter(inner)) break;
          pos++;
        }
      }
      tokens.push({ texto: normalized.slice(start, pos), inicio: start, fim: pos });
      continue;
    }

    // Try to match a number: digits with internal dots and commas
    if (c >= '0' && c <= '9') {
      const start = pos;
      pos++;
      while (pos < normalized.length) {
        const next = normalized.at(pos);
        if (next === undefined) break;
        // Check for dot or comma followed by at least one digit
        if ((next === '.' || next === ',') && pos + 1 < normalized.length) {
          const afterSep = normalized.at(pos + 1);
          if (afterSep !== undefined && afterSep >= '0' && afterSep <= '9') {
            // Count digits after this separator
            let j = pos + 1;
            while (j < normalized.length) {
              const ch = normalized.at(j);
              if (ch === undefined || ch < '0' || ch > '9') break;
              j++;
            }
            const digitCount = j - pos - 1;
            // Thousands separator: exactly 3 digits after
            if (digitCount === 3) {
              pos = j; // skip the dot/comma and digits
              continue; // re-evaluate from after the digits
            }
            // Decimal separator: 1-2 digits after, keep it
            pos = j;
          } else {
            break;
          }
        } else if (next >= '0' && next <= '9') {
          // Another digit: keep consuming
          pos++;
        } else {
          // Not a digit or valid separator: stop
          break;
        }
      }
      tokens.push({ texto: normalized.slice(start, pos), inicio: start, fim: pos });
      continue;
    }

    // Special tokens: %, /
    if (c === '%' || c === '/') {
      tokens.push({ texto: c, inicio: pos, fim: pos + 1 });
      pos++;
      continue;
    }

    // Punctuation: . , ; ? ! :
    if (c === '.' || c === ',' || c === ';' || c === '?' || c === '!' || c === ':') {
      tokens.push({ texto: c, inicio: pos, fim: pos + 1 });
      pos++;
      continue;
    }

    // Skip spaces and other symbols
    pos++;
  }

  return tokens;
}
