import { Big } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import {
  cbsIbsVazio,
  criarMonoDif,
  criarMonoPadrao,
  criarMonoRet,
  criarMonoReten,
  rocJson,
  totais,
  type CbsIbsOutput,
  type EtapaMonofasia,
  type Objeto,
  type ROC,
} from './saida.ts';

const b = (v: string) => Big(v);
/** JSON text keeps key order, which `toEqual` ignores. */
const texto = (v: unknown) => JSON.stringify(v);
/** Reads a value of serialized JSON by a dotted path. */
function em(raiz: unknown, caminho: string): unknown {
  return caminho.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], raiz);
}
const chaves = (raiz: unknown, caminho: string) => Object.keys(em(raiz, caminho) as object);
/** Decimal fields as plain strings, for comparing groups of BigDecimal values. */
const planos = (o: object | null) => (o === null ? null : Object.fromEntries(Object.entries(o).map(([k, v]) => [k, (v as { toPlainString(): string }).toPlainString()])));

const etapa = (q: string, adRem: string, valor: string): EtapaMonofasia => ({ quantidade: b(q), aliquotaAdRem: b(adRem), valor: b(valor) });
function comMonofasia(g: Partial<NonNullable<CbsIbsOutput['grupoMonofasia']>>): CbsIbsOutput {
  return { ...cbsIbsVazio(), grupoMonofasia: { tributoMonofasico: null, tributoSujeitoRetencao: null, tributoRetido: null, tributoDiferido: null, ...g } };
}

/** The first item of Teste_Varios_Itens, built by hand. */
const itemVariosItens: Objeto = {
  nObj: 1,
  calculoSimulado: true,
  tribCalc: {
    IS: {
      CSTIS: '000', cClassTribIS: '000001', vBCIS: b('200'), pIS: b('13'), pISEspec: b('21.3'), adRemIS: b('21.3'),
      uTrib: 'VN', qTrib: b('1'), vIS: b('47.30'), memoriaCalculo: 'memória IS',
    },
    IBSCBS: {
      CST: '000',
      cClassTrib: '000001',
      gIBSCBS: {
        vBC: b('247.3'),
        gIBSUF: { aliquota: b('0.05'), gDif: null, gRed: null, valor: b('0.12365') },
        gIBSMun: { aliquota: b('0.05'), gDif: null, gRed: null, valor: b('0.12365') },
        vIBS: b('0.24'),
        gCBS: { aliquota: b('8.4'), gDif: null, gRed: null, valor: b('20.7732') },
        gTribRegular: null,
        gTribCompraGov: null,
      },
      gIBSCBSMono: null,
      memoriaCalculo: { cbs: 'memória CBS', ibsUF: 'memória UF', ibsMun: 'memória Mun' },
    },
  },
};

