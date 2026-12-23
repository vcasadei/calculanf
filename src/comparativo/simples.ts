/**
 * Simples Nacional DAS, fator R and MEI (spec `simples-nacional-calculation`), from the annex
 * tables of LC 123/2006 kept in the comparison data. The tables change by period (LC 214/2025 and
 * LC 227/2026): every calculation picks the version valid on the simulated date.
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import { dividir, ratearValorFiscal } from '../engine/arredondamento.ts';
import { centavos, valorObrigatorio, type AnexoSimples, type DadosComparativo, type FaixaSimples, type Fonte, type ValorLegal, type VersaoAnexo } from './dados.ts';
import type { AtividadeSimples } from '../data/lookups/atividades-simples.ts';

const ZERO = Big(0);
const DOZE = Big(12);

/** 12-month revenue used to find the bracket. */
export interface Rbt12 {
  valor: BigDecimal;
  /** Calculated by the start-of-activity rule (fewer than 12 months in the window). */
  proporcional: boolean;
}

/** How many months the RBT12 window stands before the period, on a date. */
export interface DeslocamentoRbt12 {
  /** 0 until 2026; 1 from 2027 (the 12 months before the previous month). */
  meses: number;
  fonte: Fonte;
  /** The value of an earlier period was repeated. */
  repetido: boolean;
}

/**
 * The RBT12 window rule valid on a date. Until 2026 the RBT12 is the revenue of the 12 months
 * before the period (LC 123/2006, art. 18, § 1º); from 2027 it is the revenue of the 12 months
 * before the previous month (new wording by LC 214/2025, art. 517). The same shift applies to the
 * payroll of the fator R (art. 18, §§ 5º-K and 24), which {@link calcularFatorR} receives ready.
 * @param dados - The comparison data.
 * @param dataRef - Simulated date, YYYY-MM-DD.
 * @returns The number of months to skip before the window, and its source.
 */
export function deslocamentoRbt12(dados: DadosComparativo, dataRef: string): DeslocamentoRbt12 {
  const { valor, repetido } = valorObrigatorio(dados.simples.rbt12MesesDeslocados, dataRef, 'janela do RBT12');
  return { meses: valor.valor.intValueExact(), fonte: valor.fonte, repetido };
}

/**
 * The 12-month revenue (RBT12). The window ends `mesesDeslocados` months before the period (see
 * {@link deslocamentoRbt12}): the most recent months of `anteriores` are skipped. With fewer than
 * 12 months in the window, LC 123/2006 (art. 18, § 2º) uses the average of those months times 12,
 * and with none the month's own revenue times 12.
 * @param anteriores - Revenue of the previous months, oldest first; the last one is the month just before the period.
 * @param receitaMes - Revenue of the month being calculated.
 * @param mesesDeslocados - Months skipped between the window and the period (0 until 2026, 1 from 2027).
 * @returns The RBT12 and whether it is proportional.
 */
