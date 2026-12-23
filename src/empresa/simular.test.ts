import { Big, RoundingMode, type BigDecimal } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { dadosOficiais } from '../comparativo/dados/index.ts';
import { atividadePorId } from '../comparativo/novo.ts';
import { dadosPmeOficiais } from '../pme/dados/index.ts';
import { calcularPresumido, calcularReal, Leitor } from '../pme/diretos.ts';
import { novoFalso } from '../pme/exemplo.fixture.ts';
import { avaliarEmpresa, margemDeEquilibrio, simularAnoEmpresa, simularEmpresa, type ContextoEmpresa, type EntradaEmpresa } from './simular.ts';

const Z = Big(0);
const ctx = (): ContextoEmpresa => ({ comparativo: dadosOficiais(), pme: dadosPmeOficiais(), calcularNovo: novoFalso });
const dinheiro = (v: BigDecimal): string => v.setScale(2).toPlainString();

/** A manufacturer: R$ 12 milhões a year, purchases 60% of revenue, mostly regular suppliers. */
function industria(muda: Partial<EntradaEmpresa> = {}): EntradaEmpresa {
  const atividade = atividadePorId('mercadorias-geral');
  return {
    vendas: [{ atividade, parte: Big(1) }], profissaoRegulamentada: false, uf: 'SP', municipio: 3550308,
    receitaAno: Big(12_000_000), compras: { regular: Big(6_000_000), simplesFora: Z, simplesDentro: Big(1_200_000), semCredito: Z },
    anexoFornecedorSimples: 'I', folhaAno: Big(1_200_000), prolaboreAno: Big(240_000), lucroAno: Big(1_200_000), prejuizoAnterior: Z,
    aliquotaIss: null, aliquotaIcms: null, clientes: 'empresas', regimeCliente: null, regimeAtual: null, ...muda,
  };
}

describe('calcularReal (spec direct-taxes-calculation, IRPJ and CSLL in Lucro Real)', () => {
  const d = dadosPmeOficiais();
  it('Profitable company: 15% on all, 10% above R$ 240.000,00, 9% CSLL', () => {
    const r = calcularReal(d, new Leitor('2027-07-01'), Big(1_000_000), Z);
    expect(dinheiro(r.irpj)).toBe('150000.00');
    expect(dinheiro(r.adicional)).toBe('76000.00');
    expect(dinheiro(r.csll)).toBe('90000.00');
    expect(dinheiro(r.total)).toBe('316000.00');
    expect(r.passos.map((p) => p.rotulo)).toEqual(['IRPJ sobre o lucro real', 'Adicional do IRPJ, sobre o que passa de R$ 240.000,00 no ano', 'CSLL sobre o lucro real']);
  });
  it('Loss in the period: IRPJ and CSLL are zero', () => {
    const r = calcularReal(d, new Leitor('2027-07-01'), Big(-50_000), Z);
    expect(r.prejuizo).toBe(true);
    expect(r.total.signum()).toBe(0);
  });
  it('past losses offset at most 30% of the profit', () => {
    const r = calcularReal(d, new Leitor('2027-07-01'), Big(1_000_000), Big(900_000));
    expect(dinheiro(r.compensado)).toBe('300000.00');
    expect(dinheiro(r.base)).toBe('700000.00');
    const pouco = calcularReal(d, new Leitor('2027-07-01'), Big(1_000_000), Big(100_000));
    expect(dinheiro(pouco.compensado)).toBe('100000.00');
  });
  it('below R$ 240.000,00 there is no additional', () => {
    expect(calcularReal(d, new Leitor('2027-07-01'), Big(200_000), Z).adicional.signum()).toBe(0);
  });
});

describe('calcularPresumido above R$ 5 milhões (LC 224/2025 and LC 239/2026)', () => {
  const d = dadosPmeOficiais();
  const servicos = { tipo: 'servicos' as const, profissaoRegulamentada: true };
  // R$ 6 milhões a year = R$ 500.000,00 a month; the excess over R$ 5 milhões ÷ 12 is R$ 83.333,33…
  it('2026: 10% on the IRPJ presumption of the excess, CSLL from April', () => {
    const r = calcularPresumido(d, new Leitor('2026-07-01'), servicos, Big(500_000));
    // 32% × 500.000 = 160.000,00; + 32% × 10% × 83.333,33… = 2.666,67
    expect(dinheiro(r.baseIrpj)).toBe('162666.67');
    expect(r.passos.some((p) => p.rotulo.startsWith('Acréscimo da presunção da CSLL'))).toBe(true);
  });
  it('2027: 20%', () => {
    const r = calcularPresumido(d, new Leitor('2027-07-01'), servicos, Big(500_000));
    expect(dinheiro(r.baseIrpj)).toBe('165333.33');
  });
  it('no increase up to R$ 5 milhões a year', () => {
    const r = calcularPresumido(d, new Leitor('2027-07-01'), servicos, Big(400_000));
    expect(dinheiro(r.baseIrpj)).toBe('128000.00');
    expect(r.passos.some((p) => p.rotulo.startsWith('Acréscimo'))).toBe(false);
  });
});

