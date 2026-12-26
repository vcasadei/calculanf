/**
 * One way of paying taxes (MEI, Simples with CBS/IBS inside or outside the DAS, Lucro Presumido)
 * in one year at one pró-labore: the consumption taxes from the comparison at the same final
 * price, the company's direct taxes and the owner's taxes (design decisions 2 to 4).
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import { dividir } from '../engine/arredondamento.ts';
import { creditoCliente, tributarMesmoPreco, type Clientes, type EntradaComparacao, type Tributacao } from '../comparativo/comparar.ts';
import { centavos, valorObrigatorio, type DadosComparativo, type Fonte } from '../comparativo/dados.ts';
import type { Regime } from '../comparativo/legado.ts';
import type { Atividade, CalcularNovo } from '../comparativo/novo.ts';
import { calcularFatorR, calcularMei, type ResultadoMei } from '../comparativo/simples.ts';
import { anoDaTransicao, type AliquotasPorAno, type AnoTransicao } from '../comparativo/transicao.ts';
import type { DadosPme } from './dados.ts';
import { calcularPresumido, inssPatronal, inssSocio, Leitor, type Passo } from './diretos.ts';
import { irpfProlabore, lucroDistribuido, type AvisoLucro, type ResultadoIrpf, type ResultadoLucro } from './pessoa.ts';

const ZERO = Big(0);
const DOZE = Big(12);

/** The options compared. */
export type OpcaoId = 'mei' | 'simples-dentro' | 'simples-fora' | 'presumido';

/** Names of the options, as the result shows them. */
export const NOMES_OPCOES: Record<OpcaoId, string> = {
  'mei': 'MEI',
  'simples-dentro': 'Simples Nacional com IBS/CBS dentro do DAS',
  'simples-fora': 'Simples Nacional com IBS/CBS por fora',
  'presumido': 'Lucro Presumido',
};

/** Annexes of the Simples. */
export type Anexo = 'I' | 'II' | 'III' | 'IV' | 'V';

/** The visitor's situation. */
export interface EntradaPme {
  atividade: Atividade;
  /** Professions regulated by law: no 16% IRPJ presumption (D7). */
  profissaoRegulamentada: boolean;
  uf: string;
  /** IBGE code of the municipality. */
  municipio: number;
  /** What customers pay per month. */
  receitaMes: BigDecimal;
  /** Revenue of the last 12 months; null assumes 12 × the monthly revenue. */
  rbt12: BigDecimal | null;
  /** Monthly payroll of employees (without the owner's pró-labore). */
  folhaMes: BigDecimal;
  /** Other monthly costs (rent, suppliers…), for the profit left to distribute (P3). */
  custosMes: BigDecimal;
  /** Monthly purchases that give credit: ICMS today, CBS/IBS from 2027 outside the DAS (P2). */
  comprasMes: BigDecimal;
  /** The annex of the activity; with the fator R, III or V is chosen by the payroll. */
  anexo: Anexo;
  fatorR: boolean;
  aliquotaIss: BigDecimal | null;
  aliquotaIcms: BigDecimal | null;
  /** Fixed ISS of a professional society, per month, in Lucro Presumido. */
  issFixoMensal: BigDecimal | null;
  clientes: Clientes;
  /** Share of revenue from companies that take credit, fraction 0 to 1. */
  parteEmpresas: BigDecimal;
  regimeCliente: Regime | null;
  dependentes: number;
  /** The pró-labore the visitor pays today; null when not given ("Não sei" = minimum wage). */
  prolaboreAtual: BigDecimal | null;
  /** How the business pays today, when known. */
  opcaoAtual: OpcaoId | null;
  /** The activity is allowed in the MEI, with no partner and at most the employees the law allows. */
  podeMei: boolean;
  aliquotasEditadas?: AliquotasPorAno;
}

/** The common parts of every evaluation, with a cache of the consumption taxes. */
export interface Contexto {
  comparativo: DadosComparativo;
  pme: DadosPme;
  calcularNovo: CalcularNovo;
  /** Consumption taxes of each input by option, annex and year: they do not depend on the pró-labore. */
  cache: WeakMap<EntradaPme, Map<string, Tributacao>>;
}

