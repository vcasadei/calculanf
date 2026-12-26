/**
 * The year-by-year comparison of today's consumption taxes and the new ones, in the two readings
 * the owner chose (same final price and same net amount) and with the business customer's credit
 * (spec `legacy-vs-new-comparison`, design decisions 6 and 7).
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import { dividir } from '../engine/arredondamento.ts';
import { centavos, valorObrigatorio, type DadosComparativo } from './dados.ts';
import { estimarLegado, type AvisoLegado, type Regime, type ResultadoLegado } from './legado.ts';
import type { Atividade, CalcularNovo, ComponentesLegado, EntradaNovo, ResultadoNovo } from './novo.ts';
import { calcularDas, parcelaConsumoDas, type ResultadoDas, type ResultadoFatorR } from './simples.ts';
import { anoDaTransicao, PRIMEIRO_ANO, ULTIMO_ANO, type AnoTransicao } from './transicao.ts';

const ZERO = Big(0);
const UM = Big(1);
const CENTAVO = Big('0.01');

/** Who the customers are. */
export type Clientes = 'empresas' | 'misto' | 'consumidores';

/** Inputs of the comparison. */
export interface EntradaComparacao {
  regime: Regime;
  uf: string;
  /** IBGE code of the municipality. */
  municipio: number;
  atividade: Atividade;
  /** The monthly amount the visitor typed. */
  valor: BigDecimal;
  /** Monthly purchases that give credit (goods for resale and inputs). */
  compras: BigDecimal;
  aliquotaIss: BigDecimal | null;
  aliquotaIcms: BigDecimal | null;
  aliquotaIpi: BigDecimal | null;
  /** Only for the Simples Nacional. */
  simples: {
    anexo: 'I' | 'II' | 'III' | 'IV' | 'V';
    rbt12: BigDecimal;
    cbsIbsForaDoDas: boolean;
    /** The RBT12 is the average of the months of activity times 12 (fewer than 12 months). */
    proporcional?: boolean;
    /** Monthly payroll with pró-labore (fator R and Annex IV CPP); null when unknown. */
    folhaMes?: BigDecimal | null;
    /** The kind of revenue of the official table, when the visitor chose one. */
    tipoReceita?: string;
    /** The fator R that chose the annex, when it applies and the payroll is known. */
    fatorR?: ResultadoFatorR | null;
  } | null;
  clientes: Clientes;
  /** The business customers' usual regime; null when the visitor answered "Não sei". */
  regimeCliente: Regime | null;
  /** Fixed ISS of a professional society, per month (see `EntradaLegado.issFixoMensal`). */
  issFixoMensal?: BigDecimal | null;
  /** CBS/IBS rates edited by the visitor, percentage points, by year. */
  aliquotasEditadas?: Record<number, EntradaNovo['aliquotasEditadas']>;
}

/** Taxes of one operation value in one year. */
export interface Tributacao {
  /** Value of the operation, legacy taxes included, CBS/IBS not included. */
  valorOperacao: BigDecimal;
  /** Legacy taxes outside the Simples, or null in the Simples. */
  legado: ResultadoLegado | null;
  /** DAS in the Simples, or null outside it. */
  das: Extract<ResultadoDas, { elegivel: true }> | null;
  /** Today's consumption taxes inside the value (legacy estimate or consumption share of the DAS). */
  impostosAntigos: BigDecimal;
  /** CBS and IBS from the engine, or null when the year has none or the DAS includes them. */
  novo: ResultadoNovo | null;
  /** CBS and IBS of the year are a test: shown, not added to the burden. */
  novoInformativo: boolean;
  /** Taxes the burden counts: old ones plus CBS/IBS when not informative. */
  totalImpostos: BigDecimal;
  /** What the customer pays: value plus CBS/IBS (when not informative). */
  preco: BigDecimal;
  /** What the business keeps: price minus the taxes counted. */
  empresaFica: BigDecimal;
}

/** The business customer's credit and net cost. */
export interface CreditoCliente {
  credito: BigDecimal;
  custoLiquido: BigDecimal;
  /** The customer's regime was assumed ("Não sei" → Lucro Presumido). */
  regimeSuposto: boolean;
  /** ICMS credit assumes the goods are bought for resale or industrialization. */
  supoeRevenda: boolean;
}

