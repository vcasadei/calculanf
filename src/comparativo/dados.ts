/**
 * Hand-maintained legal data of the comparison: types, validation and selection by date.
 *
 * Every value carries its validity and its primary source (design decision 3). The JSON files
 * keep values as strings; {@link validarDados} turns them into BigDecimal and fails loudly on any
 * malformed entry instead of falling back to a default.
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import { MODO } from '../engine/arredondamento.ts';

/** Where a value comes from. */
export interface Fonte {
  /** Law or document, e.g. `Lei 10.833/2003`. */
  norma: string;
  /** Article or section, e.g. `art. 2º`. */
  artigo: string;
  /** Link to the primary text. */
  url: string;
  /** Who published an estimate (only for estimates). */
  publicador?: string;
  /** When an estimate was published, YYYY-MM-DD (only for estimates). */
  data?: string;
}

/** A validity period: `inicio` and `fim` are YYYY-MM-DD; `fim` null means open-ended. */
export interface Vigente {
  inicio: string;
  fim: string | null;
}

/** A legal value with its validity and source. */
export interface ValorLegal extends Vigente {
  valor: BigDecimal;
  fonte: Fonte;
}

/**
 * Whether a rate is fixed by law, a test rate, an official estimate, or a reference: a value the
 * law has not fixed yet for that year, repeated from the current one or taken from a legal ceiling
 * (owner decision of 22/12/2026), shown with a notice that it may change.
 */
export type TipoAliquota = 'lei' | 'teste' | 'estimativa' | 'referencia';

/** A CBS or IBS rate for a year, as a fraction. */
export interface AliquotaAno extends ValorLegal {
  tipo: TipoAliquota;
}

/** One year of the transition schedule. */
export interface AnoTransicaoDados {
  ano: number;
  /** PIS and COFINS still charged that year. */
  pisCofins: boolean;
  /** IPI still charged that year (outside the Zona Franca de Manaus rule). */
  ipi: boolean;
  /** Share of the ICMS and ISS rates charged that year (1, 0.9 … 0). */
  fatorIcmsIss: ValorLegal;
  /** CBS rate passed to the engine; null when the engine reads it from the official tables. */
  cbs: AliquotaAno | null;
  /** State IBS rate passed to the engine; null when the engine reads it. */
  ibsEstadual: AliquotaAno | null;
  /** Municipal IBS rate passed to the engine; null when the engine reads it. */
  ibsMunicipal: AliquotaAno | null;
  /** CBS and IBS of that year are a test, shown for information and not added to the burden. */
  testeInformativo: boolean;
  /** Rules of the year (shares, extinctions), for the legal basis. */
  fundamentos: Fonte[];
}

/** One bracket of a Simples Nacional annex. */
export interface FaixaSimples {
  /** Upper limit of the 12-month revenue, inclusive. */
  ate: BigDecimal;
  /** Nominal rate, fraction. */
  nominal: BigDecimal;
  /** Amount deducted, in reais. */
  deducao: BigDecimal;
  /** Split of the DAS among the taxes, fractions that add up to 1, valid by period. */
  reparticao: ReparticaoVigente[];
}

/** A split of the DAS valid in a period. */
export interface ReparticaoVigente extends Vigente {
  /** Tax name (IRPJ, CSLL, COFINS, PIS, CPP, ICMS, IPI, ISS, CBS, IBS) → fraction. */
  percentuais: Record<string, BigDecimal>;
  fonte: Fonte;
}

/** A Simples Nacional annex. */
export interface AnexoSimples {
  nome: 'I' | 'II' | 'III' | 'IV' | 'V';
  faixas: FaixaSimples[];
  fonte: Fonte;
}

/** Simples Nacional and MEI data. */
export interface DadosSimples {
  anexos: AnexoSimples[];
  /** Revenue limit of the Simples in 12 months. */
  limite: ValorLegal[];
  /** Fator R threshold (0.28). */
  fatorR: ValorLegal[];
  mei: {
    /** Yearly revenue limit. */
    limite: ValorLegal[];
    /** INSS as a fraction of the minimum wage. */
    inss: ValorLegal[];
    /** Fixed monthly ICMS, in reais. */
    icms: ValorLegal[];
    /** Fixed monthly ISS, in reais. */
    iss: ValorLegal[];
    /** Minimum wage, in reais. */
    salarioMinimo: ValorLegal[];
  };
}

/** Legacy tax rates that do not depend on the state. */
export interface DadosLegado {
  pisCumulativo: ValorLegal[];
  cofinsCumulativo: ValorLegal[];
  pisNaoCumulativo: ValorLegal[];
  cofinsNaoCumulativo: ValorLegal[];
  issMinimo: ValorLegal[];
  issMaximo: ValorLegal[];
}

