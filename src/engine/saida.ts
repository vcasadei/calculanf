/**
 * Output model of `POST /regime-geral` (the ROC), its totals and its JSON form: property
 * order from `@JsonPropertyOrder`, nulls omitted (`NON_NULL`), numbers through the layout
 * serializers.
 * Ports: src/main/java/br/gov/serpro/rtc/api/model/roc/*.java,
 * src/main/java/br/gov/serpro/rtc/api/model/roc/reduce/*.java,
 * src/main/java/br/gov/serpro/rtc/domain/service/calculotributo/model/*.java (CbsIbsOutput and groups)
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import { tCST, tcClassTrib, tDec0302_04, tDec1104OpRTC, tDec1302, uTrib } from './formatos.ts';

const ZERO = (): BigDecimal => Big(0);
type D = BigDecimal | null;

/** ReducaoAliquotaDomain */
export interface ReducaoAliquota {
  pRedAliq: D;
  pAliqEfet: D;
}
/** DiferimentoDomain */
export interface Diferimento {
  pDif: D;
  vDif: D;
}
/** TributacaoRegularOutput */
export interface TributacaoRegularOutput {
  cst: string | null;
  cClassTrib: string | null;
  baseCalculo: D;
  aliquotaEfetiva: D;
  tributoDevido: D;
}
/** TributacaoCompraGovernamentalDomain */
export interface TributacaoCompraGov {
  pAliqIBSUF: D;
  vTribIBSUF: D;
  pAliqIBSMun: D;
  vTribIBSMun: D;
  pAliqCBS: D;
  vTribCBS: D;
}
/** GrupoEtapaMonofasiaOutput */
export interface EtapaMonofasia {
  quantidade: D;
  aliquotaAdRem: D;
  valor: D;
}
/** GrupoDiferimentoMonofasiaOutput */
export interface DiferimentoMonofasia {
  valorDiferimento: D;
  percentualDiferimento: D;
}
/** GrupoMonofasiaOutput */
export interface GrupoMonofasia {
  tributoMonofasico: EtapaMonofasia | null;
  tributoSujeitoRetencao: EtapaMonofasia | null;
  tributoRetido: EtapaMonofasia | null;
  tributoDiferido: DiferimentoMonofasia | null;
}
/** CbsIbsOutput: the result of one of CBS, IBS UF or IBS Mun for an item. */
export interface CbsIbsOutput {
  aliquota: D;
  baseCalculo: D;
  quantidade: D;
  tributoCalculado: D;
  tributoDevido: D;
  grupoReducao: ReducaoAliquota | null;
  tributacaoRegular: TributacaoRegularOutput | null;
  compraGovernamental: TributacaoCompraGov | null;
  grupoDiferimento: Diferimento | null;
  grupoMonofasia: GrupoMonofasia | null;
}

/** An empty CbsIbsOutput (all fields null), like `CbsIbsOutput.builder().build()`. */
export function cbsIbsVazio(): CbsIbsOutput {
  return {
    aliquota: null,
    baseCalculo: null,
    quantidade: null,
    tributoCalculado: null,
    tributoDevido: null,
    grupoReducao: null,
    tributacaoRegular: null,
    compraGovernamental: null,
    grupoDiferimento: null,
    grupoMonofasia: null,
  };
}

