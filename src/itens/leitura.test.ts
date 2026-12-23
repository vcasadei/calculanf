import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PASTA_REFERENCIAS, temReferencias } from '../../tests/support/dados.ts';
import { formatarDecimal, lerItem } from './leitura.ts';

const ITEM_REDUZIDO = {
  nObj: 1,
  tribCalc: {
    IBSCBS: {
      CST: '515',
      cClassTrib: '515001',
      gIBSCBS: {
        vBC: '1000.00',
        gIBSUF: { pIBSUF: '0.10', gDif: { pDif: '100.00', vDif: '0.40' }, gRed: { pRedAliq: '60.00', pAliqEfet: '0.04' }, vIBSUF: '0.00' },
        gIBSMun: { pIBSMun: '0.00', vIBSMun: '0.00' },
        vIBS: '0.00',
        gCBS: { pCBS: '0.90', gRed: { pRedAliq: '60.00' }, gDif: { pDif: '100.00' }, vCBS: '0.00' },
        gTribRegular: { x: '1.00' },
        gNovo: {},
      },
      memoriaCalculo: { cbs: 'Texto oficial da CBS', ibsUF: 'Texto UF', ibsMun: 'Texto Mun' },
    },
  },
};

describe('plain reading of an item (invoice-item-calculator: Memória de cálculo)', () => {
  it('Reading the memória: base, rate, reduction, deferral and value, with the official text beside', () => {
    const l = lerItem(ITEM_REDUZIDO);
    expect(l).toMatchObject({ nObj: '1', cst: '515', cClassTrib: '515001', outros: ['tributação regular', 'gNovo'] });
    expect(l.tributos.map((t) => t.tributo)).toEqual(['CBS', 'IBS estadual', 'IBS municipal']);
    expect(l.tributos[1]).toEqual({
      tributo: 'IBS estadual',
      original: 'Texto UF',
      linhas: [
        'Base de cálculo: R$ 1.000,00',
        'Alíquota: 0,10%',
        'Redução de 60,00% na alíquota: alíquota efetiva de 0,04%',
        'Diferimento de 100,00%: R$ 0,40 ficam diferidos (pagos em outra etapa)',
        'IBS estadual desta operação: R$ 0,00',
      ],
    });
    expect(l.tributos[0]?.linhas).toContain('Redução de 60,00% na alíquota');
    expect(l.tributos[0]?.linhas).toContain('Diferimento de 100,00%');
  });

  it('reads the Imposto Seletivo', () => {
    const l = lerItem({ nObj: 2, tribCalc: { IS: { CSTIS: '000', cClassTribIS: '000001', vBCIS: '892.50', pIS: '25.00', pISEspec: '1.5', uTrib: 'VN', qTrib: '1', vIS: '223.12', memoriaCalculo: 'Oficial' } } });
    expect(l.cst).toBe('000');
    expect(l.tributos).toEqual([
      {
        tributo: 'Imposto Seletivo',
        original: 'Oficial',
        linhas: ['Base de cálculo: R$ 892,50', 'Alíquota ad valorem: 25,00%', 'Alíquota específica (ad rem): 1,5 por VN', 'Quantidade: 1 VN', 'Imposto Seletivo desta operação: R$ 223,12'],
      },
    ]);
    expect(lerItem({ tribCalc: { IS: {} } }).tributos[0]).toEqual({ tributo: 'Imposto Seletivo', linhas: [], original: '' });
  });

  it('reads an empty or odd object without failing', () => {
    expect(lerItem(null)).toEqual({ nObj: '', cst: '', cClassTrib: '', tributos: [], outros: [] });
    expect(lerItem({ tribCalc: { IBSCBS: { gIBSCBS: {} } } }).tributos).toEqual([]);
  });

  it('formats decimals the Brazilian way without arithmetic', () => {
    expect(formatarDecimal('1234567.89')).toBe('1.234.567,89');
    expect(formatarDecimal('-1000')).toBe('-1.000');
    expect(formatarDecimal('0.10')).toBe('0,10');
  });

  // Every number the reading shows must be a number of the ROC itself.
  it.skipIf(!temReferencias)('only shows numbers the official result carries, for every recorded answer', () => {
    const numerosDe = (texto: string): string[] => (texto.match(/\d[\d.]*(?:,\d+)?/g) ?? []).map((n) => n.replace(/\./g, '').replace(',', '.'));
    let lidos = 0;
    const visitar = (pasta: string): void => {
      for (const nome of readdirSync(pasta)) {
        const caminho = join(pasta, nome);
        if (statSync(caminho).isDirectory()) { visitar(caminho); continue; }
        const r = JSON.parse(readFileSync(caminho, 'utf8')) as { status: number; body: { objetos?: unknown[] } };
        if (r.status !== 200) continue;
        for (const objeto of r.body.objetos ?? []) {
          const doRoc = new Set(numerosDe(JSON.stringify(objeto).replace(/"(\d+)\.(\d+)"/g, '"$1,$2"')));
          for (const t of lerItem(objeto).tributos) for (const linha of t.linhas) for (const n of numerosDe(linha)) expect(doRoc.has(n), `${nome}: ${linha}`).toBe(true);
          lidos++;
        }
      }
    };
    visitar(join(PASTA_REFERENCIAS, 'regime-geral'));
    expect(lidos).toBeGreaterThan(100);
  });
});