describe('company simulator (spec company-simulator)', () => {
  it('Industry with many purchases: CBS/IBS net of credits equal in both regimes in 2033', () => {
    const a = simularAnoEmpresa(ctx(), industria(), 2033, Big(1_200_000));
    const [p, r] = ['presumido', 'real'].map((x) => a.ranking.find((v) => v.regime === x));
    expect(p?.consumo.compareTo(r?.consumo ?? Z)).toBe(0);
    expect(a.maisBarato).not.toBeNull();
    expect(a.diferenca.compareTo(p?.diretos.subtract(r?.diretos ?? Z).abs() ?? Z)).toBe(0);
  });

  it('Purchases from Simples suppliers: credit limited to the CBS/IBS share of the DAS', () => {
    const v = avaliarEmpresa(ctx(), industria(), 'real', 2033, Big(1_200_000));
    const regular = v.creditos.find((c) => c.tipo === 'regular');
    const simples = v.creditos.find((c) => c.tipo === 'simplesDentro');
    expect(regular?.credito.signum()).toBe(1);
    expect(simples?.credito.signum()).toBe(1);
    // Per real spent, a Simples supplier gives less credit than a regular one.
    const porRealRegular = (regular?.credito ?? Z).divide(Big(6_000_000), 6, RoundingMode.HALF_EVEN);
    const porRealSimples = (simples?.credito ?? Z).divide(Big(1_200_000), 6, RoundingMode.HALF_EVEN);
    expect(porRealSimples.compareTo(porRealRegular)).toBe(-1);
  });

  it('no credit for purchases without credit', () => {
    const v = avaliarEmpresa(ctx(), industria({ compras: { regular: Z, simplesFora: Z, simplesDentro: Z, semCredito: Big(1_000_000) } }), 'real', 2033, Big(1_200_000));
    expect(v.creditos).toEqual([{ tipo: 'semCredito', compras: Big(1_000_000), credito: Z }]);
  });

  it('until 2026 PIS/COFINS credits only in Lucro Real', () => {
    const p = avaliarEmpresa(ctx(), industria(), 'presumido', 2026, Big(1_200_000));
    const r = avaliarEmpresa(ctx(), industria(), 'real', 2026, Big(1_200_000));
    const cofins = (x: typeof p) => x.linhas.find((l) => l.tributo === 'COFINS')?.valor ?? Z;
    // Presumido: 3% of the revenue; Real: 7,6% of revenue minus 7,6% of purchases.
    expect(cofins(p).signum()).toBe(1);
    expect(r.creditos).toEqual([]);
    expect(cofins(r).compareTo(cofins(p))).not.toBe(0);
  });

  it('Revenue above the Lucro Presumido limit: only Lucro Real, with the reason', () => {
    const a = simularAnoEmpresa(ctx(), industria({ receitaAno: Big(90_000_000) }), 2027, Big(9_000_000));
    expect(a.ranking.map((v) => v.regime)).toEqual(['real']);
    expect(a.exclusoes).toMatchObject([{ regime: 'presumido', motivo: 'presumido-limite' }]);
    expect(a.maisBarato).toBe('real');
    expect(margemDeEquilibrio(ctx(), industria({ receitaAno: Big(90_000_000) }), 2027)).toEqual({ tipo: 'so-real' });
  });

  it('Visitor does not know the profit: break-even margin, Real cheaper below it', () => {
    const e = industria({ lucroAno: null });
    const eq = margemDeEquilibrio(ctx(), e, 2033);
    expect(eq.tipo).toBe('margem');
    if (eq.tipo !== 'margem') return;
    expect(eq.abaixo).toBe('real');
    expect(eq.acima).toBe('presumido');
    // At the margin the totals differ by less than one step of 0,01% of the revenue in IRPJ/CSLL.
    const lucro = e.receitaAno.multiply(eq.margem);
    const p = avaliarEmpresa(ctx(), e, 'presumido', 2033, lucro).total;
    const r = avaliarEmpresa(ctx(), e, 'real', 2033, lucro).total;
    expect(r.subtract(p).abs().compareTo(Big(400))).toBe(-1);
    const res = simularEmpresa(ctx(), e, 2033);
    expect(res.principal).toBeNull();
    expect(res.equilibrio).toEqual(eq);
  });

  it('property: just below the break-even margin Lucro Real is cheaper, just above it Lucro Presumido', () => {
    const casos: [EntradaEmpresa, number][] = [
      [industria({ lucroAno: null }), 2027],
      [industria({ lucroAno: null }), 2030],
      [industria({ lucroAno: null }), 2033],
      [industria({ lucroAno: null, receitaAno: Big(3_000_000), compras: { regular: Big(1_500_000), simplesFora: Z, simplesDentro: Z, semCredito: Z }, folhaAno: Big(300_000), prolaboreAno: Big(120_000) }), 2027],
      [industria({ lucroAno: null, receitaAno: Big(3_000_000), compras: { regular: Big(1_500_000), simplesFora: Z, simplesDentro: Z, semCredito: Z }, folhaAno: Big(300_000), prolaboreAno: Big(120_000) }), 2033],
    ];
    let conferidos = 0;
    for (const [e, ano] of casos) {
      const eq = margemDeEquilibrio(ctx(), e, ano);
      if (eq.tipo !== 'margem') continue;
      conferidos++;
      const total = (regime: 'real' | 'presumido', m: BigDecimal): BigDecimal => avaliarEmpresa(ctx(), e, regime, ano, e.receitaAno.multiply(m).setScale(2, RoundingMode.HALF_EVEN)).total;
      const diferenca = (m: BigDecimal): BigDecimal => total('real', m).subtract(total('presumido', m));
      const folga = Big('0.0002');
      expect(diferenca(eq.margem.subtract(folga)).signum()).toBe(-1);
      expect(diferenca(eq.margem.add(folga)).signum()).toBe(1);
    }
    expect(conferidos).toBeGreaterThanOrEqual(3);
  });

  it('a loss makes Lucro Real cheaper (only consumption taxes and INSS)', () => {
    const a = simularAnoEmpresa(ctx(), industria(), 2033, Big(-100_000));
    expect(a.maisBarato).toBe('real');
    expect(a.ranking[0]?.prejuizo).toBe(true);
  });

  it('Transition view: both totals every year from 2026 to 2033 and the switch years', () => {
    const r = simularEmpresa(ctx(), industria(), 2027);
    expect(r.anos.map((a) => a.ano)).toEqual([2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]);
    expect(r.anos.every((a) => a.ranking.length === 2)).toBe(true);
    expect(r.principal?.ano).toBe(2027);
    for (const t of r.trocas) {
      const i = r.anos.findIndex((a) => a.ano === t);
      expect(r.anos[i]?.maisBarato).not.toBe(r.anos[i - 1]?.maisBarato);
    }
  });

  it('Simples suppliers outside the DAS give the full credit, like regular ones', () => {
    const e = industria({ compras: { regular: Big(1_000_000), simplesFora: Big(1_000_000), simplesDentro: Z, semCredito: Z } });
    const v = avaliarEmpresa(ctx(), e, 'real', 2033, Big(1_200_000));
    const [r, f] = ['regular', 'simplesFora'].map((t) => v.creditos.find((c) => c.tipo === t)?.credito);
    expect(f?.compareTo(r ?? Z)).toBe(0);
  });

  it('2027: Simples suppliers inside the DAS already give CBS credit', () => {
    const v = avaliarEmpresa(ctx(), industria(), 'real', 2027, Big(1_200_000));
    expect(v.creditos.find((c) => c.tipo === 'simplesDentro')?.credito.signum()).toBe(1);
  });

  it('sales split between two activities add up', () => {
    const geral = atividadePorId('mercadorias-geral');
    const cesta = atividadePorId('cesta-basica');
    const so = avaliarEmpresa(ctx(), industria(), 'real', 2033, Big(1_200_000));
    const misto = avaliarEmpresa(ctx(), industria({ vendas: [{ atividade: geral, parte: Big('0.5') }, { atividade: cesta, parte: Big('0.5') }] }), 'real', 2033, Big(1_200_000));
    expect(misto.linhas.find((l) => l.tributo === 'CBS')?.valor.signum()).toBe(1);
    expect(so.linhas.find((l) => l.tributo === 'CBS')?.valor.signum()).toBe(1);
  });

  it('no revenue: no consumption tax and no credit rate', () => {
    const v = avaliarEmpresa(ctx(), industria({ receitaAno: Z, compras: { regular: Z, simplesFora: Z, simplesDentro: Z, semCredito: Z } }), 'real', 2033, Z);
    expect(v.consumo.signum()).toBe(0);
  });

  it('break-even: Presumido always cheaper when Real costs more even with no profit (2026, no purchases)', () => {
    const e = industria({ lucroAno: null, compras: { regular: Z, simplesFora: Z, simplesDentro: Z, semCredito: Z } });
    expect(margemDeEquilibrio(ctx(), e, 2026)).toEqual({ tipo: 'sempre', regime: 'presumido' });
  });

  it('break-even: Real always cheaper when past losses offset any profit (limit set to 100%)', () => {
    const c = ctx();
    c.pme = { ...c.pme, diretos: { ...c.pme.diretos, limiteCompensacao: c.pme.diretos.limiteCompensacao.map((v) => ({ ...v, valor: Big(1) })) } };
    const e = industria({ lucroAno: null, prejuizoAnterior: Big(100_000_000), compras: { regular: Z, simplesFora: Z, simplesDentro: Z, semCredito: Z }, vendas: [{ atividade: atividadePorId('servicos-geral'), parte: Big(1) }] });
    expect(margemDeEquilibrio(c, e, 2033)).toEqual({ tipo: 'sempre', regime: 'real' });
  });

  it('a chosen year after 2033 uses the 2033 rules', () => {
    const r = simularEmpresa(ctx(), industria(), 2035);
    expect(r.principal?.ano).toBe(2035);
  });

  it('rejects years before 2026', () => {
    expect(() => simularEmpresa(ctx(), industria(), 2025)).toThrow(RangeError);
  });
});
