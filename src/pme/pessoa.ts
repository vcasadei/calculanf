/**
 * The owner's taxes as a person: income tax on the pró-labore and the rules on distributed
 * profit (spec `owner-income`, decisions D1 to D4).
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import { centavos, valorObrigatorio, type Fonte } from '../comparativo/dados.ts';
import type { DadosPme } from './dados.ts';
import type { Leitor, Passo } from './diretos.ts';

const ZERO = Big(0);
const DOZE = Big(12);

/** Income tax withheld on the pró-labore of a month. */
export interface ResultadoIrpf {
  /** Income after deductions. */
  base: BigDecimal;
  /** Tax by the table, before the Lei 15.270/2025 reduction. */
  imposto: BigDecimal;
  reducao: BigDecimal;
  /** Tax due. */
  valor: BigDecimal;
  /** The simplified discount was larger than the legal deductions. */
  simplificado: boolean;
  passos: Passo[];
}

const max = (a: BigDecimal, b: BigDecimal): BigDecimal => (a.compareTo(b) >= 0 ? a : b);
const min = (a: BigDecimal, b: BigDecimal): BigDecimal => (a.compareTo(b) <= 0 ? a : b);

/**
 * Monthly income tax on the pró-labore: legal deductions (the owner's INSS and the dependents)
 * or the simplified discount, whichever is larger; the progressive table; then the reduction of
 * Lei 15.270/2025, calculated on the gross income (Lei 9.250/1995, art. 3º-A).
 * @param dados - The simulator's data.
 * @param leitor - Reads the values of the simulated date.
 * @param prolabore - Monthly pró-labore (gross).
 * @param inss - The owner's INSS on it.
 * @param dependentes - Number of dependents.
 * @returns The tax and its steps.
 */
export function irpfProlabore(dados: DadosPme, leitor: Leitor, prolabore: BigDecimal, inss: BigDecimal, dependentes: number): ResultadoIrpf {
  const p = dados.pessoa;
  const porDependente = leitor.pegar(p.dependente, 'dedução por dependente');
  const desconto = leitor.pegar(p.descontoSimplificado, 'desconto simplificado');
  const { valor: tabela, repetido } = valorObrigatorio(p.irpfMensal, leitor.data, 'tabela do IRPF');
  if (repetido) leitor.repetidos.add('tabela do IRPF');
  const legais = inss.add(porDependente.valor.multiply(Big(dependentes)));
  const simplificado = desconto.valor.compareTo(legais) > 0;
  const deducao = simplificado ? desconto.valor : legais;
  const base = max(prolabore.subtract(deducao), ZERO);
  const faixa = tabela.faixas.find((f) => f.ate === null || base.compareTo(f.ate) <= 0);
  // The validation keeps the last bracket open, so a bracket is always found.
  if (faixa === undefined) throw new RangeError('tabela do IRPF sem a última faixa aberta');
  const imposto = max(centavos(base.multiply(faixa.aliquota).subtract(faixa.deducao)), ZERO);

  let reducao = ZERO;
  let fonteReducao: Fonte | null = null;
  const r = p.reducao.find((x) => x.inicio <= leitor.data && (x.fim === null || leitor.data <= x.fim));
  if (r !== undefined) {
    fonteReducao = r.fonte;
    if (prolabore.compareTo(r.isencaoAte) <= 0) reducao = min(imposto, r.reducaoMaxima);
    else if (prolabore.compareTo(r.faseAte) <= 0) reducao = min(imposto, max(centavos(r.constante.subtract(r.coeficiente.multiply(prolabore))), ZERO));
  }
  const passos: Passo[] = [
    { rotulo: simplificado ? 'Desconto simplificado (maior que INSS e dependentes)' : 'Deduções: INSS do sócio e dependentes', base: prolabore, aliquota: null, valor: deducao, fonte: simplificado ? desconto.fonte : porDependente.fonte },
    { rotulo: 'IRPF pela tabela mensal', base, aliquota: faixa.aliquota, valor: imposto, fonte: tabela.fonte },
  ];
  if (fonteReducao !== null && reducao.compareTo(ZERO) > 0) passos.push({ rotulo: 'Redução da Lei 15.270/2025, sobre o pró-labore bruto', base: prolabore, aliquota: null, valor: reducao.negate(), fonte: fonteReducao });
  return { base, imposto, reducao, valor: imposto.subtract(reducao), simplificado, passos };
}

