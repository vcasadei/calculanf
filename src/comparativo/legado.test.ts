import { Big } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { exemploLegado } from './exemplo-entradas.fixture.ts';
import { dadosExemplo } from './exemplo.fixture.ts';
import { estimarLegado, NAO_CONSIDERADO_LEGADO, type ResultadoLegado } from './legado.ts';

const dados = dadosExemplo();
const valores = (r: ResultadoLegado) => Object.fromEntries(r.parcelas.map((p) => [p.tributo, p.valor.toPlainString()]));

describe('legacy estimate (spec legacy-tax-estimation)', () => {
  it('Services in Lucro Presumido: cumulative PIS/COFINS and ISS', () => {
    const r = estimarLegado(dados, exemploLegado({ servicos: Big('10000'), aliquotaIss: Big('0.05') }));
    expect(valores(r)).toEqual({ PIS: '65.00', COFINS: '300.00', ISS: '500.00' });
    expect(r.total.toPlainString()).toBe('865.00');
  });

  it('Lucro Real with purchases: non-cumulative PIS/COFINS and ICMS, each net of credits', () => {
    const r = estimarLegado(dados, exemploLegado({ regime: 'real', mercadorias: Big('10000'), compras: Big('4000') }));
    expect(valores(r)).toEqual({ PIS: '99.00', COFINS: '456.00', ICMS: '1080.00' });
    const cofins = r.parcelas.find((p) => p.tributo === 'COFINS');
    expect([cofins?.debito.toPlainString(), cofins?.credito.toPlainString()]).toEqual(['760.00', '304.00']);
    expect(r.total.toPlainString()).toBe('1635.00');
  });

  it('ICMS from the state: the state\'s general rate with its source', () => {
    const r = estimarLegado(dados, exemploLegado({ uf: 'MG', mercadorias: Big('1000'), data: '2026-07-01' }));
    const icms = r.parcelas.find((p) => p.tributo === 'ICMS');
    expect(icms?.aliquota.toPlainString()).toBe('0.19');
    expect(icms?.fonte.url).toContain('https://');
    expect(icms?.suposicao).toBe(false);
  });

  it('Visitor does not know the ISS rate: 5%, the legal maximum, as an assumption', () => {
    const r = estimarLegado(dados, exemploLegado({ servicos: Big('1000'), aliquotaIss: null }));
    expect(valores(r).ISS).toBe('50.00');
    expect(r.avisos).toContain('iss-maximo-legal');
  });

  it('Visitor knows their ISS rate: their value, marked as their assumption', () => {
    const r = estimarLegado(dados, exemploLegado({ servicos: Big('10000'), aliquotaIss: Big('0.02') }));
    expect(valores(r).ISS).toBe('200.00');
    expect(r.avisos).toEqual(['iss-digitado']);
  });

  it('Rate outside the legal range: kept, with a warning', () => {
    const r = estimarLegado(dados, exemploLegado({ servicos: Big('10000'), aliquotaIss: Big('0.015') }));
    expect(valores(r).ISS).toBe('150.00');
    expect(r.avisos).toContain('iss-fora-da-faixa');
    expect(estimarLegado(dados, exemploLegado({ servicos: Big('1'), aliquotaIss: Big('0.06') })).avisos).toContain('iss-fora-da-faixa');
  });

  it('Limitations shown: every estimate lists what it does not consider', () => {
    const r = estimarLegado(dados, exemploLegado({ servicos: Big('1') }));
    expect(r.naoConsiderado).toBe(NAO_CONSIDERADO_LEGADO);
    expect(r.naoConsiderado).toContain('substituição tributária do ICMS');
  });

  it('applies the transition share to ICMS/ISS and drops PIS/COFINS when extinct', () => {
    const r = estimarLegado(dados, exemploLegado({ servicos: Big('10000'), aliquotaIss: Big('0.05'), fatorIcmsIss: Big('0.8'), pisCofins: false }));
    expect(valores(r)).toEqual({ ISS: '400.00' });
  });

  it('typed ICMS and IPI, and a credit larger than the debit gives zero', () => {
    const r = estimarLegado(dados, exemploLegado({ mercadorias: Big('1000'), compras: Big('5000'), aliquotaIcms: Big('0.12'), aliquotaIpi: Big('0.1') }));
    expect(valores(r)).toMatchObject({ ICMS: '0', IPI: '100.00' });
    expect(r.avisos).toContain('icms-digitado');
    expect(valores(estimarLegado(dados, exemploLegado({ mercadorias: Big('1000'), aliquotaIpi: Big('0.1'), ipi: false }))).IPI).toBeUndefined();
  });

  it('repeats a rate for a year after its validity and warns; unknown state fails', () => {
    const r = estimarLegado(dados, exemploLegado({ uf: 'MG', mercadorias: Big('100'), data: '2028-07-01' }));
    expect(r.avisos).toContain('valor-repetido');
    expect(() => estimarLegado(dados, exemploLegado({ uf: 'XX', mercadorias: Big('1') }))).toThrow('XX');
  });
});

describe('fixed ISS of professional societies (spec small-business-simulator)', () => {
  it('Medical society with two doctors: ISS is the fixed amount, not a rate on revenue', () => {
    const anual = Big('579.24');
    const r = estimarLegado(dadosExemplo(), exemploLegado({ servicos: Big('30000'), issFixoMensal: anual.multiply(Big(2)).divide(Big(12)) }));
    const iss = r.parcelas.find((p) => p.tributo === 'ISS');
    expect(iss?.valor.toPlainString()).toBe('96.54');
    expect(iss?.fonte.norma).toBe('Decreto-Lei 406/1968');
    expect(r.avisos).toContain('iss-fixo');
  });

  it('is cut by the year share of ISS (2029–2032)', () => {
    const r = estimarLegado(dadosExemplo(), exemploLegado({ servicos: Big('30000'), issFixoMensal: Big('100'), fatorIcmsIss: Big('0.9') }));
    expect(r.parcelas.find((p) => p.tributo === 'ISS')?.valor.toPlainString()).toBe('90.00');
  });
});