/** CBSDomain, IBSUFDomain and IBSMunDomain share this shape. */
export interface GrupoTributo {
  aliquota: D;
  gDif: Diferimento | null;
  gRed: ReducaoAliquota | null;
  valor: D;
}
/** TributacaoRegularDomain */
export interface TributacaoRegular {
  CSTReg: string | null;
  cClassTribReg: string | null;
  pAliqEfetRegIBSUF: D;
  vTribRegIBSUF: D;
  pAliqEfetRegIBSMun: D;
  vTribRegIBSMun: D;
  pAliqEfetRegCBS: D;
  vTribRegCBS: D;
}
/** GrupoIBSCBSDomain */
export interface GrupoIBSCBS {
  vBC: D;
  gIBSUF: GrupoTributo | null;
  gIBSMun: GrupoTributo | null;
  vIBS: D;
  gCBS: GrupoTributo | null;
  gTribRegular: TributacaoRegular | null;
  gTribCompraGov: TributacaoCompraGov | null;
}
/** MonofasiaPadraoDomain */
export interface MonoPadrao {
  qBCMono: D;
  adRemIBS: D;
  adRemCBS: D;
  vIBSMono: D;
  vCBSMono: D;
}
/** MonofasiaRetencaoDomain */
export interface MonoReten {
  qBCMonoReten: D;
  adRemIBSReten: D;
  vIBSMonoReten: D;
  adRemCBSReten: D;
  vCBSMonoReten: D;
}
/** MonofasiaRetidoAnteriormenteDomain */
export interface MonoRet {
  qBCMonoRet: D;
  adRemIBSRet: D;
  vIBSMonoRet: D;
  adRemCBSRet: D;
  vCBSMonoRet: D;
}
/** MonofasiaDiferimentoDomain */
export interface MonoDif {
  pDifIBS: D;
  vIBSMonoDif: D;
  pDifCBS: D;
  vCBSMonoDif: D;
}
/** MonofasiaDomain */
export interface Monofasia {
  gMonoPadrao: MonoPadrao | null;
  gMonoReten: MonoReten | null;
  gMonoRet: MonoRet | null;
  gMonoDif: MonoDif | null;
  vTotIBSMonoItem: D;
  vTotCBSMonoItem: D;
}
/** MemoriaCalculoDomain */
export interface MemoriaCalculo {
  cbs: string | null;
  ibsUF: string | null;
  ibsMun: string | null;
}
/** IBSCBSDomain */
export interface IBSCBS {
  CST: string | null;
  cClassTrib: string | null;
  gIBSCBS: GrupoIBSCBS | null;
  gIBSCBSMono: Monofasia | null;
  memoriaCalculo: MemoriaCalculo | null;
}
/** ImpostoSeletivoDomain */
export interface ImpostoSeletivo {
  CSTIS: string | null;
  cClassTribIS: string | null;
  vBCIS: D;
  pIS: D;
  pISEspec: D;
  adRemIS: D;
  uTrib: string | null;
  qTrib: D;
  vIS: D;
  memoriaCalculo: string | null;
}
/** TributosDomain */
export interface Tributos {
  IS: ImpostoSeletivo | null;
  IBSCBS: IBSCBS | null;
}
/** ObjetoDomain */
export interface Objeto {
  nObj: number | null;
  tribCalc: Tributos | null;
  calculoSimulado: boolean;
}
/** CompraGovernamentalDomain */
export interface CompraGovernamental {
  tpEnteGov: number | null;
  pRedutor: D;
  tpOperGov: number | null;
}
/** ROCDomain */
export interface ROC {
  oper: { gCompraGov: CompraGovernamental | null } | null;
  objetos: Objeto[];
}

// ---------------------------------------------------------------- monofasia (from the three outputs)

function mergeEtapa(g1: EtapaMonofasia | null, g2: EtapaMonofasia | null): EtapaMonofasia | null {
  if (g1 === null) return g2;
  if (g2 === null) return g1;
  return {
    quantidade: g1.quantidade ?? g2.quantidade,
    aliquotaAdRem: g1.aliquotaAdRem ?? g2.aliquotaAdRem,
    valor: (g1.valor ?? ZERO()).add(g2.valor ?? ZERO()),
  };
}

function etapa(o: CbsIbsOutput | null, k: 'tributoMonofasico' | 'tributoSujeitoRetencao' | 'tributoRetido'): EtapaMonofasia | null {
  return o?.grupoMonofasia?.[k] ?? null;
}

