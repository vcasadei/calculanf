/**
 * The company's direct taxes: IRPJ and CSLL in Lucro Presumido, and the INSS on pró-labore and
 * payroll (spec `direct-taxes-calculation`). Amounts are per month; the simulation assumes equal
 * months (design decision 3), so the quarterly IRPJ additional is the monthly excess × 10%.
 */
import { Big, RoundingMode, type BigDecimal } from 'bigdecimal.js';
import { centavos, valorObrigatorio, type Fonte, type ValorLegal } from '../comparativo/dados.ts';
import type { DadosPme } from './dados.ts';

const ZERO = Big(0);
const DOZE = Big(12);

/** One step of a calculation, shown in the result. */
export interface Passo {
  rotulo: string;
  base: BigDecimal;
  /** Rate applied, fraction; null when the step is not a rate (a ceiling, a subtraction). */
  aliquota: BigDecimal | null;
  valor: BigDecimal;
  fonte: Fonte;
}

/** Reads values valid on a date and remembers whether one had to be repeated. */
export class Leitor {
  /** A value of an earlier period was repeated (owner decision: say it may change). */
  repetidos = new Set<string>();

  /** Simulated date, YYYY-MM-DD. */
  readonly data: string;

  /** @param data - Simulated date, YYYY-MM-DD. */
  constructor(data: string) {
    this.data = data;
  }

  /**
   * The value valid on the date, or the latest one repeated.
   * @param serie - The values of one series.
   * @param nome - Name shown when the value is repeated.
   * @returns The value with its source.
   */
  pegar(serie: readonly ValorLegal[], nome: string): ValorLegal {
    const { valor, repetido } = valorObrigatorio(serie, this.data, nome);
    if (repetido) this.repetidos.add(nome);
    return valor;
  }
}

/** What the company sells, for the presumption percentages. */
export interface AtividadePresumido {
  tipo: 'mercadorias' | 'servicos';
  /** Professions regulated by law (doctors, lawyers, accountants…), excluded from the 16% IRPJ. */
  profissaoRegulamentada: boolean;
}

/** IRPJ and CSLL of a month in Lucro Presumido. */
export interface ResultadoPresumido {
  irpj: BigDecimal;
  adicional: BigDecimal;
  csll: BigDecimal;
  total: BigDecimal;
  /** Presumed profit of IRPJ (base of the exempt profit, decision D1). */
  baseIrpj: BigDecimal;
  passos: Passo[];
}

/**
 * IRPJ and CSLL of a month in Lucro Presumido: the activity's presumption on revenue, 15%, the 10%
 * additional on the presumed profit above R$ 20.000,00 a month, and the CSLL presumption at 9%.
 * Services up to R$ 120.000,00 a year presume 16% for IRPJ, except regulated professions (D7).
 * On the part of the revenue above R$ 5 milhões a year, the presumptions grow by the LC 224/2025
 * increase (10%, 20% from LC 239/2026), read as relative: 32% × 1,2 = 38,4% (company design, decision 8).
 * @param dados - The simulator's data.
 * @param leitor - Reads the values of the simulated date.
 * @param atividade - What the company sells.
 * @param receitaMes - Monthly revenue (CBS and IBS not included).
 * @returns The taxes and their steps.
 */
