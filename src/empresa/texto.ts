/**
 * Texts of the company result (spec `company-simulator`): the headline, the explanation of where
 * the difference comes from, the break-even sentence, what is not considered and the plain-text
 * summary for the share buttons.
 */
import { Big, RoundingMode } from 'bigdecimal.js';
import { AVISO_EDUCATIVO, moeda, percentual, type Versoes } from '../comparativo/texto.ts';
import { NOMES_REGIMES, type AnoEmpresa, type ComprasPorFornecedor, type Equilibrio, type ResultadoEmpresa } from './simular.ts';

/** Names of the supplier types in the credits table. */
export const NOMES_FORNECEDORES: Record<keyof ComprasPorFornecedor, string> = {
  regular: 'Fornecedores do regime normal',
  simplesFora: 'Simples com CBS e IBS por fora',
  simplesDentro: 'Simples com CBS e IBS dentro do DAS',
  semCredito: 'Compras sem crédito',
};

/** What the company simulation does not consider (proposal decision 4; design non-goals). */
export const NAO_CONSIDERADO_EMPRESA: readonly string[] = [
  'Incentivos fiscais de IRPJ e CSLL (Sudam, Sudene, Lei do Bem e outros).',
  'Adições e exclusões do Lalur, juros sobre capital próprio e depreciação acelerada: o lucro real é o lucro que você informou.',
  'Lucro Real trimestral e as suspensões e reduções mensais da estimativa: usamos o Lucro Real anual.',
  'Os impostos do sócio sobre o pró-labore e o lucro distribuído (veja o simulador PME).',
  'A contribuição de terceiros e o RAT sobre a folha, e a desoneração da folha (CPRB).',
  'Créditos de ICMS limitados de fornecedores do Simples e créditos de compras com alíquota diferente da venda.',
  'Prejuízo do ano levado para os anos seguintes: só a compensação de prejuízos anteriores que você informou.',
];

/**
 * The headline of a year: the cheaper regime and the yearly and monthly difference.
 * @param a - The year.
 * @returns The sentence.
 */
export function fraseEmpresa(a: AnoEmpresa): string {
  const primeiro = a.ranking[0];
  if (a.exclusoes.length > 0 && primeiro !== undefined) return `Com esse faturamento, só o ${NOMES_REGIMES[primeiro.regime]} é permitido.`;
  if (a.maisBarato === null) return `Em ${String(a.ano)}, os dois regimes custam praticamente o mesmo.`;
  return `Em ${String(a.ano)}, o ${NOMES_REGIMES[a.maisBarato]} custa ${moeda(a.diferenca)} a menos por ano (${moeda(a.diferenca.divide(Big(12), 2, RoundingMode.HALF_EVEN))} por mês).`;
}

/**
 * Where the difference comes from (spec scenario "Industry with many purchases").
 * @param a - The year.
 * @returns The explanation.
 */
export function explicarDiferenca(a: AnoEmpresa): string {
  const [p, r] = (['presumido', 'real'] as const).map((x) => a.ranking.find((v) => v.regime === x));
  if (p === undefined || r === undefined) return 'Acima do limite do Lucro Presumido, a empresa é obrigada ao Lucro Real.';
  const consumoIgual = p.consumo.compareTo(r.consumo) === 0;
  return consumoIgual
    ? 'A CBS e o IBS, já descontados os créditos das compras, são iguais nos dois regimes, e o INSS também: a diferença vem só do IRPJ e da CSLL.'
    : 'Até 2026, o PIS e a Cofins mudam de regime: cumulativos no Presumido, com créditos das compras no Real. A outra parte da diferença vem do IRPJ e da CSLL.';
}

/**
 * The sentence of the break-even margin (proposal decision 3).
 * @param e - The break-even.
 * @param ano - The year.
 * @returns The sentence.
 */
export function fraseEquilibrio(e: Equilibrio, ano: number): string {
  if (e.tipo === 'so-real') return 'Com esse faturamento, só o Lucro Real é permitido.';
  if (e.tipo === 'sempre') return `Em ${String(ano)}, o ${NOMES_REGIMES[e.regime]} custa menos com qualquer margem de lucro.`;
  return `Em ${String(ano)}, os dois regimes custam o mesmo com uma margem de lucro de ${percentual(e.margem, 2)} do faturamento. Com margem menor, o ${NOMES_REGIMES[e.abaixo]} custa menos; com margem maior, o ${NOMES_REGIMES[e.acima]}.`;
}

/**
 * The plain-text summary for copy, WhatsApp and e-mail.
 * @param r - The result.
 * @param suposicoes - The assumptions.
 * @param versoes - Data versions.
 * @param link - Link to this simulation.
 * @returns The text.
 */
export function resumoTextoEmpresa(r: ResultadoEmpresa, suposicoes: readonly string[], versoes: Versoes, link: string): string {
  const linhas = [r.principal !== null ? fraseEmpresa(r.principal) : r.equilibrio !== null ? fraseEquilibrio(r.equilibrio, r.ano) : ''];
  if (r.principal !== null) {
    for (const v of r.principal.ranking) linhas.push(`${NOMES_REGIMES[v.regime]}: ${moeda(v.total)} por ano`);
    linhas.push(explicarDiferenca(r.principal));
  }
  if (suposicoes.length > 0) linhas.push('', 'Suposições:', ...suposicoes.map((s) => `- ${s}`));
  linhas.push('', AVISO_EDUCATIVO, `Dados: ${versoes.dados}; banco oficial: ${versoes.banco ?? '—'}`, link);
  return linhas.join('\n');
}