/**
 * Builds the context of a simulation.
 * @param comparativo - The comparison's data.
 * @param pme - The simulator's data.
 * @param calcularNovo - The new-system calculation (the official engine in the site).
 * @returns The context, with an empty cache.
 */
export function criarContexto(comparativo: DadosComparativo, pme: DadosPme, calcularNovo: CalcularNovo): Contexto {
  return { comparativo, pme, calcularNovo, cache: new WeakMap() };
}

/** One tax of the company in the result. */
export interface LinhaTributo {
  tributo: string;
  valor: BigDecimal;
}

/** Warnings an evaluation adds to the result. */
export type AvisoOpcao = AvisoLucro | 'credito-compras' | 'prazo-por-fora' | 'valor-repetido' | 'aliquota-referencia';

/** One option in one year at one pró-labore. All amounts are per month. */
export interface Avaliacao {
  opcao: OpcaoId;
  ano: number;
  prolabore: BigDecimal;
  /** Annex used in the Simples (by the fator R when it applies). */
  anexo: Anexo | null;
  /** Payroll ÷ revenue, when the fator R applies. */
  fatorR: BigDecimal | null;
  /** The company's taxes, by tax, after the CBS/IBS credit on purchases. */
  empresa: LinhaTributo[];
  totalEmpresa: BigDecimal;
  creditoCompras: BigDecimal;
  inssSocio: BigDecimal;
  irpf: ResultadoIrpf | null;
  lucro: ResultadoLucro;
  /** Company taxes + owner's INSS + income tax + tax on profit: what the options are ranked by. */
  total: BigDecimal;
  /** What the owner keeps: pró-labore − INSS − income tax + profit − tax on profit. */
  rendaLiquida: BigDecimal;
  /** Business customers' credit on what they pay (× the business share), when there are any. */
  creditoClientes: BigDecimal | null;
  passos: Passo[];
  avisos: AvisoOpcao[];
  /** Names of the parameters repeated from an earlier year. */
  repetidos: string[];
}

function dataDoAno(ano: AnoTransicao): string {
  return `${String(ano.anoRegras)}-07-01`;
}

/**
 * The minimum wage of a year (the floor of the pró-labore), repeated when not set yet.
 * @param ctx - The context.
 * @param ano - The simulated year.
 * @returns The minimum wage and whether it was repeated.
 */
export function salarioMinimo(ctx: Contexto, ano: number): { valor: BigDecimal; repetido: boolean; fonte: Fonte } {
  const r = valorObrigatorio(ctx.comparativo.simples.mei.salarioMinimo, dataDoAno(anoDaTransicao(ctx.comparativo, ano)), 'salário mínimo');
  return { valor: r.valor.valor, repetido: r.repetido, fonte: r.valor.fonte };
}

/**
 * Revenue of the last 12 months used by the Simples and the fator R.
 * @param e - The inputs.
 * @returns The given RBT12, or 12 × the monthly revenue when it is not given or is zero: a company
 * starting its activity uses the monthly average × 12 (LC 123/2006, art. 18, § 2º).
 */
export function rbt12De(e: EntradaPme): BigDecimal {
  return e.rbt12 === null || e.rbt12.signum() === 0 ? e.receitaMes.multiply(DOZE) : e.rbt12;
}

function entradaComparacao(e: EntradaPme, opcao: 'simples-dentro' | 'simples-fora' | 'presumido', anexo: Anexo): EntradaComparacao {
  return {
    regime: opcao === 'presumido' ? 'presumido' : 'simples', uf: e.uf, municipio: e.municipio, atividade: e.atividade, valor: e.receitaMes,
    compras: e.comprasMes, aliquotaIss: e.aliquotaIss, aliquotaIcms: e.aliquotaIcms, aliquotaIpi: null,
    simples: opcao === 'presumido' ? null : { anexo, rbt12: rbt12De(e), cbsIbsForaDoDas: opcao === 'simples-fora' },
    clientes: e.clientes, regimeCliente: e.regimeCliente, issFixoMensal: opcao === 'presumido' ? e.issFixoMensal : null,
    aliquotasEditadas: e.aliquotasEditadas,
  };
}

