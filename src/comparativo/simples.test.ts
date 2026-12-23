import { Big, type BigDecimal } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { validarDados } from './dados.ts';
import { dadosOficiais } from './dados/index.ts';
import { dadosBrutosExemplo, dadosExemplo } from './exemplo.fixture.ts';
import { anexoDaAtividade, aliquotaEfetiva, calcularDas, calcularFatorR, calcularMei, calcularRbt12, deslocamentoRbt12, parcelaConsumoDas, versaoDoAnexo, type ResultadoDas } from './simples.ts';

type Bruto = Record<string, unknown>;
const dados = dadosExemplo();
const anexoIII = dados.simples.anexos[0];
const B = (s: string) => Big(s);
const doze = (v: string) => Array.from({ length: 12 }, () => B(v));
const fonte = { norma: 'LC de exemplo', artigo: 'art. 1º', url: 'https://exemplo.test/lc' };
const REP_III = { IRPJ: '0.04', CSLL: '0.035', COFINS: '0.1282', PIS: '0.0278', CPP: '0.434', ISS: '0.335' };

function elegivel(r: ResultadoDas): Extract<ResultadoDas, { elegivel: true }> {
  if (!r.elegivel) throw new Error('não elegível');
  return r;
}

/** Example data whose Annex III has the given versions. */
function comVersoes(versoes: Bruto[]) {
  const b = dadosBrutosExemplo();
  const anexo = ((b.simples as Bruto).anexos as Bruto[])[0] as Bruto;
  anexo.versoes = versoes;
  return validarDados(b);
}

const soma = (r: Extract<ResultadoDas, { elegivel: true }>) => Object.values(r.tributos).reduce((a, b) => a.add(b)).toPlainString();

describe('Simples Nacional DAS (spec simples-nacional-calculation)', () => {
  it('Second bracket of Annex III: effective 7.30%, DAS R$ 1.460,00, split by the bracket', () => {
    const r = elegivel(calcularDas(dados, { data: '2026-07-01', anexo: 'III', rbt12: calcularRbt12(doze('20000'), B('20000')), receitaMes: B('20000'), cbsIbsForaDoDas: false }));
    expect(r.aliquota.faixa).toBe(2);
    expect(r.aliquota.efetiva.stripTrailingZeros().toPlainString()).toBe('0.073');
    expect(r.das.toPlainString()).toBe('1460.00');
    expect(r.tributos.ISS?.toPlainString()).toBe('489.10');
    expect(soma(r)).toBe('1460.00');
    expect(r.rbt12).toMatchObject({ proporcional: false });
    expect(r.tetoIss).toBe(false);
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
    const faixas = (p: Record<string, string>) => [
      { ate: '180000', nominal: '0.06', deducao: '0', percentuais: p },
      { ate: '4800000', nominal: '0.112', deducao: '9360', percentuais: p },
    ];
    const d = comVersoes([{ inicio: '2027-01-01', fim: null, fonte, faixas: faixas({ IRPJ: '0.5', CBS: '0.3', IBS: '0.2' }) }]);
    const entrada = { data: '2027-07-01', anexo: 'III' as const, rbt12: { valor: B('240000'), proporcional: false }, receitaMes: B('20000') };
    const dentro = elegivel(calcularDas(d, { ...entrada, cbsIbsForaDoDas: false }));
    const fora = elegivel(calcularDas(d, { ...entrada, cbsIbsForaDoDas: true }));
    expect(dentro.das.toPlainString()).toBe('1460.00');
    expect(fora.das.toPlainString()).toBe('730.00');
    expect(Object.keys(fora.tributos)).toEqual(['IRPJ']);
    expect(fora.cbsIbsForaDoDas).toBe(true);
  });

  it('first bracket and zero revenue use the nominal rate; unknown annex and revenue above the last bracket fail', () => {
    if (anexoIII === undefined) throw new Error('sem anexo');
    expect(aliquotaEfetiva(anexoIII, B('0'), '2026-07-01').efetiva.toPlainString()).toBe('0.06');
    expect(() => aliquotaEfetiva(anexoIII, B('5000000'), '2026-07-01')).toThrow('última faixa');
    expect(() => calcularDas(dados, { data: '2026-07-01', anexo: 'I', rbt12: { valor: B('1'), proporcional: false }, receitaMes: B('1'), cbsIbsForaDoDas: false })).toThrow('anexo I');
  });
});

