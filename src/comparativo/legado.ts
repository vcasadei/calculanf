/**
 * Today's consumption taxes (PIS, COFINS, ICMS, ISS, IPI) outside the Simples Nacional
 * (spec `legacy-tax-estimation`; the Simples share of the DAS is in `simples.ts`).
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import { dividir } from '../engine/arredondamento.ts';
import { centavos, valorObrigatorio, type DadosComparativo, type Fonte, type ValorLegal } from './dados.ts';

/** Tax regime of the business. */
export type Regime = 'simples' | 'presumido' | 'real';

/** Inputs of the legacy estimate. */
export interface EntradaLegado {
  /** Simulated date, YYYY-MM-DD. */
  data: string;
  regime: 'presumido' | 'real';
  uf: string;
  /** Monthly revenue from goods. */
  mercadorias: BigDecimal;
  /** Monthly revenue from services. */
  servicos: BigDecimal;
  /** Monthly purchases that give credit (goods for resale and inputs). */
  compras: BigDecimal;
  /** ISS rate as a fraction; null when the visitor answered "Não sei". */
  aliquotaIss: BigDecimal | null;
  /** ICMS rate typed by the visitor; null uses the state's general rate. */
  aliquotaIcms: BigDecimal | null;
  /** IPI rate of the product; null when the product has no IPI. */
  aliquotaIpi: BigDecimal | null;
  /** Share of the ICMS and ISS rates charged in the year (transition). */
  fatorIcmsIss: BigDecimal;
  /** PIS and COFINS still charged in the year. */
  pisCofins: boolean;
  /** IPI still charged in the year. */
  ipi: boolean;
  /**
   * Fixed ISS of a professional society, per month (professionals × yearly amount ÷ 12), instead
   * of a rate on revenue (DL 406/1968, art. 9º, §§ 1º and 3º). Cut by the year's ICMS/ISS share.
   */
  issFixoMensal?: BigDecimal | null;
}

/** Legacy taxes. */
export type TributoLegado = 'PIS' | 'COFINS' | 'ICMS' | 'ISS' | 'IPI';

/** One tax of the estimate, with its step. */
export interface ParcelaLegado {
  tributo: TributoLegado;
  base: BigDecimal;
  /** Rate applied, fraction, after the transition share. */
  aliquota: BigDecimal;
  /** Tax on revenue, in cents. */
  debito: BigDecimal;
  /** Credit on purchases, in cents. */
  credito: BigDecimal;
  /** Tax due: debit minus credit, never below zero. */
  valor: BigDecimal;
  fonte: Fonte;
  /** The rate is an assumption (default or typed by the visitor). */
  suposicao: boolean;
}

/** Assumptions and warnings the result must show. */
export type AvisoLegado = 'iss-fixo' | 'iss-maximo-legal' | 'iss-fora-da-faixa' | 'iss-digitado' | 'icms-digitado' | 'valor-repetido' | 'aliquota-referencia';

/** Result of the legacy estimate. */
export interface ResultadoLegado {
  parcelas: ParcelaLegado[];
  total: BigDecimal;
  avisos: AvisoLegado[];
  /** What the estimate does not consider (spec: estimate stated as an estimate). */
  naoConsiderado: readonly string[];
}

/** What every legacy estimate leaves out. */
export const NAO_CONSIDERADO_LEGADO: readonly string[] = [
  'substituição tributária do ICMS',
  'benefícios fiscais estaduais',
  'diferencial de alíquota (DIFAL) e alíquotas interestaduais',
  'regimes municipais específicos de ISS',
  'créditos de ICMS e PIS/Cofins de compras com alíquota diferente da venda',
];

