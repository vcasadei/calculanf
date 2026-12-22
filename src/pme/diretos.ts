/**
 * The company's direct taxes: IRPJ and CSLL in Lucro Presumido, and the INSS on pró-labore and
 * payroll (spec `direct-taxes-calculation`). Amounts are per month; the simulation assumes equal
 * months (design decision 3), so the quarterly IRPJ additional is the monthly excess × 10%.
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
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

  const baseIrpj = centavos(receitaMes.multiply(presIrpj.valor));
  const baseCsll = centavos(receitaMes.multiply(presCsll.valor));
  const irpj = centavos(baseIrpj.multiply(aIrpj.valor));
  const excesso = baseIrpj.subtract(limite.valor);
  const adicional = excesso.compareTo(ZERO) > 0 ? centavos(excesso.multiply(aAdicional.valor)) : ZERO;
  const csll = centavos(baseCsll.multiply(aCsll.valor));
  const passos: Passo[] = [
    { rotulo: 'Lucro presumido para o IRPJ', base: receitaMes, aliquota: presIrpj.valor, valor: baseIrpj, fonte: presIrpj.fonte },
    { rotulo: 'IRPJ', base: baseIrpj, aliquota: aIrpj.valor, valor: irpj, fonte: aIrpj.fonte },
  ];
  if (adicional.compareTo(ZERO) > 0) passos.push({ rotulo: 'Adicional do IRPJ, sobre o que passa de R$ 20.000,00 por mês', base: excesso, aliquota: aAdicional.valor, valor: adicional, fonte: aAdicional.fonte });
  passos.push(
    { rotulo: 'Lucro presumido para a CSLL', base: receitaMes, aliquota: presCsll.valor, valor: baseCsll, fonte: presCsll.fonte },
    { rotulo: 'CSLL', base: baseCsll, aliquota: aCsll.valor, valor: csll, fonte: aCsll.fonte },
  );
  return { irpj, adicional, csll, total: irpj.add(adicional).add(csll), baseIrpj, passos };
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
