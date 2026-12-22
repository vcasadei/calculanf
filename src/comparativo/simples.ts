/**
 * Simples Nacional DAS, fator R and MEI (spec `simples-nacional-calculation`), from the annex
 * tables of LC 123/2006 kept in the comparison data.
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import { dividir, ratearValorFiscal } from '../engine/arredondamento.ts';
import { centavos, valorEm, valorObrigatorio, type AnexoSimples, type DadosComparativo, type FaixaSimples, type Fonte, type ValorLegal } from './dados.ts';

const ZERO = Big(0);
const DOZE = Big(12);

/** 12-month revenue used to find the bracket. */
export interface Rbt12 {
  valor: BigDecimal;
  /** Calculated by the start-of-activity rule (fewer than 12 previous months). */
  proporcional: boolean;
}

/**
 * The 12-month revenue (RBT12). With fewer than 12 previous months, LC 123/2006 (art. 18, § 2º)
 * uses the average of the previous months times 12, and in the first month the month's own
 * revenue times 12.
 * @param anteriores - Revenue of the previous months, oldest first.
 * @param receitaMes - Revenue of the month being calculated.
 * @returns The RBT12 and whether it is proportional.
 */
export function calcularRbt12(anteriores: readonly BigDecimal[], receitaMes: BigDecimal): Rbt12 {
  if (anteriores.length >= 12) {
    return { valor: anteriores.slice(-12).reduce((a, b) => a.add(b), ZERO), proporcional: false };
  }
  if (anteriores.length === 0) return { valor: receitaMes.multiply(DOZE), proporcional: true };
  const soma = anteriores.reduce((a, b) => a.add(b), ZERO);
  return { valor: (dividir(soma, Big(anteriores.length)) as BigDecimal).multiply(DOZE), proporcional: true };
}

/** The bracket and rates used. */
export interface AliquotaSimples {
  /** Bracket number, from 1. */
  faixa: number;
  nominal: BigDecimal;
  deducao: BigDecimal;
  /** Effective rate, fraction: (RBT12 × nominal − deduction) ÷ RBT12. */
  efetiva: BigDecimal;
}

/**
 * Finds the bracket of an annex for a 12-month revenue and computes the effective rate.
 * @param anexo - The annex.
 * @param rbt12 - 12-month revenue, within the Simples limit.
 * @returns The bracket and rates.
 * @throws {RangeError} When the revenue is above the last bracket.
 */
export function aliquotaEfetiva(anexo: AnexoSimples, rbt12: BigDecimal): AliquotaSimples {
  const indice = anexo.faixas.findIndex((f) => rbt12.compareTo(f.ate) <= 0);
  if (indice < 0) throw new RangeError(`Simples: receita acima da última faixa do anexo ${anexo.nome}`);
  const f = anexo.faixas[indice] as FaixaSimples;
  const efetiva = rbt12.compareTo(ZERO) === 0 ? f.nominal : (dividir(rbt12.multiply(f.nominal).subtract(f.deducao), rbt12) as BigDecimal);
  return { faixa: indice + 1, nominal: f.nominal, deducao: f.deducao, efetiva };
}

/** Inputs of the DAS. */
export interface EntradaDas {
  /** Simulated date, YYYY-MM-DD. */
  data: string;
  anexo: AnexoSimples['nome'];
  rbt12: Rbt12;
  receitaMes: BigDecimal;
  /** From 2027, the business pays CBS and IBS outside the DAS, in the regular regime. */
  cbsIbsForaDoDas: boolean;
}

/** The DAS of a month. */
export type ResultadoDas =
  | { elegivel: false; motivo: 'acima-do-limite'; limite: BigDecimal; fonte: Fonte }
  | {
      elegivel: true;
      anexo: AnexoSimples['nome'];
      rbt12: Rbt12;
      aliquota: AliquotaSimples;
      /** DAS paid, in cents (without the CBS/IBS share when they are paid outside). */
      das: BigDecimal;
      /** DAS split by tax, in cents, adding up to {@link das}. */
      tributos: Record<string, BigDecimal>;
      /** CBS and IBS left out of the DAS, to be calculated by the engine. */
      cbsIbsForaDoDas: boolean;
      fontes: Fonte[];
      /** A parameter of an earlier period was repeated. */
      valorRepetido: boolean;
    };

const CBS_IBS = ['CBS', 'IBS'];

/**
 * Calculates the DAS of a month: bracket, effective rate, amount and split by tax.
 * @param dados - The comparison data.
 * @param e - The inputs.
 * @returns The DAS, or why the business is not eligible.
 * @throws {RangeError} When the annex or its split for the date is not in the data.
 */
export function calcularDas(dados: DadosComparativo, e: EntradaDas): ResultadoDas {
  const limite = valorObrigatorio(dados.simples.limite, e.data, 'limite do Simples');
  if (e.rbt12.valor.compareTo(limite.valor.valor) > 0) {
    return { elegivel: false, motivo: 'acima-do-limite', limite: limite.valor.valor, fonte: limite.valor.fonte };
  }
  const anexo = dados.simples.anexos.find((a) => a.nome === e.anexo);
  if (anexo === undefined) throw new RangeError(`Simples: o anexo ${e.anexo} não está nos dados`);
  const aliquota = aliquotaEfetiva(anexo, e.rbt12.valor);
  const faixa = anexo.faixas[aliquota.faixa - 1] as FaixaSimples;
  const rep = valorEm(faixa.reparticao, e.data);
  if (rep === null) throw new RangeError(`Simples: sem repartição do anexo ${e.anexo} para ${e.data}`);
  const exato = e.receitaMes.multiply(aliquota.efetiva);
  const nomes = Object.keys(rep.percentuais).filter((t) => !(e.cbsIbsForaDoDas && CBS_IBS.includes(t)));
  const partes = ratearValorFiscal(nomes.map((t) => exato.multiply(rep.percentuais[t] as BigDecimal)));
  const tributos = Object.fromEntries(nomes.map((t, i) => [t, partes[i] as BigDecimal]));
  const das = partes.reduce((a, b) => a.add(b), ZERO);
  return {
    elegivel: true, anexo: e.anexo, rbt12: e.rbt12, aliquota, das, tributos, cbsIbsForaDoDas: e.cbsIbsForaDoDas,
    fontes: [anexo.fonte, rep.fonte, limite.valor.fonte], valorRepetido: limite.repetido,
  };
}