export function calcularPresumido(dados: DadosPme, leitor: Leitor, atividade: AtividadePresumido, receitaMes: BigDecimal): ResultadoPresumido {
  const d = dados.diretos;
  const servicos = atividade.tipo === 'servicos';
  const limitePequeno = leitor.pegar(d.limiteServicosPequenos, 'limite de R$ 120 mil para serviços');
  const pequeno = servicos && !atividade.profissaoRegulamentada && receitaMes.multiply(DOZE).compareTo(limitePequeno.valor) <= 0;
  const presIrpj = leitor.pegar(servicos ? (pequeno ? d.presuncaoIrpj.servicosPequenos : d.presuncaoIrpj.servicos) : d.presuncaoIrpj.mercadorias, 'presunção do IRPJ');
  const presCsll = leitor.pegar(servicos ? d.presuncaoCsll.servicos : d.presuncaoCsll.mercadorias, 'presunção da CSLL');
  const aIrpj = leitor.pegar(d.irpj, 'alíquota do IRPJ');
  const aAdicional = leitor.pegar(d.adicionalIrpj, 'adicional do IRPJ');
  const limite = leitor.pegar(d.limiteAdicionalMensal, 'limite do adicional do IRPJ');
  const aCsll = leitor.pegar(d.csll, 'alíquota da CSLL');

  const limiteAcr = leitor.pegar(d.limiteAcrescimoAnual, 'limite do acréscimo de presunção');
  const excessoMes = receitaMes.subtract(limiteAcr.valor.divide(DOZE, 10, RoundingMode.HALF_EVEN));
  const temAcrescimo = excessoMes.compareTo(ZERO) > 0;
  const acrIrpj = temAcrescimo ? leitor.pegar(d.acrescimoPresuncaoIrpj, 'acréscimo da presunção do IRPJ') : null;
  const acrCsll = temAcrescimo ? leitor.pegar(d.acrescimoPresuncaoCsll, 'acréscimo da presunção da CSLL') : null;
  const extraIrpj = acrIrpj === null ? ZERO : centavos(excessoMes.multiply(presIrpj.valor).multiply(acrIrpj.valor));
  const extraCsll = acrCsll === null ? ZERO : centavos(excessoMes.multiply(presCsll.valor).multiply(acrCsll.valor));
  const baseIrpj = centavos(receitaMes.multiply(presIrpj.valor)).add(extraIrpj);
  const baseCsll = centavos(receitaMes.multiply(presCsll.valor)).add(extraCsll);
  const irpj = centavos(baseIrpj.multiply(aIrpj.valor));
  const excesso = baseIrpj.subtract(limite.valor);
  const adicional = excesso.compareTo(ZERO) > 0 ? centavos(excesso.multiply(aAdicional.valor)) : ZERO;
  const csll = centavos(baseCsll.multiply(aCsll.valor));
  const passos: Passo[] = [
    { rotulo: 'Lucro presumido para o IRPJ', base: receitaMes, aliquota: presIrpj.valor, valor: baseIrpj.subtract(extraIrpj), fonte: presIrpj.fonte },
  ];
  if (acrIrpj !== null) passos.push({ rotulo: 'Acréscimo da presunção do IRPJ sobre a receita acima de R$ 5 milhões por ano', base: excessoMes, aliquota: presIrpj.valor.multiply(acrIrpj.valor), valor: extraIrpj, fonte: acrIrpj.fonte });
  passos.push(
    { rotulo: 'IRPJ', base: baseIrpj, aliquota: aIrpj.valor, valor: irpj, fonte: aIrpj.fonte },
  );
  if (adicional.compareTo(ZERO) > 0) passos.push({ rotulo: 'Adicional do IRPJ, sobre o que passa de R$ 20.000,00 por mês', base: excesso, aliquota: aAdicional.valor, valor: adicional, fonte: aAdicional.fonte });
  passos.push({ rotulo: 'Lucro presumido para a CSLL', base: receitaMes, aliquota: presCsll.valor, valor: baseCsll.subtract(extraCsll), fonte: presCsll.fonte });
  if (acrCsll !== null) passos.push({ rotulo: 'Acréscimo da presunção da CSLL sobre a receita acima de R$ 5 milhões por ano', base: excessoMes, aliquota: presCsll.valor.multiply(acrCsll.valor), valor: extraCsll, fonte: acrCsll.fonte });
  passos.push({ rotulo: 'CSLL', base: baseCsll, aliquota: aCsll.valor, valor: csll, fonte: aCsll.fonte });
  return { irpj, adicional, csll, total: irpj.add(adicional).add(csll), baseIrpj, passos };
}

/** IRPJ and CSLL of a year in Lucro Real. */
export interface ResultadoReal {
  /** Profit before IRPJ and CSLL, as given. */
  lucro: BigDecimal;
  /** Past losses used this year (at most 30% of the profit). */
  compensado: BigDecimal;
  /** Taxable profit: profit − compensation; zero on a loss. */
  base: BigDecimal;
  irpj: BigDecimal;
  adicional: BigDecimal;
  csll: BigDecimal;
  total: BigDecimal;
  /** The profit is zero or negative: nothing is due and the loss carries forward (not simulated). */
  prejuizo: boolean;
  passos: Passo[];
}

/**
 * IRPJ and CSLL of a year in Lucro Real annual (spec `direct-taxes-calculation`, "IRPJ and CSLL in
 * Lucro Real"): past losses offset up to 30% of the profit, IRPJ 15% on the taxable profit, the
 * 10% additional on the part above R$ 20.000,00 × 12 and CSLL 9%. Additions and exclusions of the
 * Lalur are not simulated (company design, non-goals).
 * @param dados - The simulator's data.
 * @param leitor - Reads the values of the simulated date.
 * @param lucroAno - Profit of the year before IRPJ and CSLL.
 * @param prejuizoAnterior - Past losses available to offset (zero when none).
 * @returns The taxes and their steps.
 */