function consumo(ctx: Contexto, e: EntradaPme, opcao: 'simples-dentro' | 'simples-fora' | 'presumido', anexo: Anexo, ano: AnoTransicao): Tributacao {
  let porEntrada = ctx.cache.get(e);
  if (porEntrada === undefined) {
    porEntrada = new Map();
    ctx.cache.set(e, porEntrada);
  }
  const chave = `${opcao}|${anexo}|${String(ano.ano)}`;
  let t = porEntrada.get(chave);
  if (t === undefined) {
    t = tributarMesmoPreco(ctx.comparativo, ctx.calcularNovo, entradaComparacao(e, opcao, anexo), ano);
    porEntrada.set(chave, t);
  }
  return t;
}

/** Presumption of the exempt profit in the Simples and the MEI: Lei 9.249, art. 15 (8% goods, 32% services). */
function presuncaoSimples(ctx: Contexto, leitor: Leitor, e: EntradaPme): BigDecimal {
  const p = ctx.pme.diretos.presuncaoIrpj;
  return leitor.pegar(e.atividade.tipo === 'servicos' ? p.servicos : p.mercadorias, 'presunção do IRPJ').valor;
}

function somaLinhas(linhas: readonly LinhaTributo[]): BigDecimal {
  return linhas.reduce((a, l) => a.add(l.valor), ZERO);
}

function fechar(
  ctx: Contexto, e: EntradaPme, leitor: Leitor, base: Omit<Avaliacao, 'total' | 'rendaLiquida' | 'lucro' | 'inssSocio' | 'irpf' | 'totalEmpresa' | 'avisos' | 'repetidos'> & { avisos: AvisoOpcao[] },
  isencao: Parameters<typeof lucroDistribuido>[3], socio: boolean,
): Avaliacao {
  const totalEmpresa = somaLinhas(base.empresa);
  const p = base.prolabore;
  const inss = socio ? inssSocio(ctx.pme, leitor, p) : { valor: ZERO, passos: [] };
  const irpf = socio ? irpfProlabore(ctx.pme, leitor, p, inss.valor, e.dependentes) : null;
  const lucroMes = e.receitaMes.subtract(totalEmpresa).subtract(p).subtract(e.folhaMes).subtract(e.custosMes);
  const lucro = lucroDistribuido(ctx.pme, leitor, lucroMes, isencao, p.add(lucroMes).multiply(DOZE));
  const irpfValor = irpf?.valor ?? ZERO;
  const total = totalEmpresa.add(inss.valor).add(irpfValor).add(lucro.retencao);
  const rendaLiquida = p.subtract(inss.valor).subtract(irpfValor).add(lucro.lucro).subtract(lucro.retencao);
  const avisos = [...new Set([...base.avisos, ...lucro.avisos, ...(leitor.repetidos.size > 0 ? ['valor-repetido' as const] : [])])];
  return {
    ...base, totalEmpresa, inssSocio: inss.valor, irpf, lucro, total, rendaLiquida,
    passos: [...base.passos, ...inss.passos, ...(irpf?.passos ?? []), ...lucro.passos], avisos, repetidos: [...leitor.repetidos],
  };
}

function creditoDosClientes(ctx: Contexto, e: EntradaPme, opcao: 'simples-dentro' | 'simples-fora' | 'presumido', anexo: Anexo, ano: AnoTransicao, t: Tributacao): BigDecimal | null {
  const c = creditoCliente(ctx.comparativo, entradaComparacao(e, opcao, anexo), ano, t);
  return c === null ? null : centavos(c.credito.multiply(e.parteEmpresas));
}

