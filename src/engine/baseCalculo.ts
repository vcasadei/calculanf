/**
 * The tax base computed from the NF-e/NFC-e value components (gComponentesBC).
 * Ports: src/main/java/br/gov/serpro/rtc/domain/service/basecalculo/BaseCalculoUnificadaService.java,
 * src/main/java/br/gov/serpro/rtc/api/model/input/basecalculo/enumeration/ElementoBaseCalculo.java,
 * src/main/java/br/gov/serpro/rtc/domain/service/ProcessamentoItemService.java (validarBaseCalculoComComponentes)
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import { formatarMoeda, ESCALA_VALOR_FISCAL } from './arredondamento.ts';
import { CAMPOS_COMPONENTES_BC, type ComponentesBaseCalculoInput, type ItemOperacaoInput } from './entrada.ts';
import { ErroCalculadora, Erros } from './erros.ts';

type Campo = (typeof CAMPOS_COMPONENTES_BC)[number];
type Base = 'RG' | 'IS' | 'SN';
type Natureza = 'BEM' | 'SERVICO';

interface Elemento {
  campo: Campo;
  soma: boolean;
  bases: readonly Base[];
  natureza: Natureza | null;
  anoInicio: number;
  anoFim: number;
  modelos: readonly number[];
}

const TODAS: readonly Base[] = ['RG', 'IS', 'SN'];
const RG_IS: readonly Base[] = ['RG', 'IS'];
const NF: readonly number[] = [55, 65];

/** ElementoBaseCalculo */
const ELEMENTOS: readonly Elemento[] = [
  { campo: 'vProd', soma: true, bases: TODAS, natureza: null, anoInicio: 2026, anoFim: 2033, modelos: NF },
  { campo: 'vFrete', soma: true, bases: TODAS, natureza: null, anoInicio: 2026, anoFim: 2033, modelos: NF },
  { campo: 'vSeg', soma: true, bases: TODAS, natureza: null, anoInicio: 2026, anoFim: 2033, modelos: NF },
  { campo: 'vOutro', soma: true, bases: TODAS, natureza: null, anoInicio: 2026, anoFim: 2033, modelos: NF },
  { campo: 'vII', soma: true, bases: RG_IS, natureza: 'BEM', anoInicio: 2026, anoFim: 2033, modelos: [55] },
  { campo: 'vIS', soma: true, bases: ['RG', 'SN'], natureza: null, anoInicio: 2027, anoFim: 2033, modelos: NF },
  { campo: 'vDesc', soma: false, bases: TODAS, natureza: null, anoInicio: 2026, anoFim: 2033, modelos: NF },
  { campo: 'vPIS', soma: false, bases: RG_IS, natureza: null, anoInicio: 2026, anoFim: 2026, modelos: NF },
  { campo: 'vCOFINS', soma: false, bases: RG_IS, natureza: null, anoInicio: 2026, anoFim: 2026, modelos: NF },
  { campo: 'vICMS', soma: false, bases: RG_IS, natureza: 'BEM', anoInicio: 2026, anoFim: 2032, modelos: NF },
  { campo: 'vICMSUFDest', soma: false, bases: RG_IS, natureza: 'BEM', anoInicio: 2026, anoFim: 2032, modelos: [55] },
  { campo: 'vFCP', soma: false, bases: RG_IS, natureza: 'BEM', anoInicio: 2026, anoFim: 2032, modelos: NF },
  { campo: 'vFCPUFDest', soma: false, bases: RG_IS, natureza: 'BEM', anoInicio: 2026, anoFim: 2032, modelos: [55] },
  { campo: 'vICMSMono', soma: false, bases: RG_IS, natureza: 'BEM', anoInicio: 2026, anoFim: 2032, modelos: NF },
  { campo: 'vISSQN', soma: false, bases: RG_IS, natureza: 'SERVICO', anoInicio: 2026, anoFim: 2032, modelos: NF },
];

/** ComponentesBaseCalculoInput.possuiComponentes */
export function possuiComponentes(c: ComponentesBaseCalculoInput | null): c is ComponentesBaseCalculoInput {
  return c !== null && CAMPOS_COMPONENTES_BC.some((n) => c[n] !== null);
}

/**
 * BaseCalculoUnificadaService.calcular (exact, not rounded): the RG and IS bases.
 * @throws ErroCalculadora (CampoInvalidoException, 400) when the document is not 55 or 65.
 */
export function calcularBases(c: ComponentesBaseCalculoInput, ano: number, natureza: Natureza | null, tpDoc: number | null): { rg: BigDecimal; is: BigDecimal } {
  if (tpDoc === null || (tpDoc !== 55 && tpDoc !== 65)) {
    throw new ErroCalculadora('CampoInvalidoException', 'campoInvalido', 'Tipo de documento deve ser 55 (NF-e) ou 65 (NFC-e)');
  }
  let rg = Big(0);
  let is = Big(0);
  for (const e of ELEMENTOS) {
    const compoe = ano >= e.anoInicio && ano <= e.anoFim && (e.natureza === null || e.natureza === natureza) && e.modelos.includes(tpDoc);
    const valor = c[e.campo];
    if (!compoe || valor === null || valor.signum() === 0) continue;
    const parcela = e.soma ? valor : valor.negate();
    if (e.bases.includes('RG')) rg = rg.add(parcela);
    if (e.bases.includes('IS')) is = is.add(parcela);
  }
  return { rg, is };
}

function texto(v: BigDecimal): string {
  return v.stripTrailingZeros().scale() <= ESCALA_VALOR_FISCAL ? formatarMoeda(v) : v.toPlainString();
}

function inconsistente(declarada: BigDecimal, calculada: BigDecimal): ErroCalculadora {
  return new ErroCalculadora(
    'BaseCalculoComponentesInconsistenteException',
    'validacao',
    `A base de cálculo declarada (${texto(declarada)}) diverge da base calculada a partir dos componentes informados (${texto(calculada)})`,
  );
}

/**
 * ProcessamentoItemService.validarBaseCalculoComComponentes: fills or checks the item's
 * base (or the Imposto Seletivo base) from its components.
 */
export function validarBaseCalculoComComponentes(item: ItemOperacaoInput, componentes: ComponentesBaseCalculoInput, ano: number, tpDoc: number | null): void {
  const comNcm = item.ncm !== null && item.ncm.trim() !== '';
  const comNbs = item.nbs !== null && item.nbs.trim() !== '';
  const natureza: Natureza | null = comNcm && comNbs ? null : comNcm ? 'BEM' : comNbs ? 'SERVICO' : null;
  const bases = calcularBases(componentes, ano, natureza, tpDoc);
  const is = item.impostoSeletivo;
  if (is !== null) {
    if (bases.is.signum() < 0) throw Erros.erroGenericoValidacao('A base de cálculo do Imposto Seletivo calculada a partir dos componentes é negativa');
    if (is.baseCalculo !== null && is.baseCalculo.compareTo(bases.is) !== 0) throw inconsistente(is.baseCalculo, bases.is);
    is.baseCalculo ??= bases.is;
    return;
  }
  if (bases.rg.signum() < 0) throw Erros.erroGenericoValidacao('A base de cálculo calculada a partir dos componentes é negativa');
  if (item.baseCalculo !== null && item.baseCalculo.compareTo(bases.rg) !== 0) throw inconsistente(item.baseCalculo, bases.rg);
  item.baseCalculo ??= bases.rg;
}
