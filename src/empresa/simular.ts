/**
 * The company simulator (change add-company-simulator): Lucro Presumido and Lucro Real for one
 * year, with CBS/IBS credits by supplier type, ranked, and the 2026–2033 view. Amounts are yearly;
 * consumption taxes are computed for a typical month (revenue ÷ 12) and multiplied by 12, as in the
 * small business simulator.
 */
import { Big, RoundingMode, type BigDecimal } from 'bigdecimal.js';
import { dividir } from '../engine/arredondamento.ts';
import { tributarMesmoPreco, type Clientes, type EntradaComparacao } from '../comparativo/comparar.ts';
import { centavos, type AnexoSimples, type DadosComparativo, type FaixaSimples, type Fonte } from '../comparativo/dados.ts';
import type { Regime } from '../comparativo/legado.ts';
import type { Atividade, CalcularNovo } from '../comparativo/novo.ts';
import { calcularDas, type ResultadoDas } from '../comparativo/simples.ts';
import { anoDaTransicao, PRIMEIRO_ANO, type AliquotasPorAno, type AnoTransicao } from '../comparativo/transicao.ts';
import type { DadosPme } from '../pme/dados.ts';
import { calcularPresumido, calcularReal, inssPatronal, inssSocio, Leitor, type Passo } from '../pme/diretos.ts';
import type { Anexo } from '../pme/opcoes.ts';

const ZERO = Big(0);
const DOZE = Big(12);
const UM = Big(1);

/** The two regimes compared. */
export type RegimeEmpresa = 'presumido' | 'real';

/** Names of the regimes, as the result shows them. */
export const NOMES_REGIMES: Record<RegimeEmpresa, string> = { presumido: 'Lucro Presumido', real: 'Lucro Real' };

/** Yearly purchases and expenses by supplier type (spec "Credits by supplier type"). */
export interface ComprasPorFornecedor {
  /** Suppliers in the regular regime: full CBS/IBS credit. */
  regular: BigDecimal;
  /** Simples suppliers paying CBS/IBS outside the DAS: full credit. */
  simplesFora: BigDecimal;
  /** Simples suppliers paying CBS/IBS inside the DAS: credit of the CBS/IBS share of the DAS only. */
  simplesDentro: BigDecimal;
  /** Purchases that give no credit (individuals, exempt items…). */
  semCredito: BigDecimal;
}

/** Share of the revenue in one activity (rate category). */
export interface Venda {
  atividade: Atividade;
  /** Fraction of the revenue, 0 to 1; the shares add up to 1. */
  parte: BigDecimal;
}

/** The visitor's company. All amounts are yearly. */
export interface EntradaEmpresa {
  vendas: readonly Venda[];
  /** Professions regulated by law, for the Presumido presumption. */
  profissaoRegulamentada: boolean;
  uf: string;
  municipio: number;
  /** What customers pay in a year. */
  receitaAno: BigDecimal;
  compras: ComprasPorFornecedor;
  /** Annex assumed for Simples suppliers inside the DAS (design Q3). */
  anexoFornecedorSimples: Anexo;
  folhaAno: BigDecimal;
  prolaboreAno: BigDecimal;
  /** Profit before IRPJ and CSLL; null when the visitor does not know it (break-even margin). */
  lucroAno: BigDecimal | null;
  /** Past losses available to offset in Lucro Real. */
  prejuizoAnterior: BigDecimal;
  aliquotaIss: BigDecimal | null;
  aliquotaIcms: BigDecimal | null;
  clientes: Clientes;
  regimeCliente: Regime | null;
  regimeAtual: RegimeEmpresa | null;
  aliquotasEditadas?: AliquotasPorAno;
}

/** The common data of a simulation. */
export interface ContextoEmpresa {
  comparativo: DadosComparativo;
  pme: DadosPme;
  calcularNovo: CalcularNovo;
}

/** One tax line of a regime in the result (yearly). */
export interface Linha {
  tributo: string;
  valor: BigDecimal;
  /** The same amount in both regimes (INSS; CBS/IBS from 2027). */
  igualNosDois?: boolean;
}