export function calcularReal(dados: DadosPme, leitor: Leitor, lucroAno: BigDecimal, prejuizoAnterior: BigDecimal): ResultadoReal {
  const d = dados.diretos;
  const aIrpj = leitor.pegar(d.irpj, 'alíquota do IRPJ');
  const aAdicional = leitor.pegar(d.adicionalIrpj, 'adicional do IRPJ');
  const limite = leitor.pegar(d.limiteAdicionalMensal, 'limite do adicional do IRPJ');
  const aCsll = leitor.pegar(d.csll, 'alíquota da CSLL');
  if (lucroAno.compareTo(ZERO) <= 0) {
    return { lucro: lucroAno, compensado: ZERO, base: ZERO, irpj: ZERO, adicional: ZERO, csll: ZERO, total: ZERO, prejuizo: true, passos: [
      { rotulo: 'Sem lucro no ano: IRPJ e CSLL zerados', base: lucroAno, aliquota: null, valor: ZERO, fonte: aIrpj.fonte },
    ] };
  }
  const passos: Passo[] = [];
  let compensado = ZERO;
  if (prejuizoAnterior.compareTo(ZERO) > 0) {
    const trava = leitor.pegar(d.limiteCompensacao, 'limite de compensação de prejuízo');
    const maximo = centavos(lucroAno.multiply(trava.valor));
    compensado = prejuizoAnterior.compareTo(maximo) < 0 ? prejuizoAnterior : maximo;
    passos.push({ rotulo: 'Compensação de prejuízos anteriores (até 30% do lucro)', base: lucroAno, aliquota: trava.valor, valor: compensado, fonte: trava.fonte });
  }
  const base = lucroAno.subtract(compensado);
  const irpj = centavos(base.multiply(aIrpj.valor));
  const excesso = base.subtract(limite.valor.multiply(DOZE));
  const adicional = excesso.compareTo(ZERO) > 0 ? centavos(excesso.multiply(aAdicional.valor)) : ZERO;
  const csll = centavos(base.multiply(aCsll.valor));
  passos.push({ rotulo: 'IRPJ sobre o lucro real', base, aliquota: aIrpj.valor, valor: irpj, fonte: aIrpj.fonte });
  if (adicional.compareTo(ZERO) > 0) passos.push({ rotulo: 'Adicional do IRPJ, sobre o que passa de R$ 240.000,00 no ano', base: excesso, aliquota: aAdicional.valor, valor: adicional, fonte: aAdicional.fonte });
  passos.push({ rotulo: 'CSLL sobre o lucro real', base, aliquota: aCsll.valor, valor: csll, fonte: aCsll.fonte });
  return { lucro: lucroAno, compensado, base, irpj, adicional, csll, total: irpj.add(adicional).add(csll), prejuizo: false, passos };
}

/**
 * The employer's INSS: 20% of the pró-labore and of the employees' payroll, with no ceiling.
 * Due outside the Simples and, in the Simples, only in Annex IV (LC 123/2006, art. 18, § 5º-C).
 * Third-party contributions and RAT are not considered (decision D10).
 * @param dados - The simulator's data.
 * @param leitor - Reads the values of the simulated date.
 * @param prolabore - Monthly pró-labore.
 * @param folha - Monthly payroll of employees.
 * @returns The contribution and its step.
 */
export function inssPatronal(dados: DadosPme, leitor: Leitor, prolabore: BigDecimal, folha: BigDecimal): Passo {
  const a = leitor.pegar(dados.diretos.inssPatronal, 'INSS da empresa');
  const base = prolabore.add(folha);
  return { rotulo: 'INSS da empresa sobre pró-labore e folha', base, aliquota: a.valor, valor: centavos(base.multiply(a.valor)), fonte: a.fonte };
}

/**
 * The partner's own INSS on the pró-labore: 11% up to the ceiling, withheld by the company, in
 * every option but the MEI (decision D5).
 * @param dados - The simulator's data.
 * @param leitor - Reads the values of the simulated date.
 * @param prolabore - Monthly pró-labore.
 * @returns The contribution and its steps (the ceiling, when it applies).
 */
export function inssSocio(dados: DadosPme, leitor: Leitor, prolabore: BigDecimal): { valor: BigDecimal; passos: Passo[] } {
  const a = leitor.pegar(dados.diretos.inssSocio, 'INSS do sócio');
  const teto = leitor.pegar(dados.diretos.tetoInss, 'teto do INSS');
  const base = prolabore.compareTo(teto.valor) > 0 ? teto.valor : prolabore;
  const valor = centavos(base.multiply(a.valor));
  const passos: Passo[] = [];
  if (base !== prolabore) passos.push({ rotulo: 'Pró-labore limitado ao teto do INSS', base: prolabore, aliquota: null, valor: base, fonte: teto.fonte });
  passos.push({ rotulo: 'INSS do sócio', base, aliquota: a.valor, valor, fonte: a.fonte });
  return { valor, passos };
}
