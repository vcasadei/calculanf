import { Big } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { dadosPmeOficiais } from './dados/index.ts';
import { calcularPresumido, inssPatronal, inssSocio, Leitor } from './diretos.ts';

const dados = dadosPmeOficiais();
const em2026 = () => new Leitor('2026-07-01');
const servicos = { tipo: 'servicos' as const, profissaoRegulamentada: false };

describe('IRPJ and CSLL in Lucro Presumido (spec direct-taxes-calculation)', () => {
  it('Services company: 32% presumption for IRPJ and CSLL, each step shown', () => {
    const r = calcularPresumido(dados, em2026(), servicos, Big('30000'));
    expect([r.baseIrpj, r.irpj, r.adicional, r.csll, r.total].map((v) => v.toPlainString())).toEqual(['9600.00', '1440.00', '0', '864.00', '2304.00']);
    expect(r.passos.map((p) => p.rotulo)).toEqual(['Lucro presumido para o IRPJ', 'IRPJ', 'Lucro presumido para a CSLL', 'CSLL']);
    expect(r.passos[0]?.fonte.norma).toBe('Lei 9.249/1995');
  });

  it('Additional IRPJ: 10% only on the presumed profit above R$ 20.000,00 a month', () => {
    const r = calcularPresumido(dados, em2026(), servicos, Big('100000'));
    expect(r.adicional.toPlainString()).toBe('1200.00');
    expect(r.passos.find((p) => p.rotulo.startsWith('Adicional'))?.base.toPlainString()).toBe('12000.00');
  });

  it('Goods: 8% for IRPJ and 12% for CSLL', () => {
    const r = calcularPresumido(dados, em2026(), { tipo: 'mercadorias', profissaoRegulamentada: false }, Big('50000'));
    expect([r.irpj, r.csll].map((v) => v.toPlainString())).toEqual(['600.00', '540.00']);
  });

  it('Services up to R$ 120 mil a year presume 16% for IRPJ, but not regulated professions (D7)', () => {
    expect(calcularPresumido(dados, em2026(), servicos, Big('10000')).baseIrpj.toPlainString()).toBe('1600.00');
    expect(calcularPresumido(dados, em2026(), { tipo: 'servicos', profissaoRegulamentada: true }, Big('10000')).baseIrpj.toPlainString()).toBe('3200.00');
    expect(calcularPresumido(dados, em2026(), servicos, Big('10000.01')).baseIrpj.toPlainString()).toBe('3200.00');
  });
});

describe('INSS on pró-labore and payroll', () => {
  it('Lucro Presumido with pró-labore: employer 20% and partner 11%, shown separately', () => {
    expect(inssPatronal(dados, em2026(), Big('5000'), Big('3000')).valor.toPlainString()).toBe('1600.00');
    const s = inssSocio(dados, em2026(), Big('5000'));
    expect(s.valor.toPlainString()).toBe('550.00');
    expect(s.passos).toHaveLength(1);
  });

  it('the partner contributes only up to the ceiling', () => {
    const s = inssSocio(dados, em2026(), Big('11600'));
    expect(s.valor.toPlainString()).toBe('932.31');
    expect(s.passos[0]?.rotulo).toBe('Pró-labore limitado ao teto do INSS');
  });

  it('Parameter missing for a future year: the 2026 ceiling is repeated and the result says so', () => {
    const l = new Leitor('2027-07-01');
    expect(inssSocio(dados, l, Big('20000')).valor.toPlainString()).toBe('932.31');
    expect([...l.repetidos]).toEqual(['teto do INSS']);
  });
});