/** All the hand-maintained data of the comparison. */
export interface DadosComparativo {
  /** Data version, e.g. `comparativo-2026.12.1`. */
  versao: string;
  transicao: AnoTransicaoDados[];
  legado: DadosLegado;
  /** General internal ICMS rate per state (UF → values). */
  icms: Record<string, ValorLegal[]>;
  simples: DadosSimples;
}

/** Thrown when a data file does not have the expected shape. */
export class DadosInvalidosError extends Error {
  /**
   * @param caminho - Path of the offending field, e.g. `legado.pisCumulativo[0].valor`.
   * @param motivo - What is wrong.
   */
  constructor(caminho: string, motivo: string) {
    super(`${caminho}: ${motivo}`);
    this.name = 'DadosInvalidosError';
  }
}

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const DECIMAL = /^-?\d+(\.\d+)?$/;

type Bruto = Record<string, unknown>;

function objeto(v: unknown, caminho: string): Bruto {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new DadosInvalidosError(caminho, 'esperado um objeto');
  return v as Bruto;
}

function lista(v: unknown, caminho: string): unknown[] {
  if (!Array.isArray(v)) throw new DadosInvalidosError(caminho, 'esperada uma lista');
  return v;
}

function texto(v: unknown, caminho: string): string {
  if (typeof v !== 'string' || v.trim() === '') throw new DadosInvalidosError(caminho, 'esperado um texto não vazio');
  return v;
}

function booleano(v: unknown, caminho: string): boolean {
  if (typeof v !== 'boolean') throw new DadosInvalidosError(caminho, 'esperado true ou false');
  return v;
}

function decimal(v: unknown, caminho: string): BigDecimal {
  const s = texto(v, caminho);
  if (!DECIMAL.test(s)) throw new DadosInvalidosError(caminho, `"${s}" não é um número decimal em texto`);
  return Big(s);
}

function data(v: unknown, caminho: string): string {
  const s = texto(v, caminho);
  if (!DATA.test(s)) throw new DadosInvalidosError(caminho, `"${s}" não é uma data AAAA-MM-DD`);
  return s;
}

function lerFonte(v: unknown, caminho: string): Fonte {
  const o = objeto(v, caminho);
  const url = texto(o.url, `${caminho}.url`);
  if (!url.startsWith('https://')) throw new DadosInvalidosError(`${caminho}.url`, 'a fonte precisa de um link https');
  const fonte: Fonte = { norma: texto(o.norma, `${caminho}.norma`), artigo: texto(o.artigo, `${caminho}.artigo`), url };
  if (o.publicador !== undefined) fonte.publicador = texto(o.publicador, `${caminho}.publicador`);
  if (o.data !== undefined) fonte.data = data(o.data, `${caminho}.data`);
  return fonte;
}

function lerVigente(o: Bruto, caminho: string): Vigente {
  const inicio = data(o.inicio, `${caminho}.inicio`);
  const fim = o.fim === null ? null : data(o.fim, `${caminho}.fim`);
  if (fim !== null && fim < inicio) throw new DadosInvalidosError(`${caminho}.fim`, 'o fim vem antes do início');
  return { inicio, fim };
}

function lerValor(v: unknown, caminho: string): ValorLegal {
  const o = objeto(v, caminho);
  return { ...lerVigente(o, caminho), valor: decimal(o.valor, `${caminho}.valor`), fonte: lerFonte(o.fonte, `${caminho}.fonte`) };
}

function lerAliquota(v: unknown, caminho: string): AliquotaAno | null {
  if (v === null) return null;
  const o = objeto(v, caminho);
  const tipo = texto(o.tipo, `${caminho}.tipo`);
  if (tipo !== 'lei' && tipo !== 'teste' && tipo !== 'estimativa' && tipo !== 'referencia') throw new DadosInvalidosError(`${caminho}.tipo`, 'use lei, teste, estimativa ou referencia');
  const valor = lerValor(o, caminho);
  if (tipo === 'estimativa' && (valor.fonte.publicador === undefined || valor.fonte.data === undefined)) {
    throw new DadosInvalidosError(`${caminho}.fonte`, 'uma estimativa precisa de publicador e data');
  }
  return { ...valor, tipo };
}

/**
 * Checks that a list of values has no overlapping periods, sorted by start.
 * @param valores - The values of one series.
 * @param caminho - Path for the error message.
 * @throws {DadosInvalidosError} When two periods overlap.
 */