/** Consumption taxes inside the DAS (the share compared with the new system). */
export const TRIBUTOS_CONSUMO_DAS = ['PIS', 'COFINS', 'ICMS', 'ISS', 'IPI', 'CBS', 'IBS'];

/**
 * Today's consumption share of the DAS (spec `legacy-tax-estimation`, scenario Simples Nacional).
 * @param das - An eligible DAS.
 * @returns The sum of the consumption taxes in the split, in cents.
 */
export function parcelaConsumoDas(das: Extract<ResultadoDas, { elegivel: true }>): BigDecimal {
  return Object.entries(das.tributos).filter(([t]) => TRIBUTOS_CONSUMO_DAS.includes(t)).reduce((a, [, v]) => a.add(v), ZERO);
}

/** Result of the fator R. */
export interface ResultadoFatorR {
  /** Payroll ÷ revenue, fraction. */
  fator: BigDecimal;
  limiar: BigDecimal;
  anexo: 'III' | 'V';
  /** Pró-labore missing to reach the threshold, per year and per month, in cents (zero when reached). */
  faltaAnual: BigDecimal;
  faltaMensal: BigDecimal;
  fonte: Fonte;
}

/**
 * Fator R: payroll of the last 12 months (pró-labore and charges included) ÷ RBT12. Annex III
 * when it reaches the threshold (28%), Annex V otherwise.
 * @param dados - The comparison data.
 * @param dataRef - Simulated date, YYYY-MM-DD.
 * @param folha12 - Payroll of the last 12 months.
 * @param rbt12 - Revenue of the last 12 months, above zero.
 * @returns The ratio, the annex and the pró-labore missing to reach the threshold.
 */
export function calcularFatorR(dados: DadosComparativo, dataRef: string, folha12: BigDecimal, rbt12: BigDecimal): ResultadoFatorR {
  const { valor } = valorObrigatorio(dados.simples.fatorR, dataRef, 'fator R');
  const limiar = valor.valor;
  const fator = dividir(folha12, rbt12) as BigDecimal;
  const necessario = rbt12.multiply(limiar).subtract(folha12);
  const faltaExata = necessario.compareTo(ZERO) > 0 ? necessario : ZERO;
  return {
    fator, limiar, anexo: fator.compareTo(limiar) >= 0 ? 'III' : 'V',
    faltaAnual: centavos(faltaExata), faltaMensal: centavos(dividir(faltaExata, DOZE) as BigDecimal), fonte: valor.fonte,
  };
}

/** The MEI monthly amount. */
export type ResultadoMei =
  | { elegivel: false; motivo: 'acima-do-limite'; limite: BigDecimal }
  | { elegivel: true; inss: BigDecimal; icms: BigDecimal; iss: BigDecimal; total: BigDecimal; fontes: Fonte[]; valorRepetido: boolean };

/**
 * The MEI's fixed monthly amount: INSS share of the minimum wage plus the fixed ICMS (goods) and
 * ISS (services).
 * @param dados - The comparison data.
 * @param dataRef - Simulated date, YYYY-MM-DD.
 * @param receitaAnual - Yearly revenue.
 * @param atividades - Whether the MEI sells goods and/or provides services.
 * @returns The amount, or why the business is not eligible.
 */
export function calcularMei(dados: DadosComparativo, dataRef: string, receitaAnual: BigDecimal, atividades: { mercadorias: boolean; servicos: boolean }): ResultadoMei {
  const m = dados.simples.mei;
  const pegar = (serie: readonly ValorLegal[], nome: string) => valorObrigatorio(serie, dataRef, nome);
  const limite = pegar(m.limite, 'limite do MEI');
  if (receitaAnual.compareTo(limite.valor.valor) > 0) return { elegivel: false, motivo: 'acima-do-limite', limite: limite.valor.valor };
  const salario = pegar(m.salarioMinimo, 'salário mínimo');
  const pInss = pegar(m.inss, 'INSS do MEI');
  const pIcms = pegar(m.icms, 'ICMS do MEI');
  const pIss = pegar(m.iss, 'ISS do MEI');
  const inss = centavos(salario.valor.valor.multiply(pInss.valor.valor));
  const icms = atividades.mercadorias ? centavos(pIcms.valor.valor) : centavos(ZERO);
  const iss = atividades.servicos ? centavos(pIss.valor.valor) : centavos(ZERO);
  return {
    elegivel: true, inss, icms, iss, total: inss.add(icms).add(iss),
    fontes: [salario.valor.fonte, pInss.valor.fonte, pIcms.valor.fonte, pIss.valor.fonte],
    valorRepetido: [limite, salario, pInss, pIcms, pIss].some((p) => p.repetido),
  };
}
