/**
 * Plain-language reading of an item's result. Every number comes from the ROC as the engine
 * wrote it, only formatted in the Brazilian way: nothing is computed here, so the reading can
 * never say something the official result does not.
 */

/** The reading of one tax of an item. */
export interface LeituraTributo {
  tributo: 'CBS' | 'IBS estadual' | 'IBS municipal' | 'Imposto Seletivo';
  linhas: string[];
  /** The official `memoriaCalculo` text for this tax, unchanged. */
  original: string;
}

/** The reading of one item (`objetos[]` of the ROC). */
export interface LeituraItem {
  nObj: string;
  cst: string;
  cClassTrib: string;
  tributos: LeituraTributo[];
  /** Other groups the ROC carries for the item, named in plain words; see the original. */
  outros: string[];
}

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj | null => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : null);
const txt = (v: unknown): string | null => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : null);

/**
 * Formats a decimal written by the ROC (`1000.00`) the Brazilian way (`1.000,00`), digit by digit.
 * @param valor - Decimal text with a dot.
 * @returns The same number with thousands dots and a decimal comma.
 */
export function formatarDecimal(valor: string): string {
  const negativo = valor.startsWith('-');
  const [inteira = '', fracao] = (negativo ? valor.slice(1) : valor).split('.');
  const milhares = inteira.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negativo ? '-' : ''}${milhares}${fracao === undefined ? '' : `,${fracao}`}`;
}

const reais = (v: string): string => `R$ ${formatarDecimal(v)}`;
const pct = (v: string): string => `${formatarDecimal(v)}%`;

const NOMES_OUTROS: Record<string, string> = {
  gTribRegular: 'tributação regular',
  gTribCompraGov: 'compra governamental',
  gIBSCredPres: 'crédito presumido do IBS',
  gCBSCredPres: 'crédito presumido da CBS',
  gEstornoCred: 'estorno de crédito',
  gCredPresOper: 'crédito presumido da operação',
  gTransfCred: 'transferência de crédito',
};

function lerCbsIbs(nome: LeituraTributo['tributo'], g: Obj | null, base: string | null, chaveAliquota: string, chaveValor: string, original: string): LeituraTributo | null {
  if (g === null) return null;
  const linhas: string[] = [];
  if (base !== null) linhas.push(`Base de cálculo: ${reais(base)}`);
  const aliquota = txt(g[chaveAliquota]);
  if (aliquota !== null) linhas.push(`Alíquota: ${pct(aliquota)}`);
  const red = obj(g['gRed']);
  const pRed = txt(red?.['pRedAliq']);
  const pEfet = txt(red?.['pAliqEfet']);
  if (pRed !== null) linhas.push(`Redução de ${pct(pRed)} na alíquota${pEfet === null ? '' : `: alíquota efetiva de ${pct(pEfet)}`}`);
  const dif = obj(g['gDif']);
  const pDif = txt(dif?.['pDif']);
  const vDif = txt(dif?.['vDif']);
  if (pDif !== null) linhas.push(`Diferimento de ${pct(pDif)}${vDif === null ? '' : `: ${reais(vDif)} ficam diferidos (pagos em outra etapa)`}`);
  const valor = txt(g[chaveValor]);
  if (valor !== null) linhas.push(`${nome} desta operação: ${reais(valor)}`);
  return { tributo: nome, linhas, original };
}

/**
 * Reads one item of the ROC in plain language.
 * @param objeto - One entry of `objetos` of the ROC.
 * @returns The CST, cClassTrib, the reading of each tax present and the other groups.
 */
export function lerItem(objeto: unknown): LeituraItem {
  const o = obj(objeto) ?? {};
  const trib = obj(o['tribCalc']) ?? {};
  const ibscbs = obj(trib['IBSCBS']);
  const memoria = obj(ibscbs?.['memoriaCalculo']) ?? {};
  const g = obj(ibscbs?.['gIBSCBS']);
  const base = txt(g?.['vBC']);
  const tributos: LeituraTributo[] = [];
  const outros: string[] = [];
  if (g !== null) {
    const cbs = lerCbsIbs('CBS', obj(g['gCBS']), base, 'pCBS', 'vCBS', txt(memoria['cbs']) ?? '');
    const uf = lerCbsIbs('IBS estadual', obj(g['gIBSUF']), base, 'pIBSUF', 'vIBSUF', txt(memoria['ibsUF']) ?? '');
    const mun = lerCbsIbs('IBS municipal', obj(g['gIBSMun']), base, 'pIBSMun', 'vIBSMun', txt(memoria['ibsMun']) ?? '');
    for (const t of [cbs, uf, mun]) if (t !== null) tributos.push(t);
    for (const chave of Object.keys(g)) {
      if (!['vBC', 'gCBS', 'gIBSUF', 'gIBSMun', 'vIBS'].includes(chave)) outros.push(NOMES_OUTROS[chave] ?? chave);
    }
  }
  const is = obj(trib['IS']);
  if (is !== null) {
    const linhas: string[] = [];
    const vBC = txt(is['vBCIS']);
    const pIS = txt(is['pIS']);
    const pEsp = txt(is['pISEspec']);
    const q = txt(is['qTrib']);
    const u = txt(is['uTrib']);
    const v = txt(is['vIS']);
    if (vBC !== null) linhas.push(`Base de cálculo: ${reais(vBC)}`);
    if (pIS !== null) linhas.push(`Alíquota ad valorem: ${pct(pIS)}`);
    if (pEsp !== null) linhas.push(`Alíquota específica (ad rem): ${formatarDecimal(pEsp)}${u === null ? '' : ` por ${u}`}`);
    if (q !== null) linhas.push(`Quantidade: ${formatarDecimal(q)}${u === null ? '' : ` ${u}`}`);
    if (v !== null) linhas.push(`Imposto Seletivo desta operação: ${reais(v)}`);
    tributos.push({ tributo: 'Imposto Seletivo', linhas, original: txt(is['memoriaCalculo']) ?? '' });
  }
  return {
    nObj: txt(o['nObj']) ?? '',
    cst: txt(ibscbs?.['CST']) ?? txt(is?.['CSTIS']) ?? '',
    cClassTrib: txt(ibscbs?.['cClassTrib']) ?? txt(is?.['cClassTribIS']) ?? '',
    tributos,
    outros,
  };
}