function avaliarMei(ctx: Contexto, e: EntradaPme, ano: AnoTransicao, leitor: Leitor): Avaliacao {
  const mei = calcularMei(ctx.comparativo, leitor.data, e.receitaMes.multiply(DOZE), { mercadorias: e.atividade.tipo === 'mercadorias', servicos: e.atividade.tipo === 'servicos' }) as Extract<ResultadoMei, { elegivel: true }>;
  const empresa: LinhaTributo[] = [
    { tributo: 'INSS do MEI', valor: mei.inss }, { tributo: 'ICMS', valor: mei.icms }, { tributo: 'ISS', valor: mei.iss },
    { tributo: 'CBS', valor: mei.cbs }, { tributo: 'IBS', valor: mei.ibs },
  ].filter((l) => l.valor.compareTo(ZERO) > 0);
  const passos: Passo[] = empresa.map((l) => ({ rotulo: `${l.tributo} (valor fixo do MEI)`, base: e.receitaMes, aliquota: null, valor: l.valor, fonte: mei.fontes[0] as Fonte }));
  const avisos: AvisoOpcao[] = mei.valorRepetido ? ['valor-repetido'] : [];
  const credito = e.clientes === 'consumidores' ? null : ZERO;
  return fechar(ctx, e, leitor, {
    opcao: 'mei', ano: ano.ano, prolabore: ZERO, anexo: null, fatorR: null, empresa, creditoCompras: ZERO, creditoClientes: credito, passos, avisos,
  }, { regime: 'simples', receita: e.receitaMes, presuncao: presuncaoSimples(ctx, leitor, e), irpjDoDas: ZERO }, false);
}

function creditoNasCompras(e: EntradaPme, t: Tributacao): BigDecimal {
  if (t.novo === null || t.novoInformativo || e.comprasMes.compareTo(ZERO) <= 0 || t.valorOperacao.compareTo(ZERO) === 0) return ZERO;
  return centavos(e.comprasMes.multiply(dividir(t.novo.total, t.valorOperacao) as BigDecimal));
}

function linhasNovo(t: Tributacao, credito: BigDecimal): LinhaTributo[] {
  if (t.novo === null || t.novoInformativo) return [];
  const linhas = [{ tributo: 'CBS', valor: t.novo.cbs }, { tributo: 'IBS', valor: t.novo.ibsUf.add(t.novo.ibsMun) }];
  if (credito.compareTo(ZERO) > 0) linhas.push({ tributo: 'Crédito de CBS/IBS nas compras', valor: credito.negate() });
  return linhas;
}

