/**
 * The 2026–2033 transition schedule: which consumption taxes apply in a year and at what share
 * (spec `transition-schedule`).
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import { dividir } from '../engine/arredondamento.ts';
import type { AliquotaAno, DadosComparativo, Fonte } from './dados.ts';

/** First and last year of the transition. */
export const PRIMEIRO_ANO = 2026;
export const ULTIMO_ANO = 2033;

/** The taxes of one simulated year. */
export interface AnoTransicao {
  /** Year asked for. */
  ano: number;
  /** Year whose rules were used (years after 2033 use 2033). */
  anoRegras: number;
  /** True for years before 2026: today's system only, no CBS or IBS. */
  sistemaAtual: boolean;
  pisCofins: boolean;
  ipi: boolean;
  /** Share of the ICMS and ISS rates charged, 1 to 0. */
  fatorIcmsIss: BigDecimal;
  /** CBS and IBS calculated by the engine that year. */
  cbsIbs: boolean;
  /** CBS and IBS that year are a test: shown, not added to the burden. */
  testeInformativo: boolean;
  /** Nominal rates for the engine; null when the engine reads them from the official tables. */
  aliquotas: { cbs: AliquotaAno; ibsEstadual: AliquotaAno; ibsMunicipal: AliquotaAno } | null;
  /** Legal basis of the year's rules. */
  fundamentos: Fonte[];
}

/**
 * The schedule of one year.
 * Years before 2026 return today's system; years after 2033 return the 2033 rules.
 * @param dados - The comparison data.
 * @param ano - The simulated year.
 * @returns The year's taxes, shares and rates.
 * @throws {RangeError} When a year from 2027 has no nominal rate (the data validation prevents it).
 */
export function anoDaTransicao(dados: DadosComparativo, ano: number): AnoTransicao {
  if (ano < PRIMEIRO_ANO) {
    return {
      ano, anoRegras: ano, sistemaAtual: true, pisCofins: true, ipi: true, fatorIcmsIss: Big(1),
      cbsIbs: false, testeInformativo: false, aliquotas: null, fundamentos: [],
    };
  }
  const anoRegras = ano > ULTIMO_ANO ? ULTIMO_ANO : ano;
  const d = dados.transicao.find((t) => t.ano === anoRegras);
  if (d === undefined) throw new RangeError(`transição: o ano ${String(anoRegras)} não está nos dados`);
  let aliquotas: AnoTransicao['aliquotas'] = null;
  if (d.cbs !== null || d.ibsEstadual !== null || d.ibsMunicipal !== null) {
    if (d.cbs === null || d.ibsEstadual === null || d.ibsMunicipal === null) {
      throw new RangeError(`transição: o ano ${String(anoRegras)} precisa das três alíquotas (CBS, IBS estadual e municipal)`);
    }
    aliquotas = { cbs: d.cbs, ibsEstadual: d.ibsEstadual, ibsMunicipal: d.ibsMunicipal };
  }
  return {
    ano, anoRegras, sistemaAtual: false, pisCofins: d.pisCofins, ipi: d.ipi, fatorIcmsIss: d.fatorIcmsIss.valor,
    cbsIbs: true, testeInformativo: d.testeInformativo, aliquotas,
    fundamentos: [d.fatorIcmsIss.fonte, ...d.fundamentos, ...(aliquotas === null ? [] : [aliquotas.cbs.fonte, aliquotas.ibsEstadual.fonte])],
  };
}

/**
 * Label of a rate for the result, per spec: "tabela oficial", "lei" or "estimativa oficial" with publisher and date.
 * @param aliquota - The rate, or null when it comes from the official tables.
 * @returns The label in Portuguese.
 */
export function rotuloAliquota(aliquota: AliquotaAno | null): string {
  if (aliquota === null) return 'tabela oficial';
  if (aliquota.tipo === 'referencia') return 'referência: pode mudar';
  if (aliquota.tipo === 'estimativa') return `estimativa oficial (${aliquota.fonte.publicador ?? ''}, ${aliquota.fonte.data ?? ''})`;
  return aliquota.tipo === 'teste' ? 'alíquota de teste' : `fixada em lei (${aliquota.fonte.norma})`;
}

/** CBS and IBS reference rates the visitor edited, in percentage points (10.5 is 10,5%). */
export interface ReferenciasEditadas {
  /** CBS reference rate (the 2033 rate; other reference years keep their legal offset). */
  cbs?: BigDecimal;
  /** Total IBS of 2033 (state plus municipal); earlier reference years keep their share of it. */
  ibs?: BigDecimal;
}

/** Rates for the engine, in percentage points, per year. */
export type AliquotasPorAno = Record<number, { cbs?: BigDecimal; ibsEstadual?: BigDecimal; ibsMunicipal?: BigDecimal }>;

const CEM = Big(100);

/**
 * The CBS and IBS reference rates of 2033, in percentage points: the values the result shows in
 * its editable fields (owner decision of 22/12/2026: every rate can be edited).
 * @param dados - The comparison data.
 * @returns CBS and total IBS of the last transition year.
 */
export function referenciasPadrao(dados: DadosComparativo): { cbs: BigDecimal; ibs: BigDecimal } {
  const a = anoDaTransicao(dados, ULTIMO_ANO).aliquotas;
  if (a === null) throw new RangeError('transição: 2033 precisa das alíquotas');
  return { cbs: a.cbs.valor.multiply(CEM), ibs: a.ibsEstadual.valor.add(a.ibsMunicipal.valor).multiply(CEM) };
}

/**
 * Turns the edited reference rates into the rates of each year, touching only the years whose rate
 * is a reference (not fixed by law). The CBS keeps each year's difference to the 2033 value (2028
 * is 0.1 point lower); the IBS keeps each year's share of the 2033 total and its state/municipal split.
 * @param dados - The comparison data.
 * @param ref - The edited values; absent fields keep the data.
 * @returns The rates per year, for `EntradaComparacao.aliquotasEditadas`.
 */
export function aliquotasDasReferencias(dados: DadosComparativo, ref: ReferenciasEditadas): AliquotasPorAno {
  const padrao = referenciasPadrao(dados);
  const resultado: AliquotasPorAno = {};
  for (let ano = PRIMEIRO_ANO; ano <= ULTIMO_ANO; ano++) {
    const a = anoDaTransicao(dados, ano).aliquotas;
    if (a === null) continue;
    const editadas: AliquotasPorAno[number] = {};
    if (ref.cbs !== undefined && a.cbs.tipo === 'referencia') {
      editadas.cbs = ref.cbs.add(a.cbs.valor.multiply(CEM).subtract(padrao.cbs));
    }
    if (ref.ibs !== undefined && a.ibsEstadual.tipo === 'referencia' && a.ibsMunicipal.tipo === 'referencia') {
      const total = a.ibsEstadual.valor.add(a.ibsMunicipal.valor).multiply(CEM);
      const novoTotal = dividir(ref.ibs.multiply(total), padrao.ibs) as BigDecimal;
      const estadual = dividir(novoTotal.multiply(a.ibsEstadual.valor.multiply(CEM)), total) as BigDecimal;
      editadas.ibsEstadual = estadual;
      editadas.ibsMunicipal = novoTotal.subtract(estadual);
    }
    if (Object.keys(editadas).length > 0) resultado[ano] = editadas;
  }
  return resultado;
}