/** The credit on purchases of one supplier type (yearly). */
export interface CreditoFornecedor {
  tipo: keyof ComprasPorFornecedor;
  compras: BigDecimal;
  credito: BigDecimal;
}

/** One regime in one year. */
export interface AvaliacaoEmpresa {
  regime: RegimeEmpresa;
  ano: number;
  linhas: Linha[];
  /** CBS/IBS credits by supplier type; empty before CBS/IBS start. */
  creditos: CreditoFornecedor[];
  consumo: BigDecimal;
  diretos: BigDecimal;
  inss: BigDecimal;
  total: BigDecimal;
  /** Lucro Real: the profit was zero or negative. */
  prejuizo: boolean;
  passos: Passo[];
  repetidos: string[];
}

/** Why a regime was left out of a year. */
export interface ExclusaoEmpresa {
  regime: RegimeEmpresa;
  motivo: 'presumido-limite';
  limite: BigDecimal;
  fonte: Fonte;
}

/** One year: both regimes (when allowed), ranked. */
export interface AnoEmpresa {
  ano: number;
  ranking: AvaliacaoEmpresa[];
  exclusoes: ExclusaoEmpresa[];
  /** Cheaper regime, or null on a tie (difference up to R$ 0,01). */
  maisBarato: RegimeEmpresa | null;
  /** Yearly difference between the two, zero when only one is allowed. */
  diferenca: BigDecimal;
}

function data(ano: AnoTransicao): string {
  return `${String(ano.anoRegras)}-07-01`;
}

function porMes(v: BigDecimal): BigDecimal {
  return v.divide(DOZE, 10, RoundingMode.HALF_EVEN);
}

function creditaveisAntigos(c: ComprasPorFornecedor): BigDecimal {
  return c.regular.add(c.simplesFora).add(c.simplesDentro);
}

function entradaComparacao(e: EntradaEmpresa, regime: RegimeEmpresa, v: Venda): EntradaComparacao {
  return {
    regime, uf: e.uf, municipio: e.municipio, atividade: v.atividade, valor: centavos(porMes(e.receitaAno).multiply(v.parte)),
    compras: centavos(porMes(creditaveisAntigos(e.compras)).multiply(v.parte)), aliquotaIss: e.aliquotaIss, aliquotaIcms: e.aliquotaIcms, aliquotaIpi: null,
    simples: null, clientes: e.clientes, regimeCliente: e.regimeCliente, aliquotasEditadas: e.aliquotasEditadas,
  };
}

/**
 * CBS/IBS credit of a Simples supplier inside the DAS: the CBS and IBS shares of the DAS of the
 * supplier's annex, at its first bracket (design Q5), on the purchases.
 */
function creditoSimplesDentro(ctx: ContextoEmpresa, ano: AnoTransicao, anexo: Anexo, comprasMes: BigDecimal): BigDecimal {
  const tabela = ctx.comparativo.simples.anexos.find((a) => a.nome === anexo) as AnexoSimples;
  const faixa = (tabela.versoes[0] as AnexoSimples['versoes'][number]).faixas[0] as FaixaSimples;
  // The first bracket is always within the Simples limit, so the DAS is always eligible.
  const das = calcularDas(ctx.comparativo, { data: data(ano), anexo, rbt12: { valor: faixa.ate, proporcional: false }, receitaMes: comprasMes, cbsIbsForaDoDas: false }) as Extract<ResultadoDas, { elegivel: true }>;
  return (das.tributos.CBS ?? ZERO).add(das.tributos.IBS ?? ZERO);
}

/**
 * The credits on purchases by supplier type, per month, at the rate of the sales.
 * @param ctx - The context.
 * @param e - The company.
 * @param ano - The transition year.
 * @param aliquota - CBS/IBS rate of the sales (weighted by the shares).
 * @returns One line per supplier type with purchases.
 */
