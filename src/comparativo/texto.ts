/**
 * Plain-Portuguese texts of the comparison result: amounts, the conclusion sentence and the
 * summary used by print, copy, WhatsApp, e-mail and save (site-shell `result-sharing`).
 */
import { Big, RoundingMode, type BigDecimal } from 'bigdecimal.js';
import type { ResultadoComparacao } from './comparar.ts';

/** The disclaimer every result and every shared output carries. */
export const AVISO_EDUCATIVO = 'Conteúdo educativo: não substitui a orientação de um contador ou advogado.';

const ZERO = Big(0);

/**
 * Money in Brazilian format.
 * @param v - Amount.
 * @returns For example "R$ 1.234,56" or "-R$ 10,00".
 */
export function moeda(v: BigDecimal): string {
  const s = v.abs().setScale(2, RoundingMode.HALF_EVEN).toPlainString();
  const [inteiro = '0', centavos = '00'] = s.split('.');
  const milhar = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${v.compareTo(ZERO) < 0 ? '-' : ''}R$ ${milhar},${centavos}`;
}

/**
 * A fraction as a Brazilian percentage.
 * @param f - Fraction (0.125 is 12,5%).
 * @param casas - Decimal places.
 * @param sinal - Prefix "+" on positive values.
 * @returns For example "12,5%" or "+12%".
 */
export function percentual(f: BigDecimal, casas = 1, sinal = false): string {
  const p = f.movePointRight(2).setScale(casas, RoundingMode.HALF_EVEN).stripTrailingZeros();
  const texto = p.toPlainString().replace('.', ',');
  return `${sinal && p.compareTo(ZERO) > 0 ? '+' : ''}${texto}%`;
}

/**
 * The conclusion sentence of the result (spec: Today vs 2033 conclusion).
 * @param r - The comparison.
 * @returns For example "Em 2033 você pagaria R$ 320,00 a mais por mês (+12%)."
 */
export function fraseConclusao(r: ResultadoComparacao): string {
  const d = r.diferenca;
  const pct = r.diferencaPercentual === null ? '' : ` (${percentual(r.diferencaPercentual, 0, true)})`;
  if (d.compareTo(ZERO) === 0) return 'Em 2033 você pagaria o mesmo imposto por mês que hoje.';
  return `Em 2033 você pagaria ${moeda(d.abs())} ${d.compareTo(ZERO) > 0 ? 'a mais' : 'a menos'} por mês${pct}.`;
}

/** Versions shown with every result (spec `calculation-transparency`). */
export interface Versoes {
  dados: string;
  banco: string | null;
}

/**
 * The plain-text summary shared by copy, WhatsApp, e-mail and save.
 * @param r - The comparison.
 * @param suposicoes - Assumptions from "Não sei" answers.
 * @param versoes - Data and database versions.
 * @param link - Link to the result (share link).
 * @returns The text.
 */
export function resumoTexto(r: ResultadoComparacao, suposicoes: readonly string[], versoes: Versoes, link: string): string {
  const linhas = [
    'CalculaNF: antes e depois da reforma tributária',
    AVISO_EDUCATIVO,
    '',
    fraseConclusao(r),
    `Hoje: ${moeda(r.hoje.totalImpostos)} de impostos sobre o consumo por mês.`,
    `Em 2033: ${moeda(r.ano2033.totalImpostos)} por mês, cobrando o mesmo preço.`,
    '',
    'Ano a ano (mesmo preço final):',
    ...r.anos.map((a) => `${String(a.ano)}: ${moeda(a.mesmoPreco.totalImpostos)}`),
  ];
  if (suposicoes.length > 0) linhas.push('', 'Suposições:', ...suposicoes.map((s) => `- ${s}`));
  linhas.push('', `Dados: ${versoes.dados}; banco oficial: ${versoes.banco ?? 'não informado'}.`, link);
  return linhas.join('\n');
}