describe('RBT12 window shifted one month from 2027', () => {
  const meses = Array.from({ length: 13 }, (_, i) => B(String((i + 1) * 1000)));

  it('until 2026 the 12 previous months; from 2027 the 12 months before the previous month', () => {
    expect(deslocamentoRbt12(dados, '2026-12-01')).toMatchObject({ meses: 0, repetido: false });
    expect(deslocamentoRbt12(dados, '2027-01-01')).toMatchObject({ meses: 1, repetido: false });
    // months 2..13 = 90000; months 1..12 = 78000
    expect(calcularRbt12(meses, B('1'), 0).valor.toPlainString()).toBe('90000');
    expect(calcularRbt12(meses, B('1'), 1)).toMatchObject({ proporcional: false });
    expect(calcularRbt12(meses, B('1'), 1).valor.toPlainString()).toBe('78000');
  });

  it('start of activity with the shift: the window has one month less', () => {
    expect(calcularRbt12([B('10000'), B('30000')], B('5000'), 1).valor.stripTrailingZeros().toPlainString()).toBe('120000');
    expect(calcularRbt12([B('10000')], B('5000'), 1)).toMatchObject({ proporcional: true });
    expect(calcularRbt12([B('10000')], B('5000'), 1).valor.toPlainString()).toBe('60000');
  });
});

describe('Table changed by a new law', () => {
  const versoes = [
    { inicio: '2018-01-01', fim: '2026-12-31', fonte: { ...fonte, norma: 'LC antiga' }, faixas: [
      { ate: '180000', nominal: '0.06', deducao: '0', percentuais: REP_III },
      { ate: '4800000', nominal: '0.112', deducao: '9360', percentuais: REP_III },
    ] },
    { inicio: '2027-01-01', fim: '2028-12-31', fonte: { ...fonte, norma: 'LC nova' }, faixas: [
      { ate: '180000', nominal: '0.06', deducao: '0', percentuais: { IRPJ: '0.04', CSLL: '0.035', CBS: '0.1543', CPP: '0.434', ISS: '0.335', IBS: '0.0017' } },
      { ate: '4800000', nominal: '0.111', deducao: '9360', percentuais: { IRPJ: '0.04', CSLL: '0.035', CBS: '0.1543', CPP: '0.434', ISS: '0.335', IBS: '0.0017' } },
    ] },
  ];
  const d = comVersoes(versoes);
  const das = (data: string) => elegivel(calcularDas(d, { data, anexo: 'III', rbt12: { valor: B('240000'), proporcional: false }, receitaMes: B('20000'), cbsIbsForaDoDas: false }));

  it('before the new law the old table, from it the new one (rate, split and source)', () => {
    const antes = das('2026-12-31');
    const depois = das('2027-01-01');
    expect(antes.das.toPlainString()).toBe('1460.00');
    expect(Object.keys(antes.tributos)).toContain('COFINS');
    // (240000 × 11.1% − 9360) ÷ 240000 = 7.2%; 20000 × 7.2% = 1440.00
    expect(depois.das.toPlainString()).toBe('1440.00');
    expect(Object.keys(depois.tributos)).toEqual(['IRPJ', 'CSLL', 'CBS', 'CPP', 'ISS', 'IBS']);
    expect([antes.fontes[0]?.norma, depois.fontes[0]?.norma]).toEqual(['LC antiga', 'LC nova']);
    expect(depois.valorRepetido).toBe(false);
  });

  it('after the last table it is repeated and flagged; before the first it fails', () => {
    const r = das('2030-07-01');
    expect(r.das.toPlainString()).toBe('1440.00');
    expect(r.valorRepetido).toBe(true);
    if (d.simples.anexos[0] === undefined) throw new Error('sem anexo');
    expect(versaoDoAnexo(d.simples.anexos[0], '2030-07-01').repetido).toBe(true);
    expect(() => das('2017-07-01')).toThrow('nenhum valor para 2017-07-01');
  });

  it('a limit changed from a date: before it the old one, from it the new one', () => {
    const b = dadosBrutosExemplo();
    (b.simples as Bruto).limite = [
      { valor: '4800000', inicio: '2000-01-01', fim: '2027-12-31', fonte },
      { valor: '6000000', inicio: '2028-01-01', fim: null, fonte },
    ];
    const d2 = validarDados(b);
    const entrada = { anexo: 'III' as const, rbt12: { valor: B('5000000'), proporcional: false }, receitaMes: B('1'), cbsIbsForaDoDas: false };
    expect(calcularDas(d2, { ...entrada, data: '2027-07-01' })).toMatchObject({ elegivel: false });
    expect(() => calcularDas(d2, { ...entrada, data: '2028-07-01' })).toThrow('última faixa');
  });
});