/** One year of the comparison. */
export interface AnoComparado {
  ano: number;
  transicao: AnoTransicao;
  /** Main reading: the customer pays the typed amount every year. */
  mesmoPreco: Tributacao;
  /** Second reading: the business keeps today's net amount every year. */
  mesmoLiquido: Tributacao;
  /** Customer credit in the main reading, when customers are companies. */
  creditoCliente: CreditoCliente | null;
}

/** Result of the comparison. */
export interface ResultadoComparacao {
  anos: AnoComparado[];
  /** Today (2026, whose effective burden is today's system) and 2033, main reading. */
  hoje: Tributacao;
  ano2033: Tributacao;
  /** Taxes in 2033 minus today, in reais and as a fraction of today. */
  diferenca: BigDecimal;
  diferencaPercentual: BigDecimal | null;
  avisos: AvisoLegado[];
  /** Not eligible to the Simples: the reason, and no years calculated. */
  inelegivel: Extract<ResultadoDas, { elegivel: false }> | null;
  /** How the Simples annex and 12-month revenue were found; null outside the Simples. */
  simples?: { tipoReceita: string | null; fatorR: ResultadoFatorR | null; proporcional: boolean } | null;
}

/** Thrown when a reading cannot be matched to the cent. */
export class SemConvergenciaError extends Error {}

function soma(...v: BigDecimal[]): BigDecimal {
  return v.reduce((a, b) => a.add(b), ZERO);
}

function componentes(legado: ResultadoLegado | null): ComponentesLegado {
  const v = (t: string) => legado?.parcelas.find((p) => p.tributo === t)?.valor ?? ZERO;
  return { icms: v('ICMS'), iss: v('ISS'), pis: v('PIS'), cofins: v('COFINS') };
}

/**
 * Taxes of one operation value in one year.
 * @param dados - The comparison data.
 * @param calcularNovo - The new-system calculation.
 * @param e - The inputs.
 * @param ano - The year's schedule.
 * @param valorOperacao - Value of the operation, legacy taxes included.
 * @returns The year's taxes.
 */
export function tributar(dados: DadosComparativo, calcularNovo: CalcularNovo, e: EntradaComparacao, ano: AnoTransicao, valor: BigDecimal): Tributacao {
  const valorOperacao = centavos(valor);
  const data = `${String(ano.anoRegras)}-07-01`;
  let legado: ResultadoLegado | null = null;
  let das: Tributacao['das'] = null;
  let impostosAntigos: BigDecimal;
  let novo: ResultadoNovo | null = null;
  const mercadorias = e.atividade.tipo === 'mercadorias' ? valorOperacao : ZERO;
  const servicos = e.atividade.tipo === 'servicos' ? valorOperacao : ZERO;

  if (e.regime === 'simples') {
    if (e.simples === null) throw new RangeError('Simples: faltam o anexo e a receita de 12 meses');
    const r = calcularDas(dados, {
      data, anexo: e.simples.anexo, rbt12: { valor: e.simples.rbt12, proporcional: e.simples.proporcional ?? false }, receitaMes: valorOperacao, folhaMes: e.simples.folhaMes ?? null,
      cbsIbsForaDoDas: e.simples.cbsIbsForaDoDas && !ano.sistemaAtual && ano.aliquotas !== null,
    });
    if (!r.elegivel) throw new RangeError('Simples: receita acima do limite');
    das = r;
    impostosAntigos = parcelaConsumoDas(r);
    // Test rates do not apply to the Simples (LC 214/2025, art. 348, III, "c"); from 2027 CBS/IBS
    // are inside the DAS unless the business pays them outside.
    if (r.cbsIbsForaDoDas) novo = calcularNovo({ ano, municipio: e.municipio, uf: e.uf, atividade: e.atividade, valor: valorOperacao, componentes: componentes(null), aliquotasEditadas: e.aliquotasEditadas?.[ano.ano] });
  } else {
    legado = estimarLegado(dados, {
      data, regime: e.regime, uf: e.uf, mercadorias, servicos, compras: e.compras, aliquotaIss: e.aliquotaIss,
      aliquotaIcms: e.aliquotaIcms, aliquotaIpi: e.aliquotaIpi, fatorIcmsIss: ano.fatorIcmsIss, pisCofins: ano.pisCofins, ipi: ano.ipi, issFixoMensal: e.issFixoMensal ?? null,
    });
    impostosAntigos = legado.total;
    if (ano.cbsIbs) novo = calcularNovo({ ano, municipio: e.municipio, uf: e.uf, atividade: e.atividade, valor: valorOperacao, componentes: componentes(legado), aliquotasEditadas: e.aliquotasEditadas?.[ano.ano] });
  }
  const novoInformativo = novo !== null && ano.testeInformativo;
  const novoContado = novo === null || novoInformativo ? ZERO : novo.total;
  const totalImpostos = impostosAntigos.add(novoContado);
  const preco = valorOperacao.add(novoContado);
  return { valorOperacao, legado, das, impostosAntigos, novo, novoInformativo, totalImpostos, preco, empresaFica: preco.subtract(totalImpostos) };
}

