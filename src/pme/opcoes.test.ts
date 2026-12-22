import { Big, RoundingMode, type BigDecimal } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { atividadePorId } from '../comparativo/novo.ts';
import { melhorDivisao, prolaboreParaFatorR } from './divisao.ts';
import { contextoExemplo, entradaExemplo } from './exemplo.fixture.ts';
import { avaliar, rbt12De, salarioMinimo, type Avaliacao } from './opcoes.ts';

const ctx = contextoExemplo();
const s = (v: BigDecimal | undefined) => v?.toPlainString();
const linha = (a: Avaliacao, nome: string) => a.empresa.find((l) => l.tributo.startsWith(nome))?.valor;
const tech = entradaExemplo({ receitaMes: Big('494000').divide(Big(12), 2, RoundingMode.HALF_EVEN) });

describe('INSS inside and outside the Simples (spec direct-taxes-calculation)', () => {
  it('Annex III company: no separate employer contribution; the partner’s own INSS is still shown', () => {
    const a = avaliar(ctx, entradaExemplo({ anexo: 'III', fatorR: false }), 'simples-dentro', 2027, Big('5000'));
    expect(a.empresa.map((l) => l.tributo)).toEqual(['DAS (Anexo III)']);
    expect(s(a.inssSocio)).toBe('550.00');
  });

  it('Annex IV company: 20% employer contribution on payroll and pró-labore outside the DAS', () => {
    const a = avaliar(ctx, entradaExemplo({ anexo: 'IV', fatorR: false, folhaMes: Big('3000') }), 'simples-dentro', 2027, Big('5000'));
    expect(s(linha(a, 'INSS da empresa'))).toBe('1600.00');
    expect(a.passos.find((p) => p.rotulo.startsWith('INSS da empresa'))?.fonte.artigo).toBe('art. 18, § 5º-C');
  });
});

describe('one option at one pró-labore', () => {
  it('everything adds up: total + owner’s net income + payroll + costs = revenue', () => {
    const e = entradaExemplo({ folhaMes: Big('2000'), custosMes: Big('3000') });
    for (const op of ['simples-dentro', 'simples-fora', 'presumido'] as const) {
      const a = avaliar(ctx, e, op, 2027, Big('4000'));
      expect(s(a.total.add(a.rendaLiquida).add(e.folhaMes).add(e.custosMes)), op).toBe(s(e.receitaMes.setScale(2)));
    }
  });

  it('Lucro Presumido in 2027: CBS/IBS, ISS, IRPJ, CSLL and the employer INSS; no PIS/COFINS', () => {
    const a = avaliar(ctx, entradaExemplo(), 'presumido', 2027, Big('1621'));
    expect(a.empresa.map((l) => l.tributo)).toEqual(['ISS', 'CBS', 'IBS', 'IRPJ', 'CSLL', 'INSS da empresa']);
    expect(s(linha(a, 'INSS da empresa'))).toBe('324.20');
  });

  it('CBS/IBS credit on purchases outside the DAS from 2027 (P2), never inside the DAS', () => {
    const e = entradaExemplo({ comprasMes: Big('10000') });
    const fora = avaliar(ctx, e, 'presumido', 2027, Big('1621'));
    expect(fora.creditoCompras.compareTo(Big(0))).toBeGreaterThan(0);
    expect(fora.avisos).toContain('credito-compras');
    expect(s(linha(fora, 'Crédito'))).toBe(s(fora.creditoCompras.negate()));
    expect(s(avaliar(ctx, e, 'simples-dentro', 2027, Big('1621')).creditoCompras)).toBe('0');
    expect(s(avaliar(ctx, e, 'presumido', 2026, Big('1621')).creditoCompras)).toBe('0');
  });

  it('Medical society with two doctors: ISS is the fixed amount in Lucro Presumido', () => {
    const e = entradaExemplo({ atividade: atividadePorId('saude'), profissaoRegulamentada: true, issFixoMensal: Big('96.54') });
    expect(s(linha(avaliar(ctx, e, 'presumido', 2027, Big('1621')), 'ISS'))).toBe('96.54');
    expect(s(linha(avaliar(ctx, e, 'presumido', 2029, Big('1621')), 'ISS'))).toBe('86.89');
  });

  it('MEI: the fixed amount, no pró-labore, the profit exempt up to the presumption', () => {
    const a = avaliar(ctx, entradaExemplo({ receitaMes: Big('6000'), podeMei: true }), 'mei', 2027, Big('9999'));
    expect(s(a.prolabore)).toBe('0');
    expect(a.irpf).toBeNull();
    expect(a.empresa.map((l) => l.tributo)).toContain('INSS do MEI');
  });

  it('repeats the 2026 minimum wage and INSS ceiling in 2027 and says so', () => {
    expect(salarioMinimo(ctx, 2027).repetido).toBe(true);
    const a = avaliar(ctx, entradaExemplo(), 'presumido', 2027, Big('9000'));
    expect(a.repetidos).toContain('teto do INSS');
    expect(a.avisos).toContain('valor-repetido');
  });
});

