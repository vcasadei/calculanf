import { Big, type BigDecimal } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { validarDados, type AnexoSimples } from '../dados.ts';
import { dadosBrutosExemplo } from '../exemplo.fixture.ts';
import { calcularDas, calcularMei, deslocamentoRbt12, versaoDoAnexo, type ResultadoDas } from '../simples.ts';
import arquivo from './simples.json' with { type: 'json' };

/** The real Simples data, with the example fixture for the other keys. */
const dados = validarDados({ ...dadosBrutosExemplo(), simples: (arquivo as { simples: unknown }).simples });
const UM = Big(1);
const B = (s: string) => Big(s);
const p = (v: BigDecimal | undefined) => v?.stripTrailingZeros().toPlainString();

function anexo(nome: AnexoSimples['nome']): AnexoSimples {
  const a = dados.simples.anexos.find((x) => x.nome === nome);
  if (a === undefined) throw new Error(`sem anexo ${nome}`);
  return a;
}
const tabela = (nome: AnexoSimples['nome'], data: string) => versaoDoAnexo(anexo(nome), data).valor;

function elegivel(r: ResultadoDas): Extract<ResultadoDas, { elegivel: true }> {
  if (!r.elegivel) throw new Error('não elegível');
  return r;
}

describe('real Simples Nacional data (LC 123/2006, LC 214/2025, LC 227/2026)', () => {
  it('has the five annexes, each with the 2026 table and the yearly tables from 2027 to 2033', () => {
    expect(dados.simples.anexos.map((a) => a.nome)).toEqual(['I', 'II', 'III', 'IV', 'V']);
    for (const a of dados.simples.anexos) {
      expect(a.versoes.map((v) => v.inicio)).toEqual(['2018-01-01', '2027-01-01', '2029-01-01', '2030-01-01', '2031-01-01', '2032-01-01', '2033-01-01']);
      expect(a.versoes.at(-1)?.fim).toBeNull();
      for (const v of a.versoes) expect(v.faixas).toHaveLength(6);
    }
  });

  it('every split of every annex, table and bracket adds up to exactly 1', () => {
    for (const a of dados.simples.anexos) {
      for (const v of a.versoes) {
        for (const f of v.faixas) expect(Object.values(f.percentuais).reduce((x, y) => x.add(y)).compareTo(UM)).toBe(0);
      }
    }
  });

  it('Annex III, 2nd bracket in 2026: nominal 11.2%, deduction R$ 9.360,00', () => {
    const f = tabela('III', '2026-07-01').faixas[1];
    expect([p(f?.ate), p(f?.nominal), p(f?.deducao)]).toEqual(['360000', '0.112', '9360']);
  });

  it('the 6th-bracket nominal rate of every annex is 0.1 point lower in 2027 and back in 2029', () => {
    for (const nome of ['I', 'II', 'III', 'IV', 'V'] as const) {
      const de = (data: string) => tabela(nome, data).faixas[5]?.nominal ?? Big(0);
      expect(p(de('2026-07-01').subtract(de('2027-07-01')))).toBe('0.001');
      expect(de('2029-07-01').compareTo(de('2026-07-01'))).toBe(0);
    }
  });

  it('from 2027 PIS and COFINS become CBS, the IBS grows and ICMS/ISS leave in 2033', () => {
    expect(Object.keys(tabela('I', '2026-07-01').faixas[0]?.percentuais ?? {})).toContain('COFINS');
    expect(Object.keys(tabela('I', '2027-07-01').faixas[0]?.percentuais ?? {})).toEqual(['IRPJ', 'CSLL', 'CBS', 'CPP', 'ICMS', 'IBS']);
    expect(Object.keys(tabela('III', '2033-07-01').faixas[0]?.percentuais ?? {})).toEqual(['IRPJ', 'CSLL', 'CBS', 'CPP', 'IBS']);
  });

  it('the ISS cap of the 5th bracket of Annexes III and IV: 5% until 2028, then 4.5%, 4%, 3.5% and 3%, none from 2033', () => {
    for (const nome of ['III', 'IV'] as const) {
      const tetos = ['2026', '2027', '2028', '2029', '2030', '2031', '2032', '2033'].map((a) => p(tabela(nome, `${a}-07-01`).faixas[4]?.tetoIss?.teto));
      expect(tetos).toEqual(['0.05', '0.05', '0.05', '0.045', '0.04', '0.035', '0.03', undefined]);
    }
    expect(p(tabela('III', '2027-07-01').faixas[4]?.tetoIss?.limiteEfetiva)).toBe('0.1492537');
    expect(p(tabela('IV', '2027-07-01').faixas[4]?.tetoIss?.limiteEfetiva)).toBe('0.125');
  });

  it('DAS with the ISS cap: Annex III, RBT12 R$ 3 million, R$ 100 mil in the month', () => {
    const das = (data: string) => elegivel(calcularDas(dados, { data, anexo: 'III', rbt12: { valor: B('3000000'), proporcional: false }, receitaMes: B('100000'), cbsIbsForaDoDas: false }));
    const hoje = das('2026-07-01');
    expect(hoje.tetoIss).toBe(true);
    expect([hoje.das.toPlainString(), hoje.tributos.ISS?.toPlainString()]).toEqual(['16812.00', '5000.00']);
    const em2032 = das('2032-07-01');
    expect([em2032.das.toPlainString(), em2032.tributos.ISS?.toPlainString()]).toEqual(['16812.00', '3000.00']);
    expect(Object.values(em2032.tributos).reduce((a, b) => a.add(b)).toPlainString()).toBe('16812.00');
  });

  it('the RBT12 window moves one month from 2027', () => {
    expect(deslocamentoRbt12(dados, '2026-12-01').meses).toBe(0);
    expect(deslocamentoRbt12(dados, '2027-01-01').meses).toBe(1);
  });
});