/** MonofasiaPadraoDomain.create */
export function criarMonoPadrao(cbs: CbsIbsOutput | null, ibsUF: CbsIbsOutput | null): MonoPadrao | null {
  const c = etapa(cbs, 'tributoMonofasico');
  let b: MonoPadrao | null = c === null ? null : { qBCMono: c.quantidade, adRemIBS: ZERO(), adRemCBS: c.aliquotaAdRem, vIBSMono: ZERO(), vCBSMono: c.valor };
  const uf = etapa(ibsUF, 'tributoMonofasico');
  if (uf !== null) {
    const t = mergeEtapa(uf, null) as EtapaMonofasia;
    b ??= { qBCMono: ZERO(), adRemIBS: ZERO(), adRemCBS: ZERO(), vIBSMono: ZERO(), vCBSMono: ZERO() };
    b.qBCMono = t.quantidade;
    b.adRemIBS = t.aliquotaAdRem;
    b.vIBSMono = t.valor;
    return b;
  }
  return null;
}

/** MonofasiaRetencaoDomain.create */
export function criarMonoReten(cbs: CbsIbsOutput | null, ibsUF: CbsIbsOutput | null): MonoReten | null {
  const c = etapa(cbs, 'tributoSujeitoRetencao');
  let b: MonoReten | null =
    c === null ? null : { qBCMonoReten: c.quantidade, adRemIBSReten: ZERO(), vIBSMonoReten: ZERO(), adRemCBSReten: c.aliquotaAdRem, vCBSMonoReten: c.valor };
  const uf = etapa(ibsUF, 'tributoSujeitoRetencao');
  if (uf !== null) {
    b ??= { qBCMonoReten: ZERO(), adRemIBSReten: ZERO(), vIBSMonoReten: ZERO(), adRemCBSReten: ZERO(), vCBSMonoReten: ZERO() };
    b.qBCMonoReten = uf.quantidade;
    b.adRemIBSReten = uf.aliquotaAdRem;
    b.vIBSMonoReten = uf.valor;
    return b;
  }
  return null;
}

/** MonofasiaRetidoAnteriormenteDomain.create */
export function criarMonoRet(cbs: CbsIbsOutput | null, ibsUF: CbsIbsOutput | null): MonoRet | null {
  const c = etapa(cbs, 'tributoRetido');
  let b: MonoRet | null =
    c === null ? null : { qBCMonoRet: c.quantidade, adRemIBSRet: ZERO(), vIBSMonoRet: ZERO(), adRemCBSRet: c.aliquotaAdRem, vCBSMonoRet: c.valor };
  const uf = etapa(ibsUF, 'tributoRetido');
  if (uf !== null) {
    b ??= { qBCMonoRet: ZERO(), adRemIBSRet: ZERO(), vIBSMonoRet: ZERO(), adRemCBSRet: ZERO(), vCBSMonoRet: ZERO() };
    b.qBCMonoRet = uf.quantidade;
    b.adRemIBSRet = uf.aliquotaAdRem;
    b.vIBSMonoRet = uf.valor;
    return b;
  }
  return null;
}

/** MonofasiaDiferimentoDomain.create */
export function criarMonoDif(cbs: CbsIbsOutput | null, ibsUF: CbsIbsOutput | null): MonoDif | null {
  const c = cbs?.grupoMonofasia?.tributoDiferido ?? null;
  let b: MonoDif | null = c === null ? null : { pDifIBS: ZERO(), vIBSMonoDif: ZERO(), pDifCBS: c.percentualDiferimento, vCBSMonoDif: c.valorDiferimento };
  const uf = ibsUF?.grupoMonofasia?.tributoDiferido ?? null;
  if (uf !== null) {
    b ??= { pDifIBS: ZERO(), vIBSMonoDif: ZERO(), pDifCBS: ZERO(), vCBSMonoDif: ZERO() };
    b.pDifIBS = uf.percentualDiferimento;
    b.vIBSMonoDif = uf.valorDiferimento;
    return b;
  }
  return null;
}

// ---------------------------------------------------------------- totals

