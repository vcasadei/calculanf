/**
 * Output formats of the official API: the JSON serializers of numbers and codes,
 * and the Brazilian number format of the memória de cálculo.
 * Ports: src/main/java/br/gov/serpro/rtc/config/serializer/BigDecimalTDec1302Serializer.java,
 * BigDecimalTDec0302_04Serializer.java, BigDecimalTDec1104OpRTCSerializer.java,
 * StringTCSTSerializer.java, StringTcClassTribSerializer.java, StringUTribSerializer.java,
 * src/main/java/br/gov/serpro/rtc/domain/service/MemoriaCalculoService.java (formatarMoeda, formatarPercentual)
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import { formatarAliquota, formatarMoeda, formatarQuantidade, MODO } from './arredondamento.ts';

/** Error raised when a value cannot be serialized in its layout type, like upstream's serializers. */
export class SerializacaoError extends Error {
  /** @param message - Upstream's message for the rejected value. */
  constructor(message: string) {
    super(message);
    this.name = 'SerializacaoError';
  }
}

/**
 * Layout type TDec1302 (money, 2 places).
 * @param value - Value, or null.
 * @returns The JSON string, or null.
 * @throws {SerializacaoError} For a negative value.
 */
export function tDec1302(value: BigDecimal | null): string | null {
  if (value === null) return null;
  if (value.signum() < 0) throw new SerializacaoError('Números negativos não são permitidos para TDec1302');
  return formatarMoeda(value);
}

/**
 * Layout type TDec_0302_04 (rate, 2 to 4 places).
 * @param value - Value, or null.
 * @returns The JSON string, or null.
 * @throws {SerializacaoError} For a negative value.
 */
export function tDec0302_04(value: BigDecimal | null): string | null {
  if (value === null) return null;
  if (value.signum() < 0) throw new SerializacaoError('Números negativos não são permitidos para TDec_0302_04');
  return formatarAliquota(value);
}

/**
 * Layout type TDec_1104OpRTC (quantity).
 * @param value - Value, or null.
 * @returns The JSON string, or null.
 * @throws {SerializacaoError} For a negative value.
 */
export function tDec1104OpRTC(value: BigDecimal | null): string | null {
  if (value === null) return null;
  if (value.signum() < 0) throw new SerializacaoError('Números negativos não são permitidos para TDec_1104OpRTC');
  return formatarQuantidade(value);
}

/**
 * CST code: exactly 3 digits.
 * @param value - Code, or null.
 * @returns The code, or null.
 * @throws {SerializacaoError} When it is not 3 digits.
 */
export function tCST(value: string | null): string | null {
  if (value === null) return null;
  if (!/^\d{3}$/.test(value)) throw new SerializacaoError('TCST deve ser uma string de exatamente 3 dígitos numéricos');
  return value;
}

/**
 * cClassTrib code: exactly 6 digits.
 * @param value - Code, or null.
 * @returns The code, or null.
 * @throws {SerializacaoError} When it is not 6 digits.
 */
export function tcClassTrib(value: string | null): string | null {
  if (value === null) return null;
  if (!/^\d{6}$/.test(value)) throw new SerializacaoError('TcClassTrib deve ser uma string de exatamente 6 dígitos numéricos');
  return value;
}

/**
 * Taxable unit: 1 to 6 characters.
 * @param value - Unit, or null.
 * @returns The unit, or null.
 * @throws {SerializacaoError} When empty or longer than 6 characters.
 */
export function uTrib(value: string | null): string | null {
  if (value === null) return null;
  if (value.length === 0 || value.length > 6) throw new SerializacaoError('uTrib deve ter entre 1 e 6 caracteres');
  return value;
}

/**
 * Formats like Java's `DecimalFormat` with pt-BR symbols and HALF_EVEN: digits grouped
 * by "." in threes, "," before the decimals, between `minCasas` and `maxCasas` places,
 * and a "-" kept even when a negative value rounds to zero, as Java does.
 */
function decimalFormatPtBr(valor: BigDecimal, minCasas: number, maxCasas: number): string {
  let rounded = valor.setScale(maxCasas, MODO);
  if (maxCasas > minCasas) {
    rounded = rounded.stripTrailingZeros();
    if (rounded.scale() < minCasas) rounded = rounded.setScale(minCasas);
  }
  const plain = rounded.abs().toPlainString();
  const [inteiros = '0', decimais = ''] = plain.split('.');
  const agrupado = inteiros.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const sinal = valor.signum() < 0 ? '-' : '';
  return decimais === '' ? `${sinal}${agrupado}` : `${sinal}${agrupado},${decimais}`;
}

/**
 * Money in the memória de cálculo: pattern `#,##0.00`, pt-BR ("1.234,56"); null prints as zero.
 * @param valor - Value, or null.
 * @returns The formatted text.
 */
export function moedaMemoria(valor: BigDecimal | null): string {
  return decimalFormatPtBr(valor ?? Big(0), 2, 2);
}

/**
 * Percentage in the memória de cálculo: pattern `#,##0.00##`, pt-BR ("0,9" → "0,90",
 * "12,3456"); null prints as zero.
 * @param valor - Value, or null.
 * @returns The formatted text.
 */
export function percentualMemoria(valor: BigDecimal | null): string {
  return decimalFormatPtBr(valor ?? Big(0), 2, 4);
}