describe('best split (spec owner-income)', () => {
  it('Tech PJ that can reach Annex III: the lowest pró-labore with fator R ≥ 28%, about R$ 11.530,00', () => {
    const d = melhorDivisao(ctx, tech, 'simples-dentro', 2027);
    expect(s(d.melhor.prolabore)).toBe('11526.67');
    expect(d.melhor.anexo).toBe('III');
    expect(d.explicacao).toBe('fator-r');
    expect(d.melhor.lucro.lucro.compareTo(Big(0))).toBeGreaterThan(0);
  });

  it('Close to the limit: fator R between 28% and 29% suggests the pró-labore for 29%', () => {
    const d = melhorDivisao(ctx, tech, 'simples-dentro', 2027);
    expect(s(d.margem?.prolabore)).toBe('11938.34');
    expect(d.linhas.map((l) => l.motivo)).toEqual(['salario-minimo', 'teto-inss', 'fator-r', 'margem']);
    expect(d.linhas.filter((l) => l.melhor).map((l) => l.motivo)).toEqual(['fator-r']);
  });

  it('Lucro Presumido: the minimum wage, since more pró-labore only adds INSS and income tax', () => {
    const d = melhorDivisao(ctx, tech, 'presumido', 2027);
    expect(s(d.melhor.prolabore)).toBe('1621');
    expect(d.explicacao).toBe('salario-minimo');
  });

  it('Owner’s own value: shown next to the best, with the yearly difference', () => {
    const d = melhorDivisao(ctx, entradaExemplo({ prolaboreAtual: Big('5000') }), 'presumido', 2027);
    expect(s(d.atual?.avaliacao.prolabore)).toBe('5000');
    expect(d.atual?.diferencaAnual.compareTo(Big(0))).toBeGreaterThan(0);
    expect(d.linhas.map((l) => l.motivo)).toContain('atual');
  });

  it('a pró-labore below the minimum wage is raised to it; the MEI has no split', () => {
    expect(s(melhorDivisao(ctx, entradaExemplo({ prolaboreAtual: Big('500') }), 'presumido', 2027).atual?.avaliacao.prolabore)).toBe('1621');
    expect(melhorDivisao(ctx, entradaExemplo({ receitaMes: Big('6000'), podeMei: true }), 'mei', 2027).explicacao).toBe('sem-prolabore');
  });

  it('the fator R point accounts for the payroll and is never negative', () => {
    expect(s(prolaboreParaFatorR(entradaExemplo({ folhaMes: Big('2000') }), Big('0.28')))).toBe('3600.00');
    expect(s(prolaboreParaFatorR(entradaExemplo({ folhaMes: Big('99999') }), Big('0.28')))).toBe('0');
    expect(s(rbt12De(entradaExemplo({ rbt12: Big('100') })))).toBe('100');
  });

  it('no pró-labore scanned in steps of R$ 50,00 beats the chosen one by more than one cent', () => {
    const centavo = Big('0.01');
    for (const op of ['simples-dentro', 'simples-fora', 'presumido'] as const) {
      const d = melhorDivisao(ctx, tech, op, 2027);
      const fim = prolaboreParaFatorR(tech, Big('0.28')).multiply(Big(3));
      for (let p = salarioMinimo(ctx, 2027).valor; p.compareTo(fim) <= 0; p = p.add(Big(50))) {
        const a = avaliar(ctx, tech, op, 2027, p);
        expect(a.total.compareTo(d.melhor.total.subtract(centavo)), `${op} ${p.toPlainString()}`).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