export function creditosPorFornecedor(ctx: ContextoEmpresa, e: EntradaEmpresa, ano: AnoTransicao, aliquota: BigDecimal): CreditoFornecedor[] {
  if (!ano.cbsIbs || ano.testeInformativo) return [];
  const linhas: CreditoFornecedor[] = [];
  const cheio = (tipo: 'regular' | 'simplesFora'): void => {
    const c = e.compras[tipo];
    if (c.signum() > 0) linhas.push({ tipo, compras: c, credito: centavos(centavos(porMes(c).multiply(aliquota)).multiply(DOZE)) });
  };
  cheio('regular');
  cheio('simplesFora');
  if (e.compras.simplesDentro.signum() > 0) {
    const mes = creditoSimplesDentro(ctx, ano, e.anexoFornecedorSimples, centavos(porMes(e.compras.simplesDentro)));
    linhas.push({ tipo: 'simplesDentro', compras: e.compras.simplesDentro, credito: centavos(mes.multiply(DOZE)) });
  }
  if (e.compras.semCredito.signum() > 0) linhas.push({ tipo: 'semCredito', compras: e.compras.semCredito, credito: ZERO });
  return linhas;
}

function soma(v: readonly BigDecimal[]): BigDecimal {
  return v.reduce((a, b) => a.add(b), ZERO);
}

/**
 * Evaluates one regime in one year.
 * @param ctx - The context.
 * @param e - The company.
 * @param regime - Lucro Presumido or Lucro Real.
 * @param anoNum - The year.
 * @param lucroAno - The profit to use (the visitor's, or a trial margin for the break-even).
 * @returns The yearly taxes, the credits and the steps.
 */
export function avaliarEmpresa(ctx: ContextoEmpresa, e: EntradaEmpresa, regime: RegimeEmpresa, anoNum: number, lucroAno: BigDecimal): AvaliacaoEmpresa {
  const ano = anoDaTransicao(ctx.comparativo, anoNum);
  const leitor = new Leitor(data(ano));
  const tribs = e.vendas.map((v) => ({ v, t: tributarMesmoPreco(ctx.comparativo, ctx.calcularNovo, entradaComparacao(e, regime, v), ano) }));
  const valorOperacaoMes = soma(tribs.map((x) => x.t.valorOperacao));
  const novoMes = soma(tribs.map((x) => (x.t.novo === null || x.t.novoInformativo ? ZERO : x.t.novo.total)));
  const aliquota = valorOperacaoMes.signum() === 0 ? ZERO : (dividir(novoMes, valorOperacaoMes) as BigDecimal);
  const legado = new Map<string, BigDecimal>();
  const passos: Passo[] = [];
  for (const { t } of tribs) {
    for (const p of (t.legado as NonNullable<typeof t.legado>).parcelas) {
      legado.set(p.tributo, (legado.get(p.tributo) ?? ZERO).add(p.valor));
      passos.push({ rotulo: `${p.tributo} (mês típico)`, base: p.base, aliquota: p.aliquota, valor: p.valor, fonte: p.fonte });
    }
  }
  const linhas: Linha[] = [...legado].map(([tributo, v]) => ({ tributo, valor: centavos(v.multiply(DOZE)) })).filter((l) => l.valor.signum() !== 0);
  const cbs = soma(tribs.map((x) => (x.t.novo === null || x.t.novoInformativo ? ZERO : x.t.novo.cbs)));
  const ibs = soma(tribs.map((x) => (x.t.novo === null || x.t.novoInformativo ? ZERO : x.t.novo.ibsUf.add(x.t.novo.ibsMun))));
  const creditos = creditosPorFornecedor(ctx, e, ano, aliquota);
  const credito = soma(creditos.map((c) => c.credito));
  if (cbs.signum() > 0) linhas.push({ tributo: 'CBS', valor: centavos(cbs.multiply(DOZE)), igualNosDois: true });
  if (ibs.signum() > 0) linhas.push({ tributo: 'IBS', valor: centavos(ibs.multiply(DOZE)), igualNosDois: true });
  if (credito.signum() > 0) linhas.push({ tributo: 'Crédito de CBS/IBS nas compras', valor: credito.negate(), igualNosDois: true });
  const consumo = soma(linhas.map((l) => l.valor));

  let diretos: BigDecimal;
  let prejuizo = false;
  if (regime === 'presumido') {
    const atividade = { tipo: (e.vendas[0] as Venda).atividade.tipo, profissaoRegulamentada: e.profissaoRegulamentada };
    const p = calcularPresumido(ctx.pme, leitor, atividade, valorOperacaoMes);
    diretos = centavos(p.total.multiply(DOZE));
    linhas.push({ tributo: 'IRPJ', valor: centavos(p.irpj.add(p.adicional).multiply(DOZE)) }, { tributo: 'CSLL', valor: centavos(p.csll.multiply(DOZE)) });
    passos.push(...p.passos.map((x) => ({ ...x, rotulo: `${x.rotulo} (mês típico)` })));
  } else {
    const r = calcularReal(ctx.pme, leitor, lucroAno, e.prejuizoAnterior);
    diretos = r.total;
    prejuizo = r.prejuizo;
    linhas.push({ tributo: 'IRPJ', valor: r.irpj.add(r.adicional) }, { tributo: 'CSLL', valor: r.csll });
    passos.push(...r.passos);
  }
  const patronal = inssPatronal(ctx.pme, leitor, porMes(e.prolaboreAno), porMes(e.folhaAno));
  const socio = inssSocio(ctx.pme, leitor, porMes(e.prolaboreAno));
  const inss = centavos(patronal.valor.add(socio.valor).multiply(DOZE));
  linhas.push({ tributo: 'INSS (empresa e sócio)', valor: inss, igualNosDois: true });
  passos.push(patronal, ...socio.passos);
  return {
    regime, ano: anoNum, linhas: linhas.filter((l) => l.valor.signum() !== 0), creditos, consumo, diretos, inss,
    total: consumo.add(diretos).add(inss), prejuizo, passos, repetidos: [...leitor.repetidos],
  };
}