export function calcularRbt12(anteriores: readonly BigDecimal[], receitaMes: BigDecimal, mesesDeslocados = 0): Rbt12 {
  const janela = anteriores.slice(0, anteriores.length - mesesDeslocados);
  if (janela.length >= 12) {
    return { valor: janela.slice(-12).reduce((a, b) => a.add(b), ZERO), proporcional: false };
  }
  if (janela.length === 0) return { valor: receitaMes.multiply(DOZE), proporcional: true };
  const soma = janela.reduce((a, b) => a.add(b), ZERO);
  return { valor: (dividir(soma, Big(janela.length)) as BigDecimal).multiply(DOZE), proporcional: true };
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
 * The table of an annex valid on a date. After the last period the latest table is repeated and
 * `repetido` is true (owner decision: repeat the current value and warn).
 * @param anexo - The annex.
 * @param dataRef - Simulated date, YYYY-MM-DD.
 * @returns The table and whether it was repeated from an earlier period.
 * @throws {RangeError} When the date is before every table of the annex.
 */
export function versaoDoAnexo(anexo: AnexoSimples, dataRef: string): { valor: VersaoAnexo; repetido: boolean } {
  return valorObrigatorio(anexo.versoes, dataRef, `Simples: tabela do anexo ${anexo.nome}`);
}

function localizar(anexo: AnexoSimples, versao: VersaoAnexo, rbt12: BigDecimal): { aliquota: AliquotaSimples; faixa: FaixaSimples } {
  const indice = versao.faixas.findIndex((f) => rbt12.compareTo(f.ate) <= 0);
  if (indice < 0) throw new RangeError(`Simples: receita acima da última faixa do anexo ${anexo.nome}`);
  const f = versao.faixas[indice] as FaixaSimples;
  const efetiva = rbt12.compareTo(ZERO) === 0 ? f.nominal : (dividir(rbt12.multiply(f.nominal).subtract(f.deducao), rbt12) as BigDecimal);
  return { aliquota: { faixa: indice + 1, nominal: f.nominal, deducao: f.deducao, efetiva }, faixa: f };
}

/**
 * Finds the bracket of an annex for a 12-month revenue, in the table valid on the date, and
 * computes the effective rate.
 * @param anexo - The annex.
 * @param rbt12 - 12-month revenue, within the Simples limit.
 * @param dataRef - Simulated date, YYYY-MM-DD.
 * @returns The bracket and rates.
 * @throws {RangeError} When the revenue is above the last bracket or no table covers the date.
 */
export function aliquotaEfetiva(anexo: AnexoSimples, rbt12: BigDecimal, dataRef: string): AliquotaSimples {
  return localizar(anexo, versaoDoAnexo(anexo, dataRef).valor, rbt12).aliquota;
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
  /** Monthly payroll with pró-labore, for the CPP that Annex IV pays outside the DAS; null when unknown. */
  folhaMes?: BigDecimal | null;
}

/** The employer's INSS (CPP) that Annex IV pays outside the DAS. */
export interface CppForaDoDas {
  aliquota: BigDecimal;
  /** Rate × payroll, in cents; null when the payroll is unknown. */
  valor: BigDecimal | null;
  fonte: Fonte;
}

/** The 12-month revenue is above the sub-limit: ICMS and ISS leave the DAS and are not calculated (information only). */
export interface AcimaDoSublimite {
  sublimite: BigDecimal;
  fonte: Fonte;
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
      /** The ISS cap of the bracket applied: ISS fixed at the cap, the rest by the cap's coefficients. */
      tetoIss: boolean;
      /** CBS and IBS left out of the DAS, to be calculated by the engine. */
      cbsIbsForaDoDas: boolean;
      /** Annex IV: the CPP is paid outside the DAS; null in the other annexes. */
      cppForaDoDas: CppForaDoDas | null;
      /** Above the sub-limit; the ICMS/ISS paid outside the DAS is not calculated. */
      acimaDoSublimite: AcimaDoSublimite | null;
      fontes: Fonte[];
      /** A parameter of an earlier period was repeated. */
      valorRepetido: boolean;
    };

const CBS_IBS = ['CBS', 'IBS'];

/**
 * Exact amount of each tax in the DAS. Normally the effective rate times the bracket's split.
 * Above the ISS cap's effective rate (Annexes III and IV, 5th bracket), the ISS is the cap times
 * the revenue and each other tax gets (effective rate − cap) times its coefficient; the law's
 * rounding gap between the coefficients and 100% goes to the tax with the largest coefficient
 * (LC 123/2006, art. 18, § 1º-B, II).
 */
function partilhar(faixa: FaixaSimples, efetiva: BigDecimal, receita: BigDecimal): { exatos: Record<string, BigDecimal>; tetoIss: boolean } {
  const total = receita.multiply(efetiva);
  const teto = faixa.tetoIss;
  if (teto === undefined || efetiva.compareTo(teto.limiteEfetiva) <= 0) {
    return { exatos: Object.fromEntries(Object.entries(faixa.percentuais).map(([t, p]) => [t, total.multiply(p)])), tetoIss: false };
  }
  const resto = receita.multiply(efetiva.subtract(teto.teto));
  const exatos: Record<string, BigDecimal> = {};
  let maior: [string, BigDecimal] = ['ISS', ZERO];
  let soma = ZERO;
  for (const t of Object.keys(faixa.percentuais)) {
    const coeficiente = teto.percentuais[t];
    const valor = coeficiente === undefined ? receita.multiply(teto.teto) : resto.multiply(coeficiente);
    if (coeficiente !== undefined && coeficiente.compareTo(maior[1]) > 0) maior = [t, coeficiente];
    exatos[t] = valor;
    soma = soma.add(valor);
  }
  exatos[maior[0]] = (exatos[maior[0]] as BigDecimal).add(total.subtract(soma));
  return { exatos, tetoIss: true };
}

/**
 * Calculates the DAS of a month: bracket, effective rate, amount and split by tax, with the annex
 * table valid on the date. In Annex IV it also gives the CPP paid outside the DAS (LC 123/2006,
 * art. 18, § 5º-C). Above the sub-limit, the annex tables already leave ICMS and ISS out of the DAS;
 * what the business pays for them outside the DAS is not calculated, only flagged (owner decision,
 * 23/12/2026: information only).
 * @param dados - The comparison data.
 * @param e - The inputs.
 * @returns The DAS, or why the business is not eligible.
 * @throws {RangeError} When the annex, or a table of it for the date, is not in the data.
 */
export function calcularDas(dados: DadosComparativo, e: EntradaDas): ResultadoDas {
  const limite = valorObrigatorio(dados.simples.limite, e.data, 'limite do Simples');
  if (e.rbt12.valor.compareTo(limite.valor.valor) > 0) {
    return { elegivel: false, motivo: 'acima-do-limite', limite: limite.valor.valor, fonte: limite.valor.fonte };
  }
  const anexo = dados.simples.anexos.find((a) => a.nome === e.anexo);
  if (anexo === undefined) throw new RangeError(`Simples: o anexo ${e.anexo} não está nos dados`);
  const versao = versaoDoAnexo(anexo, e.data);
  const { aliquota, faixa } = localizar(anexo, versao.valor, e.rbt12.valor);
  const { exatos, tetoIss } = partilhar(faixa, aliquota.efetiva, e.receitaMes);
  const nomes = Object.keys(exatos).filter((t) => !(e.cbsIbsForaDoDas && CBS_IBS.includes(t)));
  const partes = ratearValorFiscal(nomes.map((t) => exatos[t] as BigDecimal));
  const tributos = Object.fromEntries(nomes.map((t, i) => [t, partes[i] as BigDecimal]));
  const das = partes.reduce((a, b) => a.add(b), ZERO);
  let cppForaDoDas: CppForaDoDas | null = null;
  let repetido = limite.repetido || versao.repetido;
  if (e.anexo === 'IV') {
    const cpp = valorObrigatorio(dados.simples.cppAnexoIV, e.data, 'CPP do Anexo IV');
    const folha = e.folhaMes ?? null;
    cppForaDoDas = { aliquota: cpp.valor.valor, valor: folha === null ? null : centavos(folha.multiply(cpp.valor.valor)), fonte: cpp.valor.fonte };
    repetido ||= cpp.repetido;
  }
  const sub = valorObrigatorio(dados.simples.sublimite, e.data, 'sublimite do Simples');
  const acimaDoSublimite = e.rbt12.valor.compareTo(sub.valor.valor) > 0 ? { sublimite: sub.valor.valor, fonte: sub.valor.fonte } : null;
  return {
    elegivel: true, anexo: e.anexo, rbt12: e.rbt12, aliquota, das, tributos, tetoIss, cbsIbsForaDoDas: e.cbsIbsForaDoDas,
    cppForaDoDas, acimaDoSublimite, fontes: [versao.valor.fonte, limite.valor.fonte], valorRepetido: repetido,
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
 * Fator R: payroll of the 12-month window (pró-labore and charges included) ÷ RBT12. Annex III
 * when it reaches the threshold (28%), Annex V otherwise. Both amounts come from the same window
 * as the RBT12, shifted one month from 2027 (see {@link deslocamentoRbt12}).
 * @param dados - The comparison data.
 * @param dataRef - Simulated date, YYYY-MM-DD.
 * @param folha12 - Payroll of the 12-month window.
 * @param rbt12 - Revenue of the 12-month window, above zero.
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

/** The MEI monthly amount, in cents. */
export type ResultadoMei =
  | { elegivel: false; motivo: 'acima-do-limite'; limite: BigDecimal }
  | {
      elegivel: true;
      inss: BigDecimal;
      icms: BigDecimal;
      iss: BigDecimal;
      /** Fixed CBS (zero before 2027). */
      cbs: BigDecimal;
      /** Fixed IBS (zero before 2027). */
      ibs: BigDecimal;
      total: BigDecimal;
      fontes: Fonte[];
      valorRepetido: boolean;
    };

/**
 * The MEI's fixed monthly amount: INSS share of the minimum wage, the fixed ICMS (goods) and ISS
 * (services), and from 2027 the fixed CBS and IBS of Annex VII of LC 123/2006, paid by every MEI.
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
  // CBS and IBS exist only from their first period; before it they are zero, not an error.
  const desde = (serie: readonly ValorLegal[], nome: string) => (serie.some((v) => v.inicio <= dataRef) ? pegar(serie, nome) : null);
  const salario = pegar(m.salarioMinimo, 'salário mínimo');
  const pInss = pegar(m.inss, 'INSS do MEI');
  const pIcms = pegar(m.icms, 'ICMS do MEI');
  const pIss = pegar(m.iss, 'ISS do MEI');
  const pCbs = desde(m.cbs, 'CBS do MEI');
  const pIbs = desde(m.ibs, 'IBS do MEI');
  const inss = centavos(salario.valor.valor.multiply(pInss.valor.valor));
  const icms = centavos(atividades.mercadorias ? pIcms.valor.valor : ZERO);
  const iss = centavos(atividades.servicos ? pIss.valor.valor : ZERO);
  const cbs = centavos(pCbs === null ? ZERO : pCbs.valor.valor);
  const ibs = centavos(pIbs === null ? ZERO : pIbs.valor.valor);
  const usados = [limite, salario, pInss, pIcms, pIss, pCbs, pIbs].filter((p) => p !== null);
  return {
    elegivel: true, inss, icms, iss, cbs, ibs, total: inss.add(icms).add(iss).add(cbs).add(ibs),
    fontes: usados.slice(1).map((p) => p.valor.fonte),
    valorRepetido: usados.some((p) => p.repetido),
  };
}

/** The annex of a kind of revenue, and the fator R when it decides the annex. */
export interface AnexoEscolhido {
  anexo: AnexoSimples['nome'];
  /** Null when the kind of revenue is not subject to the fator R. */
  fatorR: ResultadoFatorR | null;
  /** The fator R applies but the payroll is unknown: the annex without it was used. */
  semFolha: boolean;
}

/**
 * The annex of a kind of revenue of the official table `ATIVIDADE_SIMPLES_NACIONAL` (owner
 * decision, 23/12/2026): its annex, or, for the kinds subject to the fator R, Annex III when the
 * payroll reaches the threshold and the annex without it otherwise. Without the payroll, the
 * annex without the fator R is used and flagged.
 * @param dados - The comparison data.
 * @param dataRef - Simulated date, YYYY-MM-DD.
 * @param atividade - The kind of revenue, from the official table.
 * @param folha12 - Payroll of 12 months with pró-labore, or null when unknown.
 * @param rbt12 - 12-month revenue.
 * @returns The annex, and the fator R when it was used.
 */
export function anexoDaAtividade(dados: DadosComparativo, dataRef: string, atividade: AtividadeSimples, folha12: BigDecimal | null, rbt12: BigDecimal): AnexoEscolhido {
  if (atividade.anexoComFatorR === null) return { anexo: atividade.anexo, fatorR: null, semFolha: false };
  if (folha12 === null || rbt12.compareTo(ZERO) <= 0) return { anexo: atividade.anexo, fatorR: null, semFolha: true };
  const fatorR = calcularFatorR(dados, dataRef, folha12, rbt12);
  return { anexo: fatorR.anexo === 'III' ? atividade.anexoComFatorR : atividade.anexo, fatorR, semFolha: false };
}