/**
 * Finds, to the cent, the operation value whose `medida` equals the target: secant steps from a
 * proportional guess (taxes are close to linear in the value), then cent-by-cent corrections.
 */
function ajustar(alvo: BigDecimal, calcular: (v: BigDecimal) => Tributacao, medida: (t: Tributacao) => BigDecimal, chute: BigDecimal): Tributacao {
  let anterior: Tributacao | null = null;
  let t = calcular(centavos(chute));
  for (let i = 0; i < 8; i++) {
    const falta = alvo.subtract(medida(t));
    if (falta.compareTo(ZERO) === 0) return t;
    let passo = falta;
    if (anterior !== null) {
      const dv = t.valorOperacao.subtract(anterior.valorOperacao);
      const dm = medida(t).subtract(medida(anterior));
      if (dv.compareTo(ZERO) !== 0 && dm.compareTo(ZERO) !== 0) passo = falta.multiply(dividir(dv, dm) as BigDecimal);
    }
    passo = centavos(passo);
    if (passo.compareTo(ZERO) === 0) passo = falta.compareTo(ZERO) > 0 ? CENTAVO : CENTAVO.negate();
    anterior = t;
    t = calcular(t.valorOperacao.add(passo));
  }
  if (alvo.subtract(medida(t)).abs().compareTo(CENTAVO) <= 0) return t;
  throw new SemConvergenciaError(`não foi possível chegar a ${alvo.toPlainString()} centavo a centavo`);
}

function proporcao(parte: BigDecimal, todo: BigDecimal): BigDecimal {
  return todo.compareTo(ZERO) === 0 ? ZERO : (dividir(parte, todo) as BigDecimal);
}

/**
 * The year's taxes when the customer pays the typed amount (main reading): the operation value is
 * adjusted so that it plus CBS/IBS equals the amount, to the cent.
 * @param dados - The comparison data.
 * @param calcularNovo - The new-system calculation.
 * @param e - The inputs; `e.valor` is the price the customer pays.
 * @param ano - The year's schedule.
 * @returns The year's taxes at the same final price.
 * @throws {SemConvergenciaError} When the price cannot be matched to the cent.
 */
export function tributarMesmoPreco(dados: DadosComparativo, calcularNovo: CalcularNovo, e: EntradaComparacao, ano: AnoTransicao): Tributacao {
  const calcular = (v: BigDecimal) => tributar(dados, calcularNovo, e, ano, v);
  const sonda = calcular(e.valor);
  const taxaNova = proporcao(sonda.preco.subtract(sonda.valorOperacao), sonda.valorOperacao);
  return ajustar(e.valor, calcular, (t) => t.preco, dividir(e.valor, UM.add(taxaNova)) as BigDecimal);
}

/**
 * The customer's credit (design decision 7): today PIS/COFINS only for a Lucro Real customer and
 * ICMS on goods for a customer outside the Simples; CBS/IBS the same for Lucro Presumido and Lucro
 * Real customers. A customer in the Simples takes no credit.
 * @param dados - The comparison data.
 * @param e - The inputs (customers and their regime).
 * @param ano - The year's schedule.
 * @param t - The year's taxes.
 * @returns The credit and the customer's net cost, or null when customers are consumers.
 */