/** Totals within R$ 0,01 a year are a tie. */
export const EMPATE_ANO = Big('0.01');

/**
 * Both regimes in one year, ranked; Presumido is left out above its yearly revenue limit.
 * @param ctx - The context.
 * @param e - The company; its profit must be known (see {@link margemDeEquilibrio} otherwise).
 * @param ano - The year.
 * @param lucroAno - The profit to use.
 * @returns The ranking, the exclusions, the cheaper regime and the difference.
 */
export function simularAnoEmpresa(ctx: ContextoEmpresa, e: EntradaEmpresa, ano: number, lucroAno: BigDecimal): AnoEmpresa {
  const leitor = new Leitor(data(anoDaTransicao(ctx.comparativo, ano)));
  const limite = leitor.pegar(ctx.pme.diretos.limitePresumidoAnual, 'limite do Lucro Presumido');
  const exclusoes: ExclusaoEmpresa[] = [];
  const regimes: RegimeEmpresa[] = ['real'];
  if (e.receitaAno.compareTo(limite.valor) > 0) exclusoes.push({ regime: 'presumido', motivo: 'presumido-limite', limite: limite.valor, fonte: limite.fonte });
  else regimes.unshift('presumido');
  const ranking = regimes.map((r) => avaliarEmpresa(ctx, e, r, ano, lucroAno)).sort((a, b) => a.total.compareTo(b.total));
  const primeiro = ranking[0] as AvaliacaoEmpresa;
  const segundo = ranking[1];
  if (segundo === undefined) return { ano, ranking, exclusoes, maisBarato: primeiro.regime, diferenca: ZERO };
  const diferenca = segundo.total.subtract(primeiro.total);
  const maisBarato = diferenca.compareTo(EMPATE_ANO) <= 0 ? null : primeiro.regime;
  return { ano, ranking, exclusoes, maisBarato, diferenca };
}