describe('rocJson', () => {
  it('serializes a hand-built item to the shape of Teste_Varios_Itens, in the official key order', () => {
    const json = rocJson({ oper: null, objetos: [itemVariosItens] });
    expect(texto(json.objetos)).toBe(
      texto([
        {
          nObj: 1,
          tribCalc: {
            IS: { CSTIS: '000', cClassTribIS: '000001', vBCIS: '200.00', pIS: '13.00', pISEspec: '21.30', adRemIS: '21.30', uTrib: 'VN', qTrib: '1', vIS: '47.30', memoriaCalculo: 'memória IS' },
            IBSCBS: {
              CST: '000',
              cClassTrib: '000001',
              gIBSCBS: { vBC: '247.30', gIBSUF: { pIBSUF: '0.05', vIBSUF: '0.12' }, gIBSMun: { pIBSMun: '0.05', vIBSMun: '0.12' }, vIBS: '0.24', gCBS: { pCBS: '8.40', vCBS: '20.77' } },
              memoriaCalculo: { cbs: 'memória CBS', ibsUF: 'memória UF', ibsMun: 'memória Mun' },
            },
          },
          calculoSimulado: true,
        },
      ]),
    );
    expect(Object.keys(json)).toEqual(['objetos', 'total']);
  });

  it('serializes government purchase, regular taxation, deferral, reduction and monophase groups', () => {
    const roc: ROC = {
      oper: { gCompraGov: { tpEnteGov: 1, pRedutor: b('10'), tpOperGov: 2 } },
      objetos: [
        {
          nObj: 2,
          calculoSimulado: false,
          tribCalc: {
            IS: null,
            IBSCBS: {
              CST: '510',
              cClassTrib: '510001',
              gIBSCBS: {
                vBC: b('100'),
                gIBSUF: { aliquota: b('0.1'), gDif: { pDif: b('100'), vDif: b('0.1') }, gRed: { pRedAliq: b('60'), pAliqEfet: b('0.04') }, valor: b('0') },
                gIBSMun: null,
                vIBS: b('0'),
                gCBS: { aliquota: b('0.9'), gDif: { pDif: b('100'), vDif: b('0.9') }, gRed: null, valor: b('0') },
                gTribRegular: {
                  CSTReg: '000', cClassTribReg: '000001', pAliqEfetRegIBSUF: b('0.1'), vTribRegIBSUF: b('0.1'),
                  pAliqEfetRegIBSMun: b('0'), vTribRegIBSMun: b('0'), pAliqEfetRegCBS: b('0.9'), vTribRegCBS: b('0.9'),
                },
                gTribCompraGov: { pAliqIBSUF: b('0.1'), vTribIBSUF: b('0.1'), pAliqIBSMun: b('0'), vTribIBSMun: b('0'), pAliqCBS: b('0.9'), vTribCBS: b('0.9') },
              },
              gIBSCBSMono: {
                gMonoPadrao: { qBCMono: b('10'), adRemIBS: b('0.5'), adRemCBS: b('1'), vIBSMono: b('5'), vCBSMono: b('10') },
                gMonoReten: { qBCMonoReten: b('10'), adRemIBSReten: b('0.5'), vIBSMonoReten: b('5'), adRemCBSReten: b('1'), vCBSMonoReten: b('10') },
                gMonoRet: { qBCMonoRet: b('10'), adRemIBSRet: b('0.5'), vIBSMonoRet: b('5'), adRemCBSRet: b('1'), vCBSMonoRet: b('10') },
                gMonoDif: { pDifIBS: b('10'), vIBSMonoDif: b('0.5'), pDifCBS: b('10'), vCBSMonoDif: b('1') },
                vTotIBSMonoItem: null,
                vTotCBSMonoItem: b('20'),
              },
              memoriaCalculo: null,
            },
          },
        },
        { nObj: 3, calculoSimulado: false, tribCalc: null },
      ],
    };
    const json = rocJson(roc);
    expect(texto(json.oper)).toBe(texto({ gCompraGov: { tpEnteGov: 1, pRedutor: '10.00', tpOperGov: 2 } }));
    const ibscbs = em(json, 'objetos.0.tribCalc.IBSCBS');
    expect(Object.keys(ibscbs as object)).toEqual(['CST', 'cClassTrib', 'gIBSCBS', 'gIBSCBSMono']);
    expect(texto(em(ibscbs, 'gIBSCBS.gIBSUF'))).toBe(texto({ pIBSUF: '0.10', gDif: { pDif: '100.00', vDif: '0.10' }, gRed: { pRedAliq: '60.00', pAliqEfet: '0.04' }, vIBSUF: '0.00' }));
    expect(chaves(ibscbs, 'gIBSCBS')).toEqual(['vBC', 'gIBSUF', 'vIBS', 'gCBS', 'gTribRegular', 'gTribCompraGov']);
    expect(em(ibscbs, 'gIBSCBS.gTribRegular.CSTReg')).toBe('000');
    expect(em(ibscbs, 'gIBSCBS.gTribCompraGov.vTribCBS')).toBe('0.90');
    expect(chaves(ibscbs, 'gIBSCBSMono')).toEqual(['gMonoPadrao', 'gMonoReten', 'gMonoRet', 'gMonoDif', 'vTotIBSMonoItem', 'vTotCBSMonoItem']);
    expect(em(ibscbs, 'gIBSCBSMono.vTotIBSMonoItem')).toBe('0.00');
    expect(em(ibscbs, 'gIBSCBSMono.gMonoPadrao.qBCMono')).toBe('10');
    expect(em(json, 'objetos.1')).toEqual({ nObj: 3, calculoSimulado: false });

    const total = em(json, 'total.tribCalc');
    expect(em(total, 'ISTot')).toBeUndefined();
    expect(texto(em(total, 'IBSCBSTot.gMono'))).toBe(
      texto({ vIBSMono: '5.00', vCBSMono: '10.00', vIBSMonoReten: '5.00', vCBSMonoReten: '10.00', vIBSMonoRet: '5.00', vCBSMonoRet: '10.00' }),
    );
    expect(texto(em(total, 'IBSCBSTot.gIBS.gIBSMun'))).toBe(texto({ vDif: '0.00', vDevTrib: '0.00', vIBSMun: '0.00' }));
    expect(texto(em(total, 'IBSCBSTot.gCBS'))).toBe(texto({ vDif: '0.90', vDevTrib: '0.00', vCBS: '0.00', vCredPres: '0.00', vCredPresCondSus: '0.00' }));
  });
});