const z = (v: D): BigDecimal => v ?? ZERO();

function somar(itens: Objeto[], valor: (o: Objeto) => D | undefined, filtro: (o: Objeto) => boolean): BigDecimal {
  return itens.filter(filtro).reduce((s, o) => s.add(z(valor(o) ?? null)), ZERO());
}

const grupo = (o: Objeto) => o.tribCalc?.IBSCBS?.gIBSCBS ?? null;
const mono = (o: Objeto) => o.tribCalc?.IBSCBS?.gIBSCBSMono ?? null;

function totalTributo(itens: Objeto[], g: (x: GrupoIBSCBS) => GrupoTributo | null, nome: string): Record<string, string | null> | null {
  const comGrupo = itens.filter((o) => {
    const x = grupo(o);
    return x !== null && g(x) !== null;
  });
  if (comGrupo.length === 0) return null;
  const sel = (o: Objeto) => g(grupo(o) as GrupoIBSCBS) as GrupoTributo;
  return {
    vDif: tDec1302(somar(comGrupo, (o) => sel(o).gDif?.vDif ?? ZERO(), () => true)),
    vDevTrib: tDec1302(ZERO()),
    [nome]: tDec1302(somar(comGrupo, (o) => sel(o).valor, () => true)),
  };
}

const zeros = (...nomes: string[]) => Object.fromEntries(nomes.map((n) => [n, tDec1302(ZERO())]));

/**
 * ValoresTotaisDomain.create, already serialized. Credit groups (presumido, estorno) are
 * never filled by upstream's regime-geral calculation, so they total zero or are omitted.
 * @param itens - The calculated items.
 */
export function totais(itens: Objeto[]): Record<string, unknown> {
  const tribCalc: Record<string, unknown> = {};
  if (itens.some((o) => o.tribCalc?.IS != null)) {
    tribCalc['ISTot'] = { vIS: tDec1302(somar(itens, (o) => o.tribCalc?.IS?.vIS ?? ZERO(), (o) => o.tribCalc?.IS != null)) };
  }
  if (itens.length > 0) {
    const gIBSUF = totalTributo(itens, (x) => x.gIBSUF, 'vIBSUF') ?? zeros('vDif', 'vDevTrib', 'vIBSUF');
    const gIBSMun = totalTributo(itens, (x) => x.gIBSMun, 'vIBSMun') ?? zeros('vDif', 'vDevTrib', 'vIBSMun');
    const gCBSBase = totalTributo(itens, (x) => x.gCBS, 'vCBS');
    const gCBS = gCBSBase === null ? zeros('vDif', 'vDevTrib', 'vCBS', 'vCredPres', 'vCredPresCondSus') : { ...gCBSBase, ...zeros('vCredPres', 'vCredPresCondSus') };
    const comMono = itens.filter((o) => mono(o) !== null);
    const somaMono = (f: (m: Monofasia) => D) => tDec1302(somar(comMono, (o) => f(mono(o) as Monofasia), () => true));
    tribCalc['IBSCBSTot'] = {
      vBCIBSCBS: tDec1302(somar(itens, (o) => grupo(o)?.vBC, (o) => grupo(o)?.vBC != null)),
      gIBS: {
        gIBSUF,
        gIBSMun,
        vIBS: tDec1302(somar(itens, (o) => grupo(o)?.vIBS, (o) => grupo(o)?.vIBS != null)),
        ...zeros('vCredPres', 'vCredPresCondSus'),
      },
      gCBS,
      gMono: {
        vIBSMono: somaMono((m) => m.gMonoPadrao?.vIBSMono ?? ZERO()),
        vCBSMono: somaMono((m) => m.gMonoPadrao?.vCBSMono ?? ZERO()),
        vIBSMonoReten: somaMono((m) => m.gMonoReten?.vIBSMonoReten ?? ZERO()),
        vCBSMonoReten: somaMono((m) => m.gMonoReten?.vCBSMonoReten ?? ZERO()),
        vIBSMonoRet: somaMono((m) => m.gMonoRet?.vIBSMonoRet ?? ZERO()),
        vCBSMonoRet: somaMono((m) => m.gMonoRet?.vCBSMonoRet ?? ZERO()),
      },
    };
  }
  return { tribCalc };
}

