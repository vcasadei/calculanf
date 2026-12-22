/**
 * The 2026–2033 transition schedule: which consumption taxes apply in a year and at what share
 * (spec `transition-schedule`).
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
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
  if (aliquota.tipo === 'estimativa') return `estimativa oficial (${aliquota.fonte.publicador ?? ''}, ${aliquota.fonte.data ?? ''})`;
  return aliquota.tipo === 'teste' ? 'alíquota de teste' : `fixada em lei (${aliquota.fonte.norma})`;
}