describe('ISS cap in the 5th bracket (Annexes III and IV)', () => {
  const teto = (percentuais: Record<string, string>) => ({ limiteEfetiva: '0.1492537', teto: '0.05', percentuais });
  const coeficientes = { IRPJ: '0.0602', CSLL: '0.0526', COFINS: '0.1928', PIS: '0.0418', CPP: '0.6526' };
  const tabela = (t: ReturnType<typeof teto>) => comVersoes([{ inicio: '2018-01-01', fim: null, fonte, faixas: [
    { ate: '180000', nominal: '0.06', deducao: '0', percentuais: REP_III },
    { ate: '3600000', nominal: '0.21', deducao: '125640', percentuais: REP_III, tetoIss: t },
    { ate: '4800000', nominal: '0.33', deducao: '648000', percentuais: REP_III },
  ] }]);
  const das = (d: ReturnType<typeof tabela>, rbt12: string) => elegivel(calcularDas(d, { data: '2026-07-01', anexo: 'III', rbt12: { valor: B(rbt12), proporcional: false }, receitaMes: B('100000'), cbsIbsForaDoDas: false }));

  it('above the limit: ISS fixed at 5% of the revenue, the rest by the cap coefficients', () => {
    // effective (3000000 × 21% − 125640) ÷ 3000000 = 16.812%; DAS 16812.00; ISS 5000.00
    // rest 11812 × IRPJ 6.02% = 711.0824, CSLL 621.3112, COFINS 2277.3536, PIS 493.7416, CPP 7708.5112
    const r = das(tabela(teto(coeficientes)), '3000000');
    expect(r.tetoIss).toBe(true);
    expect(r.das.toPlainString()).toBe('16812.00');
    expect(Object.fromEntries(Object.entries(r.tributos).map(([t, v]) => [t, v.toPlainString()]))).toEqual({
      IRPJ: '711.08', CSLL: '621.31', COFINS: '2277.36', PIS: '493.74', CPP: '7708.51', ISS: '5000.00',
    });
  });

  it('at or below the limit: the normal split', () => {
    // effective (2000000 × 21% − 125640) ÷ 2000000 = 14.718%; ISS 33.5% of 14718.00 = 4930.53
    const r = das(tabela(teto(coeficientes)), '2000000');
    expect(r.tetoIss).toBe(false);
    expect(r.tributos.ISS?.toPlainString()).toBe('4930.53');
  });

  it('coefficients that add up to 99.99% (the law\'s rounding): the gap goes to the largest one', () => {
    const r = das(tabela(teto({ ...coeficientes, COFINS: '0.1927' })), '3000000');
    // CPP 7708.5112 + 11812 × 0.01% = 7709.6924
    expect(r.tributos.CPP?.toPlainString()).toBe('7709.69');
    expect(r.das.toPlainString()).toBe('16812.00');
    expect(soma(r)).toBe('16812.00');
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
  const valores = (r: ReturnType<typeof calcularMei>) => {
    if (!r.elegivel) throw new Error('não elegível');
    return [r.inss, r.icms, r.iss, r.cbs, r.ibs, r.total].map((v) => v.toPlainString());
  };

  it('MEI service provider: INSS share of the minimum wage plus the fixed ISS; no CBS/IBS in 2026', () => {
    const r = calcularMei(dados, '2026-07-01', B('60000'), { mercadorias: false, servicos: true });
    expect(valores(r)).toEqual(['80.00', '0.00', '5.00', '0.00', '0.00', '85.00']);
    expect(r).toMatchObject({ valorRepetido: false });
  });

  it('MEI CBS/IBS: from 2027 the fixed CBS and IBS are separate amounts, for goods and services alike', () => {
    const servicos = calcularMei(dados, '2027-07-01', B('60000'), { mercadorias: false, servicos: true });
    expect(valores(servicos)).toEqual(['80.00', '0.00', '5.00', '0.50', '0.25', '85.75']);
    const mercadorias = calcularMei(dados, '2027-07-01', B('60000'), { mercadorias: true, servicos: false });
    expect(valores(mercadorias)).toEqual(['80.00', '1.00', '0.00', '0.50', '0.25', '81.75']);
    if (!servicos.elegivel) throw new Error('não elegível');
    expect(servicos.fontes).toHaveLength(6);
  });

  it('goods and services, a future year repeats the minimum wage, and revenue above the limit is not eligible', () => {
    const r = calcularMei(dados, '2028-07-01', B('60000'), { mercadorias: true, servicos: true });
    expect(valores(r)[5]).toBe('86.75');
    expect(r).toMatchObject({ valorRepetido: true });
    expect(calcularMei(dados, '2026-07-01', B('81000.01'), { mercadorias: true, servicos: false })).toMatchObject({ elegivel: false });
  });
});

describe('owner decisions of 23/12/2026', () => {
  const oficiais = dadosOficiais();
  const das = (anexo: 'III' | 'IV', rbt12: string, folhaMes?: BigDecimal | null) =>
    elegivel(calcularDas(oficiais, { data: '2027-07-01', anexo, rbt12: { valor: B(rbt12), proporcional: false }, receitaMes: B('20000'), cbsIbsForaDoDas: false, folhaMes }));

  it('Annex IV: the CPP is paid outside the DAS, 20% of the payroll, with its source', () => {
    const r = das('IV', '240000', B('5000'));
    expect(r.tributos['CPP']).toBeUndefined();
    expect([r.cppForaDoDas?.aliquota.toPlainString(), r.cppForaDoDas?.valor?.toPlainString(), r.cppForaDoDas?.fonte.norma]).toEqual(['0.20', '1000.00', 'Lei 8.212/1991']);
    expect(das('IV', '240000').cppForaDoDas).toMatchObject({ valor: null });
    expect(das('III', '240000', B('5000')).cppForaDoDas).toBeNull();
  });

  it('state sub-limit: above R$ 3,6 million it is flagged (the ICMS/ISS paid outside the DAS is not calculated)', () => {
    const abaixo = das('III', '3600000');
    const acima = das('III', '3600000.01');
    expect(abaixo.acimaDoSublimite).toBeNull();
    expect(acima.acimaDoSublimite?.sublimite.toPlainString()).toBe('3600000');
    expect(acima.acimaDoSublimite?.fonte.artigo).toMatch(/13-A/);
    // The law's 6th bracket already leaves the ISS out of the DAS; what is paid outside is not calculated.
    expect(Object.keys(abaixo.tributos)).toContain('ISS');
    expect(Object.keys(acima.tributos)).not.toContain('ISS');
  });

  it('the annex of a kind of revenue: its own, or III/V by the fator R; without the payroll the annex without it', () => {
    const comFatorR = { id: 9, descricao: 'Serviços', anexo: 'V' as const, anexoComFatorR: 'III' as const };
    const simples = { id: 1, descricao: 'Revenda', anexo: 'I' as const, anexoComFatorR: null };
    expect(anexoDaAtividade(dados, '2027-07-01', simples, null, B('240000'))).toEqual({ anexo: 'I', fatorR: null, semFolha: false });
    expect(anexoDaAtividade(dados, '2027-07-01', comFatorR, B('67200'), B('240000'))).toMatchObject({ anexo: 'III', semFolha: false });
    expect(anexoDaAtividade(dados, '2027-07-01', comFatorR, B('67199.99'), B('240000'))).toMatchObject({ anexo: 'V', fatorR: { anexo: 'V' } });
    expect(anexoDaAtividade(dados, '2027-07-01', comFatorR, null, B('240000'))).toEqual({ anexo: 'V', fatorR: null, semFolha: true });
    expect(anexoDaAtividade(dados, '2027-07-01', comFatorR, B('1000'), B('0'))).toMatchObject({ anexo: 'V', semFolha: true });
  });

  it('MEI in its first year: the full yearly limit applies, not a proportional one', () => {
    // Three months of R$ 20.000,00 are R$ 60.000,00: below the R$ 81.000,00 limit, so eligible.
    expect(calcularMei(dados, '2026-07-01', B('60000'), { mercadorias: false, servicos: true })).toMatchObject({ elegivel: true });
  });
});