// ---------------------------------------------------------------- JSON

/** Builds an object from [key, value] pairs, dropping null values (NON_NULL). */
function obj(pares: [string, unknown][]): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  for (const [k, v] of pares) if (v !== null && v !== undefined) o[k] = v;
  return o;
}

const red = (r: ReducaoAliquota | null) => (r === null ? null : obj([['pRedAliq', tDec0302_04(r.pRedAliq)], ['pAliqEfet', tDec0302_04(r.pAliqEfet)]]));
const dif = (d: Diferimento | null) => (d === null ? null : obj([['pDif', tDec0302_04(d.pDif)], ['vDif', tDec1302(d.vDif)]]));

function tributoJson(t: GrupoTributo | null, p: string, v: string): Record<string, unknown> | null {
  if (t === null) return null;
  return obj([[p, tDec0302_04(t.aliquota)], ['gDif', dif(t.gDif)], ['gRed', red(t.gRed)], [v, tDec1302(t.valor)]]);
}

function compraGovJson(c: TributacaoCompraGov | null): Record<string, unknown> | null {
  if (c === null) return null;
  return obj([
    ['pAliqIBSUF', tDec0302_04(c.pAliqIBSUF)],
    ['vTribIBSUF', tDec1302(c.vTribIBSUF)],
    ['pAliqIBSMun', tDec0302_04(c.pAliqIBSMun)],
    ['vTribIBSMun', tDec1302(c.vTribIBSMun)],
    ['pAliqCBS', tDec0302_04(c.pAliqCBS)],
    ['vTribCBS', tDec1302(c.vTribCBS)],
  ]);
}

function monofasiaJson(m: Monofasia | null): Record<string, unknown> | null {
  if (m === null) return null;
  const p = m.gMonoPadrao;
  const re = m.gMonoReten;
  const rt = m.gMonoRet;
  const df = m.gMonoDif;
  return obj([
    ['gMonoPadrao', p && obj([['qBCMono', tDec1104OpRTC(p.qBCMono)], ['adRemIBS', tDec0302_04(p.adRemIBS)], ['adRemCBS', tDec0302_04(p.adRemCBS)], ['vIBSMono', tDec1302(p.vIBSMono)], ['vCBSMono', tDec1302(p.vCBSMono)]])],
    ['gMonoReten', re && obj([['qBCMonoReten', tDec1104OpRTC(re.qBCMonoReten)], ['adRemIBSReten', tDec0302_04(re.adRemIBSReten)], ['vIBSMonoReten', tDec1302(re.vIBSMonoReten)], ['adRemCBSReten', tDec0302_04(re.adRemCBSReten)], ['vCBSMonoReten', tDec1302(re.vCBSMonoReten)]])],
    ['gMonoRet', rt && obj([['qBCMonoRet', tDec1104OpRTC(rt.qBCMonoRet)], ['adRemIBSRet', tDec0302_04(rt.adRemIBSRet)], ['vIBSMonoRet', tDec1302(rt.vIBSMonoRet)], ['adRemCBSRet', tDec0302_04(rt.adRemCBSRet)], ['vCBSMonoRet', tDec1302(rt.vCBSMonoRet)]])],
    ['gMonoDif', df && obj([['pDifIBS', tDec0302_04(df.pDifIBS)], ['vIBSMonoDif', tDec1302(df.vIBSMonoDif)], ['pDifCBS', tDec0302_04(df.pDifCBS)], ['vCBSMonoDif', tDec1302(df.vCBSMonoDif)]])],
    ['vTotIBSMonoItem', tDec1302(m.vTotIBSMonoItem ?? ZERO())],
    ['vTotCBSMonoItem', tDec1302(m.vTotCBSMonoItem ?? ZERO())],
  ]);
}

