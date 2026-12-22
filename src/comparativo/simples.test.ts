import { Big } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { validarDados } from './dados.ts';
import { dadosBrutosExemplo, dadosExemplo } from './exemplo.fixture.ts';
import { aliquotaEfetiva, calcularDas, calcularFatorR, calcularMei, calcularRbt12, parcelaConsumoDas, type ResultadoDas } from './simples.ts';

const dados = dadosExemplo();
const anexoIII = dados.simples.anexos[0];
const B = (s: string) => Big(s);
const doze = (v: string) => Array.from({ length: 12 }, () => B(v));

function elegivel(r: ResultadoDas): Extract<ResultadoDas, { elegivel: true }> {
  if (!r.elegivel) throw new Error('não elegível');
  return r;
}

describe('Simples Nacional DAS (spec simples-nacional-calculation)', () => {
  it('Second bracket of Annex III: effective 7.30%, DAS R$ 1.460,00, split by the bracket', () => {
    const r = elegivel(calcularDas(dados, { data: '2026-07-01', anexo: 'III', rbt12: calcularRbt12(doze('20000'), B('20000')), receitaMes: B('20000'), cbsIbsForaDoDas: false }));
    expect(r.aliquota.faixa).toBe(2);
    expect(r.aliquota.efetiva.stripTrailingZeros().toPlainString()).toBe('0.073');
    expect(r.das.toPlainString()).toBe('1460.00');
    expect(r.tributos.ISS?.toPlainString()).toBe('489.10');
    expect(Object.values(r.tributos).reduce((a, b) => a.add(b)).toPlainString()).toBe('1460.00');
    expect(r.rbt12).toMatchObject({ proporcional: false });
  });

  it('First months of activity: average of the previous months times 12', () => {
    const r = calcularRbt12([B('10000'), B('20000'), B('30000')], B('5000'));
    expect(r.valor.stripTrailingZeros().toPlainString()).toBe('240000');
    expect(r.proporcional).toBe(true);
    expect(calcularRbt12([], B('15000')).valor.toPlainString()).toBe('180000');
  });

  it('Revenue above the Simples limit: not eligible, no DAS', () => {
    const r = calcularDas(dados, { data: '2026-07-01', anexo: 'III', rbt12: { valor: B('4800000.01'), proporcional: false }, receitaMes: B('400000'), cbsIbsForaDoDas: false });
    expect(r).toMatchObject({ elegivel: false, motivo: 'acima-do-limite' });
  });

  it('Simples Nacional: today\'s consumption share of the DAS', () => {
    const r = elegivel(calcularDas(dados, { data: '2026-07-01', anexo: 'III', rbt12: { valor: B('240000'), proporcional: false }, receitaMes: B('20000'), cbsIbsForaDoDas: false }));
    // COFINS 12.82% + PIS 2.78% + ISS 33.5% of 1460.00 = 187.17 + 40.59 + 489.10
    expect(parcelaConsumoDas(r).toPlainString()).toBe('716.86');
  });

  it('Outside the DAS: the CBS and IBS shares leave the DAS', () => {
    const b = dadosBrutosExemplo();
    const faixa = (((b.simples as Record<string, unknown>).anexos as Record<string, unknown>[])[0]?.faixas as Record<string, unknown>[])[1] as Record<string, unknown>;
    const fonte = { norma: 'LC 214 de exemplo', artigo: 'art. 1º', url: 'https://exemplo.test/lc214' };
    faixa.reparticao = [
      { inicio: '2018-01-01', fim: '2026-12-31', percentuais: { IRPJ: '0.5', ISS: '0.5' }, fonte },
      { inicio: '2027-01-01', fim: null, percentuais: { IRPJ: '0.5', CBS: '0.3', IBS: '0.2' }, fonte },
    ];
    const d = validarDados(b);
    const entrada = { data: '2027-07-01', anexo: 'III' as const, rbt12: { valor: B('240000'), proporcional: false }, receitaMes: B('20000') };
    const dentro = elegivel(calcularDas(d, { ...entrada, cbsIbsForaDoDas: false }));
    const fora = elegivel(calcularDas(d, { ...entrada, cbsIbsForaDoDas: true }));
    expect(dentro.das.toPlainString()).toBe('1460.00');
    expect(fora.das.toPlainString()).toBe('730.00');
    expect(Object.keys(fora.tributos)).toEqual(['IRPJ']);
    expect(fora.cbsIbsForaDoDas).toBe(true);
    expect(() => calcularDas(d, { ...entrada, data: '2017-07-01', cbsIbsForaDoDas: false })).toThrow('sem repartição');
  });

  it('first bracket and zero revenue use the nominal rate; unknown annex and revenue above the last bracket fail', () => {
    if (anexoIII === undefined) throw new Error('sem anexo');
    expect(aliquotaEfetiva(anexoIII, B('0')).efetiva.toPlainString()).toBe('0.06');
    expect(() => aliquotaEfetiva(anexoIII, B('5000000'))).toThrow('última faixa');
    expect(() => calcularDas(dados, { data: '2026-07-01', anexo: 'I', rbt12: { valor: B('1'), proporcional: false }, receitaMes: B('1'), cbsIbsForaDoDas: false })).toThrow('anexo I');
  });
});

