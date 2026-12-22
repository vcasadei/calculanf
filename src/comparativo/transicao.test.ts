import { Big } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { validarDados } from './dados.ts';
import { dadosBrutosExemplo, dadosExemplo } from './exemplo.fixture.ts';
import { aliquotasDasReferencias, anoDaTransicao, referenciasPadrao, rotuloAliquota } from './transicao.ts';

const dados = dadosExemplo();

describe('transition schedule (spec transition-schedule)', () => {
  it('Year 2026: today\'s taxes in full, CBS/IBS test from the official tables, for information only', () => {
    const a = anoDaTransicao(dados, 2026);
    expect(a).toMatchObject({ pisCofins: true, ipi: true, cbsIbs: true, testeInformativo: true, aliquotas: null });
    expect(a.fatorIcmsIss.toPlainString()).toBe('1');
    expect(rotuloAliquota(null)).toBe('tabela oficial');
  });

  it('Years 2027 and 2028: PIS/COFINS and IPI out, CBS/IBS with nominal rates', () => {
    for (const ano of [2027, 2028]) {
      const a = anoDaTransicao(dados, ano);
      expect(a).toMatchObject({ pisCofins: false, ipi: false, testeInformativo: false });
      expect(a.aliquotas?.ibsEstadual.valor.toPlainString()).toBe('0.0005');
      expect(a.aliquotas?.ibsMunicipal.valor.toPlainString()).toBe('0.0005');
    }
  });

  it('Year 2030 and Year 2032: ICMS and ISS at their share, with the legal basis', () => {
    expect(anoDaTransicao(dados, 2030).fatorIcmsIss.toPlainString()).toBe('0.8');
    const a = anoDaTransicao(dados, 2032);
    expect(a.fatorIcmsIss.toPlainString()).toBe('0.6');
    expect(a.fundamentos[0]?.norma).toBe('ADCT de exemplo');
  });

  it('Year 2033: ICMS and ISS extinct', () => {
    expect(anoDaTransicao(dados, 2033).fatorIcmsIss.toPlainString()).toBe('0');
  });

  it('Year outside the range: before 2026 is today\'s system, after 2033 uses 2033', () => {
    expect(anoDaTransicao(dados, 2025)).toMatchObject({ sistemaAtual: true, cbsIbs: false, pisCofins: true });
    expect(anoDaTransicao(dados, 2040)).toMatchObject({ ano: 2040, anoRegras: 2033 });
  });

  it('Estimated rate in 2033: labeled "estimativa oficial" with publisher and date', () => {
    expect(rotuloAliquota(anoDaTransicao(dados, 2033).aliquotas?.cbs ?? null)).toBe('estimativa oficial (Ministério de exemplo, 2026-12-08)');
  });

  it('labels test rates and rates fixed by law', () => {
    const cbs = anoDaTransicao(dados, 2033).aliquotas?.cbs;
    if (cbs === undefined) throw new Error('sem CBS');
    expect(rotuloAliquota({ ...cbs, tipo: 'teste' })).toBe('alíquota de teste');
    expect(rotuloAliquota({ ...cbs, tipo: 'lei' })).toBe('fixada em lei (Nota de exemplo)');
    expect(rotuloAliquota({ ...cbs, tipo: 'referencia' })).toBe('referência: pode mudar');
  });

  it('fails when a year has only some of the three rates or is missing', () => {
    const b = dadosBrutosExemplo();
    ((b.transicao as Record<string, unknown>[])[2] as Record<string, unknown>).ibsMunicipal = null;
    expect(() => anoDaTransicao(validarDados(b), 2028)).toThrow('três alíquotas');
    expect(() => anoDaTransicao({ ...dados, transicao: [] }, 2030)).toThrow('não está nos dados');
  });

  it('Rates not fixed yet: the edited references move only the reference years, keeping offsets and shares', () => {
    const b = dadosBrutosExemplo();
    for (const a of b.transicao as { ano: number; cbs: { tipo: string } | null; ibsEstadual: { tipo: string } | null; ibsMunicipal: { tipo: string } | null }[]) {
      if (a.ano >= 2028) for (const x of [a.cbs, a.ibsEstadual, a.ibsMunicipal]) if (x !== null) x.tipo = 'referencia';
    }
    const d = validarDados(b);
    const p = referenciasPadrao(d);
    expect([p.cbs.stripTrailingZeros().toPlainString(), p.ibs.stripTrailingZeros().toPlainString()]).toEqual(['8.8', '17.7']);
    const ed = aliquotasDasReferencias(d, { cbs: Big('10'), ibs: Big('17.7') });
    expect(ed[2027]).toBeUndefined();
    // 2028 is 0.1 point below 2033 in the example (8.7 vs 8.8), and keeps that offset.
    expect(ed[2028]?.cbs?.stripTrailingZeros().toPlainString()).toBe('9.9');
    expect(ed[2030]?.ibsEstadual?.stripTrailingZeros().toPlainString()).toBe('3.54');
    expect(ed[2030]?.ibsMunicipal?.stripTrailingZeros().toPlainString()).toBe('3.54');
    expect(aliquotasDasReferencias(d, {})).toEqual({});
    expect(() => referenciasPadrao({ ...d, transicao: d.transicao.map((t) => ({ ...t, cbs: null, ibsEstadual: null, ibsMunicipal: null })) })).toThrow('2033');
  });
});