function ibsCbsJson(i: IBSCBS | null): Record<string, unknown> | null {
  if (i === null) return null;
  const g = i.gIBSCBS;
  const r = g?.gTribRegular ?? null;
  return obj([
    ['CST', tCST(i.CST)],
    ['cClassTrib', tcClassTrib(i.cClassTrib)],
    [
      'gIBSCBS',
      g &&
        obj([
          ['vBC', tDec1302(g.vBC)],
          ['gIBSUF', tributoJson(g.gIBSUF, 'pIBSUF', 'vIBSUF')],
          ['gIBSMun', tributoJson(g.gIBSMun, 'pIBSMun', 'vIBSMun')],
          ['vIBS', tDec1302(g.vIBS)],
          ['gCBS', tributoJson(g.gCBS, 'pCBS', 'vCBS')],
          [
            'gTribRegular',
            r &&
              obj([
                ['CSTReg', tCST(r.CSTReg)],
                ['cClassTribReg', tcClassTrib(r.cClassTribReg)],
                ['pAliqEfetRegIBSUF', tDec0302_04(r.pAliqEfetRegIBSUF)],
                ['vTribRegIBSUF', tDec1302(r.vTribRegIBSUF)],
                ['pAliqEfetRegIBSMun', tDec0302_04(r.pAliqEfetRegIBSMun)],
                ['vTribRegIBSMun', tDec1302(r.vTribRegIBSMun)],
                ['pAliqEfetRegCBS', tDec0302_04(r.pAliqEfetRegCBS)],
                ['vTribRegCBS', tDec1302(r.vTribRegCBS)],
              ]),
          ],
          ['gTribCompraGov', compraGovJson(g.gTribCompraGov)],
        ]),
    ],
    ['gIBSCBSMono', monofasiaJson(i.gIBSCBSMono)],
    ['memoriaCalculo', i.memoriaCalculo && obj([['cbs', i.memoriaCalculo.cbs], ['ibsUF', i.memoriaCalculo.ibsUF], ['ibsMun', i.memoriaCalculo.ibsMun]])],
  ]);
}

function isJson(s: ImpostoSeletivo | null): Record<string, unknown> | null {
  if (s === null) return null;
  return obj([
    ['CSTIS', tCST(s.CSTIS)],
    ['cClassTribIS', tcClassTrib(s.cClassTribIS)],
    ['vBCIS', tDec1302(s.vBCIS)],
    ['pIS', tDec0302_04(s.pIS)],
    ['pISEspec', tDec0302_04(s.pISEspec)],
    ['adRemIS', tDec0302_04(s.adRemIS)],
    ['uTrib', uTrib(s.uTrib)],
    ['qTrib', tDec1104OpRTC(s.qTrib)],
    ['vIS', tDec1302(s.vIS)],
    ['memoriaCalculo', s.memoriaCalculo],
  ]);
}

/**
 * Serializes the ROC as Jackson does upstream.
 * @param roc - The calculation result.
 * @returns A plain object ready for `JSON.stringify`.
 */
export function rocJson(roc: ROC): Record<string, unknown> {
  const g = roc.oper?.gCompraGov ?? null;
  return obj([
    ['oper', roc.oper && obj([['gCompraGov', g && obj([['tpEnteGov', g.tpEnteGov], ['pRedutor', tDec0302_04(g.pRedutor)], ['tpOperGov', g.tpOperGov]])]])],
    [
      'objetos',
      roc.objetos.map((o) =>
        obj([
          ['nObj', o.nObj],
          ['tribCalc', o.tribCalc && obj([['IS', isJson(o.tribCalc.IS)], ['IBSCBS', ibsCbsJson(o.tribCalc.IBSCBS)]])],
          ['calculoSimulado', o.calculoSimulado],
        ]),
      ),
    ],
    ['total', totais(roc.objetos)],
  ]);
}