export function verificarSemSobreposicao(valores: readonly Vigente[], caminho: string): void {
  const ordenados = [...valores].sort((a, b) => a.inicio.localeCompare(b.inicio));
  for (let i = 1; i < ordenados.length; i++) {
    const anterior = ordenados[i - 1] as Vigente;
    const atual = ordenados[i] as Vigente;
    if (anterior.fim === null || anterior.fim >= atual.inicio) {
      throw new DadosInvalidosError(caminho, `as vigências que começam em ${anterior.inicio} e ${atual.inicio} se sobrepõem`);
    }
  }
}

function serie(v: unknown, caminho: string): ValorLegal[] {
  const valores = lista(v, caminho).map((x, i) => lerValor(x, `${caminho}[${String(i)}]`));
  if (valores.length === 0) throw new DadosInvalidosError(caminho, 'a lista está vazia');
  verificarSemSobreposicao(valores, caminho);
  return valores;
}

function lerAnoTransicao(v: unknown, caminho: string): AnoTransicaoDados {
  const o = objeto(v, caminho);
  const ano = o.ano;
  if (typeof ano !== 'number' || !Number.isInteger(ano)) throw new DadosInvalidosError(`${caminho}.ano`, 'esperado um ano inteiro');
  return {
    ano,
    pisCofins: booleano(o.pisCofins, `${caminho}.pisCofins`),
    ipi: booleano(o.ipi, `${caminho}.ipi`),
    fatorIcmsIss: lerValor(o.fatorIcmsIss, `${caminho}.fatorIcmsIss`),
    cbs: lerAliquota(o.cbs, `${caminho}.cbs`),
    ibsEstadual: lerAliquota(o.ibsEstadual, `${caminho}.ibsEstadual`),
    ibsMunicipal: lerAliquota(o.ibsMunicipal, `${caminho}.ibsMunicipal`),
    testeInformativo: booleano(o.testeInformativo, `${caminho}.testeInformativo`),
    fundamentos: lista(o.fundamentos, `${caminho}.fundamentos`).map((f, i) => lerFonte(f, `${caminho}.fundamentos[${String(i)}]`)),
  };
}

const UM = Big(1);

function lerReparticao(v: unknown, caminho: string): ReparticaoVigente {
  const o = objeto(v, caminho);
  const brutos = objeto(o.percentuais, `${caminho}.percentuais`);
  const percentuais: Record<string, BigDecimal> = {};
  let soma = Big(0);
  for (const [tributo, valor] of Object.entries(brutos)) {
    const p = decimal(valor, `${caminho}.percentuais.${tributo}`);
    percentuais[tributo] = p;
    soma = soma.add(p);
  }
  if (soma.compareTo(UM) !== 0) throw new DadosInvalidosError(`${caminho}.percentuais`, `a repartição soma ${soma.toPlainString()}, e não 1`);
  return { ...lerVigente(o, caminho), percentuais, fonte: lerFonte(o.fonte, `${caminho}.fonte`) };
}

function lerAnexo(v: unknown, caminho: string): AnexoSimples {
  const o = objeto(v, caminho);
  const nome = texto(o.nome, `${caminho}.nome`);
  if (!['I', 'II', 'III', 'IV', 'V'].includes(nome)) throw new DadosInvalidosError(`${caminho}.nome`, 'anexo desconhecido');
  const faixas = lista(o.faixas, `${caminho}.faixas`).map((f, i) => {
    const c = `${caminho}.faixas[${String(i)}]`;
    const fo = objeto(f, c);
    const reparticao = lista(fo.reparticao, `${c}.reparticao`).map((r, j) => lerReparticao(r, `${c}.reparticao[${String(j)}]`));
    verificarSemSobreposicao(reparticao, `${c}.reparticao`);
    return { ate: decimal(fo.ate, `${c}.ate`), nominal: decimal(fo.nominal, `${c}.nominal`), deducao: decimal(fo.deducao, `${c}.deducao`), reparticao };
  });
  if (faixas.length === 0) throw new DadosInvalidosError(`${caminho}.faixas`, 'o anexo não tem faixas');
  for (let i = 1; i < faixas.length; i++) {
    if ((faixas[i] as FaixaSimples).ate.compareTo((faixas[i - 1] as FaixaSimples).ate) <= 0) {
      throw new DadosInvalidosError(`${caminho}.faixas[${String(i)}].ate`, 'as faixas precisam estar em ordem crescente');
    }
  }
  return { nome: nome as AnexoSimples['nome'], faixas, fonte: lerFonte(o.fonte, `${caminho}.fonte`) };
}