describe('totais', () => {
  it('totals monophase items whose groups are partly absent, and Imposto Seletivo items without a value', () => {
    const is = itemVariosItens.tribCalc?.IS;
    if (is == null) throw new Error('fixture without IS');
    const itens: Objeto[] = [
      {
        nObj: 1,
        calculoSimulado: false,
        tribCalc: {
          IS: { ...is, vIS: null },
          IBSCBS: {
            CST: '620', cClassTrib: '620001', gIBSCBS: null, memoriaCalculo: null,
            gIBSCBSMono: { gMonoPadrao: null, gMonoReten: null, gMonoRet: null, gMonoDif: null, vTotIBSMonoItem: null, vTotCBSMonoItem: null },
          },
        },
      },
      { nObj: 2, calculoSimulado: false, tribCalc: { IS: is, IBSCBS: null } },
    ];
    const json = rocJson({ oper: null, objetos: itens });
    expect(em(json, 'total.tribCalc.ISTot.vIS')).toBe('47.30');
    expect(Object.values(em(json, 'total.tribCalc.IBSCBSTot.gMono') as object)).toEqual(['0.00', '0.00', '0.00', '0.00', '0.00', '0.00']);
    expect(em(json, 'objetos.0.tribCalc.IBSCBS.gIBSCBSMono')).toEqual({ vTotIBSMonoItem: '0.00', vTotCBSMonoItem: '0.00' });
    expect(em(json, 'objetos.1.tribCalc')).toHaveProperty('IS');
    expect(em(json, 'objetos.1.tribCalc')).not.toHaveProperty('IBSCBS');
  });

  it('has no tax totals for an empty list', () => {
    expect(totais([])).toEqual({ tribCalc: {} });
  });

  it('totals zero CBS and IBS when no item has the groups', () => {
    const total = totais([{ nObj: 1, calculoSimulado: false, tribCalc: { IS: null, IBSCBS: null } }]).tribCalc;
    expect(em(total, 'IBSCBSTot.vBCIBSCBS')).toBe('0.00');
    expect(em(total, 'IBSCBSTot.gCBS')).toEqual({ vDif: '0.00', vDevTrib: '0.00', vCBS: '0.00', vCredPres: '0.00', vCredPresCondSus: '0.00' });
  });
});

describe('monophase groups', () => {
  it('build the standard group only when IBS UF has it, filling CBS values when present', () => {
    const cbs = comMonofasia({ tributoMonofasico: etapa('10', '1.2', '12') });
    const uf = comMonofasia({ tributoMonofasico: etapa('10', '0.3', '3') });
    expect(planos(criarMonoPadrao(cbs, uf))).toEqual({ qBCMono: '10', adRemIBS: '0.3', adRemCBS: '1.2', vIBSMono: '3', vCBSMono: '12' });
    expect(planos(criarMonoPadrao(null, uf))).toMatchObject({ adRemCBS: '0', vIBSMono: '3' });
    expect(criarMonoPadrao(cbs, null)).toBeNull();
    expect(criarMonoPadrao(cbs, cbsIbsVazio())).toBeNull();
  });

  it('build the retention and previously retained groups the same way', () => {
    const cbs = comMonofasia({ tributoSujeitoRetencao: etapa('5', '1', '5'), tributoRetido: etapa('6', '1', '6') });
    const uf = comMonofasia({ tributoSujeitoRetencao: etapa('5', '0.2', '1'), tributoRetido: etapa('6', '0.2', '1.2') });
    expect(planos(criarMonoReten(cbs, uf))).toEqual({ qBCMonoReten: '5', adRemIBSReten: '0.2', vIBSMonoReten: '1', adRemCBSReten: '1', vCBSMonoReten: '5' });
    expect(planos(criarMonoReten(null, uf))).toMatchObject({ vCBSMonoReten: '0' });
    expect(criarMonoReten(cbs, null)).toBeNull();
    expect(planos(criarMonoRet(cbs, uf))).toEqual({ qBCMonoRet: '6', adRemIBSRet: '0.2', vIBSMonoRet: '1.2', adRemCBSRet: '1', vCBSMonoRet: '6' });
    expect(planos(criarMonoRet(null, uf))).toMatchObject({ vCBSMonoRet: '0' });
    expect(criarMonoRet(cbs, null)).toBeNull();
  });

  it('build the deferral group from the deferred values', () => {
    const cbs = comMonofasia({ tributoDiferido: { percentualDiferimento: b('40'), valorDiferimento: b('4') } });
    const uf = comMonofasia({ tributoDiferido: { percentualDiferimento: b('40'), valorDiferimento: b('1') } });
    expect(planos(criarMonoDif(cbs, uf))).toEqual({ pDifIBS: '40', vIBSMonoDif: '1', pDifCBS: '40', vCBSMonoDif: '4' });
    expect(planos(criarMonoDif(null, uf))).toMatchObject({ pDifCBS: '0' });
    expect(criarMonoDif(cbs, null)).toBeNull();
  });
});