export function creditoCliente(dados: DadosComparativo, e: EntradaComparacao, ano: AnoTransicao, t: Tributacao): CreditoCliente | null {
  if (e.clientes === 'consumidores') return null;
  const regime = e.regimeCliente ?? 'presumido';
  let credito = ZERO;
  let supoeRevenda = false;
  if (regime !== 'simples') {
    if (regime === 'real' && ano.pisCofins) {
      const data = `${String(ano.anoRegras)}-07-01`;
      const pis = valorObrigatorio(dados.legado.pisNaoCumulativo, data, 'PIS').valor.valor;
      const cofins = valorObrigatorio(dados.legado.cofinsNaoCumulativo, data, 'COFINS').valor.valor;
      credito = credito.add(centavos(t.valorOperacao.multiply(pis.add(cofins))));
    }
    // A served meal is neither resold nor gives CBS/IBS credit to the customer.
    if (e.atividade.semCreditoCliente === true) return { credito, custoLiquido: t.preco.subtract(credito), regimeSuposto: e.regimeCliente === null, supoeRevenda };
    if (e.atividade.tipo === 'mercadorias') {
      const icms = t.das === null ? (t.legado?.parcelas.find((p) => p.tributo === 'ICMS')?.debito ?? ZERO) : (t.das.tributos.ICMS ?? ZERO);
      if (icms.compareTo(ZERO) > 0) supoeRevenda = true;
      credito = credito.add(icms);
    }
    if (t.novo !== null && !t.novoInformativo) credito = credito.add(t.novo.total);
    if (t.das !== null && !t.das.cbsIbsForaDoDas) credito = credito.add(soma(t.das.tributos.CBS ?? ZERO, t.das.tributos.IBS ?? ZERO));
  }
  return { credito, custoLiquido: t.preco.subtract(credito), regimeSuposto: e.regimeCliente === null, supoeRevenda };
}

/**
 * Compares the visitor's situation year by year from 2026 to 2033.
 * @param dados - The comparison data.
 * @param calcularNovo - The new-system calculation (the official engine in the site).
 * @param e - The inputs.
 * @returns Every year in both readings, the customer credit and the today-versus-2033 conclusion.
 */
export function comparar(dados: DadosComparativo, calcularNovo: CalcularNovo, e: EntradaComparacao): ResultadoComparacao {
  if (e.regime === 'simples' && e.simples !== null) {
    const r = calcularDas(dados, { data: `${String(PRIMEIRO_ANO)}-07-01`, anexo: e.simples.anexo, rbt12: { valor: e.simples.rbt12, proporcional: false }, receitaMes: e.valor, cbsIbsForaDoDas: false });
    if (!r.elegivel) return { anos: [], hoje: null as never, ano2033: null as never, diferenca: ZERO, diferencaPercentual: null, avisos: [], inelegivel: r };
  }
  const hojeAno = anoDaTransicao(dados, PRIMEIRO_ANO);
  const hoje = tributar(dados, calcularNovo, e, hojeAno, e.valor);
  const liquidoHoje = hoje.empresaFica;
  const avisos = new Set<AvisoLegado>();
  const anos: AnoComparado[] = [];
  for (let a = PRIMEIRO_ANO; a <= ULTIMO_ANO; a++) {
    const ano = anoDaTransicao(dados, a);
    const calcular = (v: BigDecimal) => tributar(dados, calcularNovo, e, ano, v);
    const sonda = calcular(e.valor);
    const taxaAntiga = proporcao(sonda.impostosAntigos, sonda.valorOperacao);
    const mesmoPreco = tributarMesmoPreco(dados, calcularNovo, e, ano);
    const mesmoLiquido = ajustar(liquidoHoje, calcular, (t) => t.empresaFica, dividir(liquidoHoje, UM.subtract(taxaAntiga)) as BigDecimal);
    for (const t of [mesmoPreco, mesmoLiquido]) for (const av of t.legado?.avisos ?? []) avisos.add(av);
    if (mesmoPreco.das?.valorRepetido === true) avisos.add('valor-repetido');
    const al = ano.aliquotas;
    if (al !== null && [al.cbs, al.ibsEstadual, al.ibsMunicipal].some((x) => x.tipo === 'referencia')) avisos.add('aliquota-referencia');
    anos.push({ ano: a, transicao: ano, mesmoPreco, mesmoLiquido, creditoCliente: creditoCliente(dados, e, ano, mesmoPreco) });
  }
  const ano2033 = (anos[anos.length - 1] as AnoComparado).mesmoPreco;
  const diferenca = ano2033.totalImpostos.subtract(hoje.totalImpostos);
  return {
    anos, hoje, ano2033, diferenca,
    diferencaPercentual: hoje.totalImpostos.compareTo(ZERO) === 0 ? null : (dividir(diferenca, hoje.totalImpostos)),
    avisos: [...avisos], inelegivel: null,
    simples: e.simples === null ? null : { tipoReceita: e.simples.tipoReceita ?? null, fatorR: e.simples.fatorR ?? null, proporcional: e.simples.proporcional ?? false },
  };
}