describe('fator R', () => {
  it('Ratio at 28%: Annex III', () => {
    const r = calcularFatorR(dados, '2026-07-01', B('67200'), B('240000'));
    expect(r.anexo).toBe('III');
    expect(r.faltaAnual.toPlainString()).toBe('0.00');
  });

  it('Ratio below 28%: Annex V, and the pró-labore missing to reach 28%', () => {
    const r = calcularFatorR(dados, '2026-07-01', B('48000'), B('240000'));
    expect(r.anexo).toBe('V');
    expect(r.fator.stripTrailingZeros().toPlainString()).toBe('0.2');
    expect(r.faltaAnual.toPlainString()).toBe('19200.00');
    expect(r.faltaMensal.toPlainString()).toBe('1600.00');
  });
});

describe('MEI', () => {
  it('MEI service provider: INSS share of the minimum wage plus the fixed ISS', () => {
    const r = calcularMei(dados, '2026-07-01', B('60000'), { mercadorias: false, servicos: true });
    if (!r.elegivel) throw new Error('não elegível');
    expect([r.inss.toPlainString(), r.icms.toPlainString(), r.iss.toPlainString(), r.total.toPlainString()]).toEqual(['80.00', '0.00', '5.00', '85.00']);
    expect(r.valorRepetido).toBe(false);
  });

  it('goods and services, a future year repeats the minimum wage, and revenue above the limit is not eligible', () => {
    const r = calcularMei(dados, '2028-07-01', B('60000'), { mercadorias: true, servicos: true });
    if (!r.elegivel) throw new Error('não elegível');
    expect(r.total.toPlainString()).toBe('86.00');
    expect(r.valorRepetido).toBe(true);
    expect(calcularMei(dados, '2026-07-01', B('81000.01'), { mercadorias: true, servicos: false })).toMatchObject({ elegivel: false });
  });
});

describe('Table changed by a new law', () => {
  it('a limit changed from a date: before it the old one, from it the new one', () => {
    const b = dadosBrutosExemplo();
    const fonte = { norma: 'Lei nova de exemplo', artigo: 'art. 1º', url: 'https://exemplo.test/nova' };
    (b.simples as Record<string, unknown>).limite = [
      { valor: '4800000', inicio: '2000-01-01', fim: '2027-12-31', fonte },
      { valor: '6000000', inicio: '2028-01-01', fim: null, fonte },
    ];
    const d = validarDados(b);
    const entrada = { anexo: 'III' as const, rbt12: { valor: B('5000000'), proporcional: false }, receitaMes: B('1'), cbsIbsForaDoDas: false };
    expect(calcularDas(d, { ...entrada, data: '2027-07-01' })).toMatchObject({ elegivel: false });
    expect(() => calcularDas(d, { ...entrada, data: '2028-07-01' })).toThrow('última faixa');
  });
});
