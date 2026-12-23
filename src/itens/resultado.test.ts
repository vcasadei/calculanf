import { describe, expect, it } from 'vitest';
import { faixaDeItens, linhasDoResultado, totaisDoResultado, valorEm } from './resultado.ts';

const ROC = {
  objetos: [
    { nObj: 1, tribCalc: { IBSCBS: { gIBSCBS: { vBC: '200.00', gCBS: { vCBS: '1.80' }, gIBSUF: { vIBSUF: '0.20' }, gIBSMun: { vIBSMun: '0.00' } } } } },
    { nObj: 2, tribCalc: { IS: { vBCIS: '50.00', vIS: '5.00' } } },
  ],
  total: { tribCalc: { ISTot: { vIS: '5.00' }, IBSCBSTot: { vBCIBSCBS: '200.00', gCBS: { vCBS: '1.80' }, gIBS: { vIBS: '0.20', gIBSUF: { vIBSUF: '0.20' }, gIBSMun: { vIBSMun: '0.00' } } } } },
};

describe('result table read from the ROC (invoice-item-calculator: Two items)', () => {
  it("reads each item's base and taxes, null where the ROC has none", () => {
    expect(linhasDoResultado(ROC)).toEqual([
      { nObj: '1', base: '200.00', cbs: '1.80', ibsUf: '0.20', ibsMun: '0.00', is: null },
      { nObj: '2', base: '50.00', cbs: null, ibsUf: null, ibsMun: null, is: '5.00' },
    ]);
    expect(linhasDoResultado({})).toEqual([]);
  });

  it("takes the totals from the ROC's own total group", () => {
    expect(totaisDoResultado(ROC)).toEqual({ base: '200.00', cbs: '1.80', ibsUf: '0.20', ibsMun: '0.00', ibs: '0.20', is: '5.00' });
    expect(totaisDoResultado({ total: {} })).toEqual({ base: null, cbs: null, ibsUf: null, ibsMun: null, ibs: null, is: null });
  });

  it('reads paths safely', () => {
    expect(valorEm({ a: [1] }, 'a', '0')).toBeNull();
    expect(valorEm({ a: { b: true } }, 'a', 'b')).toBeNull();
  });

  it('bands the number of items', () => {
    expect([1, 2, 5, 6, 40].map(faixaDeItens)).toEqual(['1', '2-5', '2-5', '6+', '6+']);
  });
});