/**
 * Validates the parsed JSON of the comparison data and converts it to typed values.
 * @param bruto - The parsed content of the data files, merged into one object.
 * @returns The typed data.
 * @throws {DadosInvalidosError} With the path of the first field that does not have the expected shape.
 */
export function validarDados(bruto: unknown): DadosComparativo {
  const o = objeto(bruto, 'dados');
  const transicao = lista(o.transicao, 'transicao').map((a, i) => lerAnoTransicao(a, `transicao[${String(i)}]`));
  for (let ano = 2026; ano <= 2033; ano++) {
    if (transicao.filter((t) => t.ano === ano).length !== 1) throw new DadosInvalidosError('transicao', `o ano ${String(ano)} precisa aparecer uma vez`);
  }
  const lg = objeto(o.legado, 'legado');
  const legado: DadosLegado = {
    pisCumulativo: serie(lg.pisCumulativo, 'legado.pisCumulativo'),
    cofinsCumulativo: serie(lg.cofinsCumulativo, 'legado.cofinsCumulativo'),
    pisNaoCumulativo: serie(lg.pisNaoCumulativo, 'legado.pisNaoCumulativo'),
    cofinsNaoCumulativo: serie(lg.cofinsNaoCumulativo, 'legado.cofinsNaoCumulativo'),
    issMinimo: serie(lg.issMinimo, 'legado.issMinimo'),
    issMaximo: serie(lg.issMaximo, 'legado.issMaximo'),
  };
  const icmsBruto = objeto(o.icms, 'icms');
  const icms: Record<string, ValorLegal[]> = {};
  for (const [uf, valores] of Object.entries(icmsBruto)) {
    if (!/^[A-Z]{2}$/.test(uf)) throw new DadosInvalidosError(`icms.${uf}`, 'use a sigla da UF');
    icms[uf] = serie(valores, `icms.${uf}`);
  }
  const sb = objeto(o.simples, 'simples');
  const mei = objeto(sb.mei, 'simples.mei');
  const simples: DadosSimples = {
    anexos: lista(sb.anexos, 'simples.anexos').map((a, i) => lerAnexo(a, `simples.anexos[${String(i)}]`)),
    limite: serie(sb.limite, 'simples.limite'),
    fatorR: serie(sb.fatorR, 'simples.fatorR'),
    mei: {
      limite: serie(mei.limite, 'simples.mei.limite'),
      inss: serie(mei.inss, 'simples.mei.inss'),
      icms: serie(mei.icms, 'simples.mei.icms'),
      iss: serie(mei.iss, 'simples.mei.iss'),
      salarioMinimo: serie(mei.salarioMinimo, 'simples.mei.salarioMinimo'),
    },
  };
  return { versao: texto(o.versao, 'versao'), transicao, legado, icms, simples };
}

/**
 * Picks the value valid on a date.
 * @param valores - Values of one series.
 * @param dataRef - Date, YYYY-MM-DD.
 * @returns The value whose period contains the date, or null when none does.
 */
export function valorEm<T extends Vigente>(valores: readonly T[], dataRef: string): T | null {
  return valores.find((v) => v.inicio <= dataRef && (v.fim === null || dataRef <= v.fim)) ?? null;
}

/**
 * Like {@link valorEm}, for values the calculation cannot do without.
 * When the date is after every period (a future year not set by law yet), the latest value is
 * repeated and `repetido` is true, so the result can say so (owner decision P3).
 * @param valores - Values of one series.
 * @param dataRef - Date, YYYY-MM-DD.
 * @param nome - Name of the series, for the error message.
 * @returns The value and whether it was repeated from an earlier period.
 * @throws {RangeError} When the date is before every period.
 */
export function valorObrigatorio<T extends Vigente>(valores: readonly T[], dataRef: string, nome: string): { valor: T; repetido: boolean } {
  const vigente = valorEm(valores, dataRef);
  if (vigente !== null) return { valor: vigente, repetido: false };
  const anteriores = valores.filter((v) => v.fim !== null && v.fim < dataRef).sort((a, b) => (b.fim as string).localeCompare(a.fim as string));
  const ultimo = anteriores[0];
  if (ultimo === undefined) throw new RangeError(`${nome}: nenhum valor para ${dataRef}`);
  return { valor: ultimo, repetido: true };
}

/**
 * Rounds a money amount once to 2 places, HALF_EVEN, as the engine does.
 * @param valor - Exact amount.
 * @returns The amount in reais and cents.
 */
export function centavos(valor: BigDecimal): BigDecimal {
  return valor.setScale(2, MODO);
}