describe('real MEI data', () => {
  const mei = (data: string) => {
    const r = calcularMei(dados, data, B('60000'), { mercadorias: true, servicos: true });
    if (!r.elegivel) throw new Error('não elegível');
    return r;
  };

  it('2026: INSS 5% of R$ 1.621,00 = R$ 81,05, ICMS R$ 1,00 and ISS R$ 5,00', () => {
    const r = mei('2026-07-01');
    expect([r.inss, r.icms, r.iss, r.cbs, r.ibs, r.total].map((v) => v.toPlainString())).toEqual(['81.05', '1.00', '5.00', '0.00', '0.00', '87.05']);
    expect(r.valorRepetido).toBe(false);
  });

  it('2027: Annex VII adds CBS and IBS (R$ 7,00 of fixed taxes); the minimum wage is repeated', () => {
    const r = mei('2027-07-01');
    expect([r.icms, r.iss, r.cbs, r.ibs].map((v) => v.toPlainString())).toEqual(['1.00', '5.00', '0.99', '0.01']);
    expect(r.total.subtract(r.inss).toPlainString()).toBe('7.00');
    expect(r.valorRepetido).toBe(true);
    const em2033 = mei('2033-07-01');
    expect([em2033.icms, em2033.iss, em2033.cbs, em2033.ibs].map((v) => v.toPlainString())).toEqual(['0.00', '0.00', '1.00', '2.00']);
  });

  it('the MEI limit: R$ 81 mil in 2026, R$ 110 mil in 2027 and R$ 140 mil from 2028', () => {
    const acima = (data: string, receita: string) => calcularMei(dados, data, B(receita), { mercadorias: false, servicos: true }).elegivel;
    expect([acima('2026-07-01', '81000'), acima('2026-07-01', '81000.01')]).toEqual([true, false]);
    expect([acima('2027-07-01', '110000'), acima('2027-07-01', '110000.01')]).toEqual([true, false]);
    expect([acima('2028-07-01', '140000'), acima('2030-07-01', '140000.01')]).toEqual([true, false]);
  });
});