const ZERO = Big(0);
const FONTE_ISS_FIXO: Fonte = { norma: 'Decreto-Lei 406/1968', artigo: 'art. 9º, §§ 1º e 3º', url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del0406.htm' };
const FONTE_DIGITADA: Fonte = { norma: 'informada pelo visitante', artigo: '—', url: 'https://calculanf.com.br/como-calculamos' };

function parcela(tributo: TributoLegado, base: BigDecimal, aliquota: BigDecimal, compras: BigDecimal, fonte: Fonte, suposicao: boolean): ParcelaLegado {
  const debito = centavos(base.multiply(aliquota));
  const credito = centavos(compras.multiply(aliquota));
  const liquido = debito.subtract(credito);
  return { tributo, base, aliquota, debito, credito, valor: liquido.compareTo(ZERO) < 0 ? ZERO : liquido, fonte, suposicao };
}

/**
 * Estimates today's consumption taxes of a business outside the Simples Nacional.
 * PIS and COFINS follow the regime (cumulative in Lucro Presumido, non-cumulative with credits in
 * Lucro Real); ICMS is non-cumulative in both, so purchases give ICMS credit at the sale rate.
 * @param dados - The comparison data.
 * @param e - The inputs.
 * @returns Each tax with its step, the total, the assumptions and what is not considered.
 * @throws {RangeError} When the state has no ICMS rate in the data.
 */
export function estimarLegado(dados: DadosComparativo, e: EntradaLegado): ResultadoLegado {
  const parcelas: ParcelaLegado[] = [];
  const avisos = new Set<AvisoLegado>();
  const pegar = (serie: readonly ValorLegal[], nome: string): ValorLegal => {
    const { valor, repetido } = valorObrigatorio(serie, e.data, nome);
    if (repetido) avisos.add('valor-repetido');
    return valor;
  };
  const receita = e.mercadorias.add(e.servicos);

  if (e.pisCofins) {
    const real = e.regime === 'real';
    const pis = pegar(real ? dados.legado.pisNaoCumulativo : dados.legado.pisCumulativo, 'PIS');
    const cofins = pegar(real ? dados.legado.cofinsNaoCumulativo : dados.legado.cofinsCumulativo, 'COFINS');
    const compras = real ? e.compras : ZERO;
    parcelas.push(parcela('PIS', receita, pis.valor, compras, pis.fonte, false));
    parcelas.push(parcela('COFINS', receita, cofins.valor, compras, cofins.fonte, false));
  }

  if (e.mercadorias.compareTo(ZERO) > 0) {
    let aliquota: BigDecimal;
    let fonte: Fonte;
    if (e.aliquotaIcms === null) {
      const serie = dados.icms[e.uf];
      if (serie === undefined) throw new RangeError(`ICMS: a UF ${e.uf} não está nos dados`);
      const v = pegar(serie, `ICMS ${e.uf}`);
      aliquota = v.valor;
      fonte = v.fonte;
    } else {
      aliquota = e.aliquotaIcms;
      fonte = FONTE_DIGITADA;
      avisos.add('icms-digitado');
    }
    parcelas.push(parcela('ICMS', e.mercadorias, aliquota.multiply(e.fatorIcmsIss), e.compras, fonte, e.aliquotaIcms !== null));
    if (e.ipi && e.aliquotaIpi !== null) parcelas.push(parcela('IPI', e.mercadorias, e.aliquotaIpi, ZERO, FONTE_DIGITADA, true));
  }

  if (e.servicos.compareTo(ZERO) > 0 && e.issFixoMensal != null) {
    const valor = centavos(e.issFixoMensal.multiply(e.fatorIcmsIss));
    avisos.add('iss-fixo');
    parcelas.push({ tributo: 'ISS', base: e.servicos, aliquota: dividir(valor, e.servicos) as BigDecimal, debito: valor, credito: ZERO, valor, fonte: FONTE_ISS_FIXO, suposicao: false });
  } else if (e.servicos.compareTo(ZERO) > 0) {
    const minimo = pegar(dados.legado.issMinimo, 'ISS mínimo');
    const maximo = pegar(dados.legado.issMaximo, 'ISS máximo');
    let aliquota: BigDecimal;
    let fonte: Fonte;
    if (e.aliquotaIss === null) {
      aliquota = maximo.valor;
      fonte = maximo.fonte;
      avisos.add('iss-maximo-legal');
    } else {
      aliquota = e.aliquotaIss;
      fonte = FONTE_DIGITADA;
      avisos.add('iss-digitado');
      if (aliquota.compareTo(minimo.valor) < 0 || aliquota.compareTo(maximo.valor) > 0) avisos.add('iss-fora-da-faixa');
    }
    parcelas.push(parcela('ISS', e.servicos, aliquota.multiply(e.fatorIcmsIss), ZERO, fonte, true));
  }

  let total = ZERO;
  for (const p of parcelas) total = total.add(p.valor);
  return { parcelas, total, avisos: [...avisos], naoConsiderado: NAO_CONSIDERADO_LEGADO };
}