function avaliarSimples(ctx: Contexto, e: EntradaPme, opcao: 'simples-dentro' | 'simples-fora', ano: AnoTransicao, leitor: Leitor, prolabore: BigDecimal): Avaliacao {
  let anexo = e.anexo;
  let fator: BigDecimal | null = null;
  const passos: Passo[] = [];
  if (e.fatorR) {
    const r = calcularFatorR(ctx.comparativo, leitor.data, prolabore.add(e.folhaMes).multiply(DOZE), rbt12De(e));
    anexo = r.anexo;
    fator = r.fator;
    passos.push({ rotulo: `Fator R: folha ÷ receita de 12 meses (Anexo ${r.anexo})`, base: rbt12De(e), aliquota: r.fator, valor: prolabore.add(e.folhaMes).multiply(DOZE), fonte: r.fonte });
  }
  const t = consumo(ctx, e, opcao, anexo, ano);
  const das = t.das as NonNullable<Tributacao['das']>;
  const credito = opcao === 'simples-fora' ? creditoNasCompras(e, t) : ZERO;
  const empresa: LinhaTributo[] = [{ tributo: `DAS (Anexo ${anexo})`, valor: das.das }, ...linhasNovo(t, credito)];
  passos.push({ rotulo: `DAS do Anexo ${anexo}`, base: t.valorOperacao, aliquota: das.aliquota.efetiva, valor: das.das, fonte: das.fontes[0] as Fonte });
  if (anexo === 'IV') {
    const inss = inssPatronal(ctx.pme, leitor, prolabore, e.folhaMes);
    empresa.push({ tributo: 'INSS da empresa (Anexo IV paga por fora)', valor: inss.valor });
    passos.push({ ...inss, fonte: { norma: 'LC 123/2006', artigo: 'art. 18, § 5º-C', url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm' } });
  }
  const avisos: AvisoOpcao[] = [];
  if (das.valorRepetido) avisos.push('valor-repetido');
  if (opcao === 'simples-fora' && ano.ano === 2027) avisos.push('prazo-por-fora');
  if (credito.compareTo(ZERO) > 0) avisos.push('credito-compras');
  if (ano.aliquotas !== null && [ano.aliquotas.cbs, ano.aliquotas.ibsEstadual, ano.aliquotas.ibsMunicipal].some((a) => a.tipo === 'referencia')) avisos.push('aliquota-referencia');
  return fechar(ctx, e, leitor, {
    opcao, ano: ano.ano, prolabore, anexo, fatorR: fator, empresa, creditoCompras: credito, creditoClientes: creditoDosClientes(ctx, e, opcao, anexo, ano, t), passos, avisos,
  }, { regime: 'simples', receita: t.valorOperacao, presuncao: presuncaoSimples(ctx, leitor, e), irpjDoDas: das.tributos.IRPJ ?? ZERO }, true);
}

function avaliarPresumido(ctx: Contexto, e: EntradaPme, ano: AnoTransicao, leitor: Leitor, prolabore: BigDecimal): Avaliacao {
  const t = consumo(ctx, e, 'presumido', e.anexo, ano);
  const legado = t.legado as NonNullable<Tributacao['legado']>;
  const credito = creditoNasCompras(e, t);
  const pres = calcularPresumido(ctx.pme, leitor, { tipo: e.atividade.tipo === 'servicos' ? 'servicos' : 'mercadorias', profissaoRegulamentada: e.profissaoRegulamentada }, t.valorOperacao);
  const inss = inssPatronal(ctx.pme, leitor, prolabore, e.folhaMes);
  const empresa: LinhaTributo[] = [
    ...legado.parcelas.map((p) => ({ tributo: p.tributo, valor: p.valor })),
    ...linhasNovo(t, credito),
    { tributo: 'IRPJ', valor: pres.irpj.add(pres.adicional) }, { tributo: 'CSLL', valor: pres.csll },
    { tributo: 'INSS da empresa', valor: inss.valor },
  ].filter((l) => l.valor.compareTo(ZERO) !== 0);
  const passos: Passo[] = [
    ...legado.parcelas.map((p) => ({ rotulo: p.tributo, base: p.base, aliquota: p.aliquota, valor: p.valor, fonte: p.fonte })),
    ...pres.passos, inss,
  ];
  const pisCofins = legado.parcelas.filter((p) => p.tributo === 'PIS' || p.tributo === 'COFINS').reduce((a, p) => a.add(p.valor), ZERO);
  const avisos: AvisoOpcao[] = [];
  if (legado.avisos.includes('valor-repetido')) avisos.push('valor-repetido');
  if (credito.compareTo(ZERO) > 0) avisos.push('credito-compras');
  if (ano.aliquotas !== null && [ano.aliquotas.cbs, ano.aliquotas.ibsEstadual, ano.aliquotas.ibsMunicipal].some((a) => a.tipo === 'referencia')) avisos.push('aliquota-referencia');
  return fechar(ctx, e, leitor, {
    opcao: 'presumido', ano: ano.ano, prolabore, anexo: null, fatorR: null, empresa, creditoCompras: credito, creditoClientes: creditoDosClientes(ctx, e, 'presumido', e.anexo, ano, t), passos, avisos,
  }, { regime: 'presumido', lucroPresumido: pres.baseIrpj, tributos: pres.total.add(pisCofins) }, true);
}

/**
 * Evaluates one option in one year at one pró-labore. Eligibility is checked by the caller
 * (`simular.ts`); the MEI ignores the pró-labore (the owner takes the profit).
 * @param ctx - The context.
 * @param e - The inputs.
 * @param opcao - The option.
 * @param anoNum - The simulated year.
 * @param prolabore - Monthly pró-labore.
 * @returns Every tax of the company and the owner, the profit and the owner's net income.
 */
export function avaliar(ctx: Contexto, e: EntradaPme, opcao: OpcaoId, anoNum: number, prolabore: BigDecimal): Avaliacao {
  const ano = anoDaTransicao(ctx.comparativo, anoNum);
  const leitor = new Leitor(dataDoAno(ano));
  if (opcao === 'mei') return avaliarMei(ctx, e, ano, leitor);
  if (opcao === 'presumido') return avaliarPresumido(ctx, e, ano, leitor, prolabore);
  return avaliarSimples(ctx, e, opcao, ano, leitor, prolabore);
}
