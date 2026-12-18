/**
 * Numeric policy of the official calculator.
 * Ports: src/main/java/br/gov/serpro/rtc/shared/util/ArredondamentoUtils.java
 */
import { Big, MC, RoundingMode, type BigDecimal } from 'bigdecimal.js';

/** Single rounding mode: HALF_EVEN (ABNT NBR 5891). */
export const MODO = RoundingMode.HALF_EVEN;
/** Decimal places of a fiscal value (layout type 13v2). */
export const ESCALA_VALOR_FISCAL = 2;
/** Minimum decimal places shown for a rate (layout type 3v2-4). */
export const ESCALA_ALIQUOTA_MIN = 2;
/** Maximum decimal places of a published rate (layout type 3v2-4). */
export const ESCALA_ALIQUOTA_MAX = 4;
/** Division context: 34 significant digits, HALF_EVEN. The only internal rounding allowed. */
export const CONTEXTO_DIVISAO = MC(34, MODO);
/** Input limit: integer digits of a rate in percentage points. */
export const DIGITOS_INTEIROS_ALIQUOTA_ENTRADA = 3;
/** Input limit: decimal places of a rate in percentage points. */
export const CASAS_ALIQUOTA_ENTRADA = 34;
/** Input limit: integer digits of a monetary value. */
export const DIGITOS_INTEIROS_VALOR_ENTRADA = 13;
const ESCALA_QUANTIDADE = 4;

/**
 * Exact multiplication.
 * @param v1 - First factor, or null.
 * @param v2 - Second factor, or null.
 * @returns The product, or null when either factor is null.
 */
export function multiplicar(v1: BigDecimal | null, v2: BigDecimal | null): BigDecimal | null {
  return v1 === null || v2 === null ? null : v1.multiply(v2);
}

/**
 * Exact subtraction.
 * @param v1 - Minuend, or null.
 * @param v2 - Subtrahend, or null.
 * @returns The difference, or null when either operand is null.
 */
export function subtrair(v1: BigDecimal | null, v2: BigDecimal | null): BigDecimal | null {
  return v1 === null || v2 === null ? null : v1.subtract(v2);
}

/**
 * Division with {@link CONTEXTO_DIVISAO} (34 significant digits, HALF_EVEN).
 * @param dividendo - Dividend, or null.
 * @param divisor - Divisor, or null.
 * @returns The quotient, or null when either operand is null.
 * @throws {RangeError} When the divisor is zero, like Java's ArithmeticException.
 */
export function dividir(dividendo: BigDecimal | null, divisor: BigDecimal | null): BigDecimal | null {
  return dividendo === null || divisor === null ? null : dividendo.divideWithMathContext(divisor, CONTEXTO_DIVISAO);
}

/**
 * Exact sum of the values.
 * @param valores - Values to add.
 * @returns The sum; zero for an empty list.
 */
export function totalizar(valores: Iterable<BigDecimal>): BigDecimal {
  let total = Big(0);
  for (const valor of valores) total = total.add(valor);
  return total;
}

/**
 * Percentage points to fraction (1.25 → 0.0125), exact.
 * @param percentual - Rate in percentage points, or null.
 * @returns The fraction, or null.
 */
export function percentualParaFracao(percentual: BigDecimal | null): BigDecimal | null {
  return percentual === null ? null : percentual.movePointLeft(2);
}

/**
 * Fraction to percentage points (0.006132 → 0.6132), exact.
 * @param fracao - Fraction, or null.
 * @returns The rate in percentage points, or null.
 */
export function fracaoParaPercentual(fracao: BigDecimal | null): BigDecimal | null {
  return fracao === null ? null : fracao.movePointRight(2);
}

/**
 * Fiscal value: rounded once to 2 places with {@link MODO}.
 * @param valor - Exact value, or null.
 * @returns The published value, or null.
 */
export function arredondarValorFiscal(valor: BigDecimal | null): BigDecimal | null {
  return valor === null ? null : valor.setScale(ESCALA_VALOR_FISCAL, MODO);
}

/**
 * Published rate: rounded once to 4 places with {@link MODO}.
 * @param aliquota - Exact rate in percentage points, or null.
 * @returns The published rate, or null.
 */
export function arredondarAliquotaPublicada(aliquota: BigDecimal | null): BigDecimal | null {
  return aliquota === null ? null : aliquota.setScale(ESCALA_ALIQUOTA_MAX, MODO);
}

/**
 * Rate rounded to the places a document layout requires.
 * @param aliquota - Rate in percentage points, or null.
 * @param casas - Decimal places, or null to keep full precision.
 * @returns The rounded rate, or the input unchanged.
 */
export function arredondarAliquota(aliquota: BigDecimal | null, casas: number | null): BigDecimal | null {
  return aliquota === null || casas === null ? aliquota : aliquota.setScale(casas, MODO);
}

/**
 * Splits a fiscal value into parts that add up to the rounded total: each part is
 * truncated to the cent and the missing cents go, one by one, to the parts with
 * the largest remainder (ties: the lowest position).
 * @param parcelasExatas - Exact, non-negative parts.
 * @returns Parts with 2 places, in input order.
 */
export function ratearValorFiscal(parcelasExatas: readonly BigDecimal[]): BigDecimal[] {
  const total = totalizar(parcelasExatas).setScale(ESCALA_VALOR_FISCAL, MODO);
  const parcelas = parcelasExatas.map((exata) => exata.setScale(ESCALA_VALOR_FISCAL, RoundingMode.DOWN));
  const restos = parcelasExatas.map((exata, i) => exata.subtract(parcelas[i] ?? Big(0)));
  const ordem = parcelasExatas.map((_, i) => i);
  ordem.sort((a, b) => (restos[b] ?? Big(0)).compareTo(restos[a] ?? Big(0)));
  const centavo = Big(1).movePointLeft(ESCALA_VALOR_FISCAL);
  const centavosFaltantes = total.subtract(totalizar(parcelas)).movePointRight(ESCALA_VALOR_FISCAL).intValueExact();
  for (let k = 0; k < centavosFaltantes; k++) {
    const posicao = ordem[k % ordem.length];
    if (posicao === undefined) break;
    parcelas[posicao] = (parcelas[posicao] ?? Big(0)).add(centavo);
  }
  return parcelas;
}

/**
 * Money with exactly 2 places ("804.37").
 * @param value - Value to format.
 * @returns The plain string.
 */
export function formatarMoeda(value: BigDecimal): string {
  return value.setScale(ESCALA_VALOR_FISCAL, MODO).toPlainString();
}

/**
 * Rate with 2 to 4 places: rounded to 4, trailing zeros removed, at least 2 kept
 * (0.2080 → "0.208", 60.0000 → "60.00").
 * @param value - Rate in percentage points.
 * @returns The plain string.
 */
export function formatarAliquota(value: BigDecimal): string {
  let stripped = value.setScale(ESCALA_ALIQUOTA_MAX, MODO).stripTrailingZeros();
  if (stripped.scale() < ESCALA_ALIQUOTA_MIN) stripped = stripped.setScale(ESCALA_ALIQUOTA_MIN);
  return stripped.toPlainString();
}

/**
 * Quantity: an integer when possible ("1000"), otherwise 4 places ("55.5500").
 * @param value - Quantity.
 * @returns The plain string.
 */
export function formatarQuantidade(value: BigDecimal): string {
  if (value.stripTrailingZeros().scale() <= 0) return value.toBigInt().toString();
  return value.setScale(ESCALA_QUANTIDADE, MODO).toPlainString();
}