/** How the company is taxed, for the exempt limit of distributed profit. */
export type BaseIsencao =
  | { regime: 'presumido'; lucroPresumido: BigDecimal; tributos: BigDecimal }
  | { regime: 'simples'; receita: BigDecimal; presuncao: BigDecimal; irpjDoDas: BigDecimal };

/** Warnings about the distributed profit. */
export type AvisoLucro = 'lucro-acima-do-isento' | 'retencao-dividendos' | 'irpfm-possivel' | 'prejuizo';

/** The profit paid to the owner in a month and its tax. */
export interface ResultadoLucro {
  lucro: BigDecimal;
  /** Exempt limit without full bookkeeping. */
  isento: BigDecimal;
  /** 10% withheld when the month's profit is above the threshold (decision D4). */
  retencao: BigDecimal;
  avisos: AvisoLucro[];
  passos: Passo[];
}

const FONTE_ISENCAO_PRESUMIDO: Fonte = { norma: 'Receita Federal, Perguntas e Respostas PJ 2025', artigo: 'cap. XIII, pergunta 026 (IN RFB 1.700/2017, art. 238)', url: 'https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/perguntas-e-respostas/ecf/perguntas-e-respostas-da-pessoa-juridica-2025.pdf' };
const FONTE_ISENCAO_SIMPLES: Fonte = { norma: 'LC 123/2006', artigo: 'art. 14, § 1º (Perguntas e Respostas IRPF 2026, pergunta 183)', url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm' };

/**
 * The profit left after the company's taxes and costs, paid to the owner every month.
 * - Exempt limit without full bookkeeping: in Lucro Presumido the presumed profit minus all the
 *   company's taxes (D1); in the Simples revenue × the presumption minus the IRPJ share of the DAS
 *   (D2). Above it the result warns and recommends the accountant.
 * - 10% withheld on the whole month when it is above R$ 50.000,00 (Lei 9.250, art. 6º-A, D4).
 * - The yearly minimum tax is not calculated: above R$ 600.000,00 a year the result warns (D3).
 * @param dados - The simulator's data.
 * @param leitor - Reads the values of the simulated date.
 * @param lucroMes - Profit of the month (may be negative).
 * @param base - What sets the exempt limit.
 * @param rendaAnualSocio - Owner's yearly income from the company (pró-labore and profit).
 * @returns The profit, the exempt limit, the withholding and the warnings.
 */
export function lucroDistribuido(dados: DadosPme, leitor: Leitor, lucroMes: BigDecimal, base: BaseIsencao, rendaAnualSocio: BigDecimal): ResultadoLucro {
  const p = dados.pessoa;
  const avisos: AvisoLucro[] = [];
  const passos: Passo[] = [];
  if (lucroMes.compareTo(ZERO) < 0) avisos.push('prejuizo');
  const lucro = max(lucroMes, ZERO);
  const isento = base.regime === 'presumido'
    ? max(base.lucroPresumido.subtract(base.tributos), ZERO)
    : max(centavos(base.receita.multiply(base.presuncao)).subtract(base.irpjDoDas), ZERO);
  passos.push({ rotulo: 'Lucro isento sem contabilidade completa', base: lucro, aliquota: null, valor: isento, fonte: base.regime === 'presumido' ? FONTE_ISENCAO_PRESUMIDO : FONTE_ISENCAO_SIMPLES });
  if (lucro.compareTo(isento) > 0) avisos.push('lucro-acima-do-isento');

  const limite = leitor.pegar(p.limiteRetencaoDividendos, 'limite da retenção sobre lucros');
  const aliquota = leitor.pegar(p.retencaoDividendos, 'retenção sobre lucros');
  let retencao = ZERO;
  if (lucro.compareTo(limite.valor) > 0) {
    retencao = centavos(lucro.multiply(aliquota.valor));
    avisos.push('retencao-dividendos');
    passos.push({ rotulo: 'Retenção sobre lucro acima de R$ 50.000,00 no mês (compensável na declaração anual)', base: lucro, aliquota: aliquota.valor, valor: retencao, fonte: aliquota.fonte });
  }
  const irpfm = leitor.pegar(p.limiteIrpfm, 'limite do imposto mínimo');
  if (rendaAnualSocio.compareTo(irpfm.valor) > 0) avisos.push('irpfm-possivel');
  return { lucro, isento, retencao, avisos, passos };
}

/**
 * Yearly amount of a monthly one.
 * @param mensal - Amount per month.
 * @returns 12 × the amount.
 */
export function anual(mensal: BigDecimal): BigDecimal {
  return mensal.multiply(DOZE);
}