/** The break-even profit margin when the visitor does not know the profit. */
export type Equilibrio =
  | { tipo: 'margem'; margem: BigDecimal; abaixo: RegimeEmpresa; acima: RegimeEmpresa }
  | { tipo: 'sempre'; regime: RegimeEmpresa }
  | { tipo: 'so-real' };

/**
 * The profit margin (of the yearly revenue) at which Lucro Presumido and Lucro Real cost the
 * same, by bisection between 0% and 100% down to 0,01% (design decision 4). Only Lucro Real
 * depends on the profit, and its tax grows with it.
 * @param ctx - The context.
 * @param e - The company.
 * @param ano - The year.
 * @returns The margin and which regime is cheaper below and above it, or the regime that is
 *   always cheaper, or "only Lucro Real" above the Presumido limit.
 */
export function margemDeEquilibrio(ctx: ContextoEmpresa, e: EntradaEmpresa, ano: number): Equilibrio {
  const leitor = new Leitor(data(anoDaTransicao(ctx.comparativo, ano)));
  if (e.receitaAno.compareTo(leitor.pegar(ctx.pme.diretos.limitePresumidoAnual, 'limite do Lucro Presumido').valor) > 0) return { tipo: 'so-real' };
  const presumido = avaliarEmpresa(ctx, e, 'presumido', ano, ZERO).total;
  const diferenca = (m: BigDecimal): BigDecimal => avaliarEmpresa(ctx, e, 'real', ano, centavos(e.receitaAno.multiply(m))).total.subtract(presumido);
  if (diferenca(ZERO).signum() >= 0) return { tipo: 'sempre', regime: 'presumido' };
  if (diferenca(UM).signum() <= 0) return { tipo: 'sempre', regime: 'real' };
  let baixo = ZERO;
  let alto = UM;
  const passo = Big('0.0001');
  while (alto.subtract(baixo).compareTo(passo) > 0) {
    const meio = baixo.add(alto).divide(Big(2), 10, RoundingMode.HALF_EVEN);
    if (diferenca(meio).signum() < 0) baixo = meio;
    else alto = meio;
  }
  return { tipo: 'margem', margem: alto.setScale(4, RoundingMode.HALF_EVEN), abaixo: 'real', acima: 'presumido' };
}

/** Years of the transition view. */
export const ANOS_EMPRESA: readonly number[] = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];

/** The full simulation. */
export interface ResultadoEmpresa {
  ano: number;
  principal: AnoEmpresa | null;
  equilibrio: Equilibrio | null;
  anos: AnoEmpresa[];
  /** Years whose cheaper regime differs from the year before. */
  trocas: number[];
}

/**
 * Simulates the chosen year and the 2026–2033 view. With an unknown profit, the result is the
 * break-even margin of the chosen year, and the view uses no profit (only exclusions).
 * @param ctx - The context.
 * @param e - The company.
 * @param ano - The chosen year (2026 to 2033).
 * @returns The chosen year, the margin when the profit is unknown, every year and the switches.
 */
export function simularEmpresa(ctx: ContextoEmpresa, e: EntradaEmpresa, ano: number): ResultadoEmpresa {
  if (ano < PRIMEIRO_ANO) throw new RangeError('simulador de empresas: o ano começa em 2026');
  if (e.lucroAno === null) return { ano, principal: null, equilibrio: margemDeEquilibrio(ctx, e, ano), anos: [], trocas: [] };
  const lucro = e.lucroAno;
  const anos = ANOS_EMPRESA.map((a) => simularAnoEmpresa(ctx, e, a, lucro));
  const trocas = anos.filter((a, i) => i > 0 && a.maisBarato !== null && anos[i - 1]?.maisBarato !== null && a.maisBarato !== anos[i - 1]?.maisBarato).map((a) => a.ano);
  return { ano, principal: anos.find((a) => a.ano === ano) ?? simularAnoEmpresa(ctx, e, ano, lucro), equilibrio: null, anos, trocas };
}
