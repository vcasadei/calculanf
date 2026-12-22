import { Big, type BigDecimal } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { centavos } from './dados.ts';
import { dadosExemplo } from './exemplo.fixture.ts';
import { comparar, SemConvergenciaError, tributar, type EntradaComparacao } from './comparar.ts';
import { atividadePorId, type CalcularNovo, type ResultadoNovo } from './novo.ts';
import { anoDaTransicao } from './transicao.ts';

const dados = dadosExemplo();
const ZERO = Big(0);

/** A fake engine: CBS/IBS at the year's rates (26.5% in 2033 in the example data; 1% test in 2026), on the value minus the legacy taxes. */
const novoFalso: CalcularNovo = (e) => {
  const a = e.ano.aliquotas;
  const cbsP = a === null ? Big('0.009') : a.cbs.valor;
  const ibsP = a === null ? Big('0.001') : a.ibsEstadual.valor.add(a.ibsMunicipal.valor);
  const c = e.componentes;
  const base = e.valor.subtract(c.icms).subtract(c.iss).subtract(c.pis).subtract(c.cofins);
  const cbs = centavos(base.multiply(cbsP));
  const ibs = centavos(base.multiply(ibsP));
  const r: ResultadoNovo = {
    base, cbs, ibsUf: ibs, ibsMun: ZERO, total: cbs.add(ibs), aliquotas: { cbs: cbsP, ibsUf: ibsP, ibsMun: ZERO },
    memoria: { cbs: '', ibsUF: '', ibsMun: '' }, simulado: a !== null,
  };
  return r;
};

const entrada = (m: Partial<EntradaComparacao> = {}): EntradaComparacao => ({
  regime: 'presumido', uf: 'SP', municipio: 3550308, atividade: atividadePorId('servicos-geral'), valor: Big('10000'),
  compras: ZERO, aliquotaIss: Big('0.05'), aliquotaIcms: null, aliquotaIpi: null, simples: null,
  clientes: 'consumidores', regimeCliente: null, ...m,
});
const s = (v: BigDecimal | undefined) => v?.toPlainString();

describe('comparison (spec legacy-vs-new-comparison)', () => {
  const r = comparar(dados, novoFalso, entrada());
  const em = (ano: number) => r.anos.find((a) => a.ano === ano);

  it('Same final price: services in Lucro Presumido, R$ 10.000,00 — today and 2033 by hand', () => {
    // Today (2026): PIS 65 + COFINS 300 + ISS 500 = 865 inside the price; the CBS/IBS test is informative.
    expect([s(r.hoje.totalImpostos), s(r.hoje.empresaFica), s(r.hoje.preco)]).toEqual(['865.00', '9135.00', '10000.00']);
    expect(r.hoje.novoInformativo).toBe(true);
    // 2033: B = 10000 / 1.265 = 7905.14; CBS/IBS 26.5% of 7905.14 = 2094.86.
    const p = em(2033)?.mesmoPreco;
    expect([s(p?.valorOperacao), s(p?.totalImpostos), s(p?.preco), s(p?.empresaFica)]).toEqual(['7905.14', '2094.86', '10000.00', '7905.14']);
  });

  it('Same net amount: the business keeps 9135.00 in 2033 and the price becomes 11555.78', () => {
    // 9135 × 0.265 = 2420.775 → 2420.78 (half-even); price 9135.00 + 2420.78.
    const l = em(2033)?.mesmoLiquido;
    expect([s(l?.valorOperacao), s(l?.empresaFica), s(l?.preco)]).toEqual(['9135.00', '9135.00', '11555.78']);
  });

  it('Taxes go up: the conclusion compares today with 2033', () => {
    expect(s(r.diferenca)).toBe('1229.86');
    expect(r.diferencaPercentual?.compareTo(ZERO)).toBe(1);
  });

  it('every year from 2026 to 2033 is present, and both readings hit their target to the cent', () => {
    expect(r.anos.map((a) => a.ano)).toEqual([2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]);
    for (const a of r.anos) {
      expect(s(a.mesmoPreco.preco), String(a.ano)).toBe('10000.00');
      expect(s(a.mesmoLiquido.empresaFica), String(a.ano)).toBe('9135.00');
    }
    // 2030: ISS at 80% (4%) inside the value, CBS/IBS on the value minus ISS.
    expect(em(2030)?.mesmoPreco.legado?.parcelas.map((p) => p.tributo)).toEqual(['ISS']);
  });

  it('B2B services: customer credit today by regime and in 2033', () => {
    const real = comparar(dados, novoFalso, entrada({ clientes: 'empresas', regimeCliente: 'real' }));
    // Today a Lucro Real customer recovers 9.25% of 10000 = 925.00.
    expect([s(real.anos[0]?.creditoCliente?.credito), s(real.anos[0]?.creditoCliente?.custoLiquido)]).toEqual(['925.00', '9075.00']);
    const c2033 = real.anos[7]?.creditoCliente;
    expect([s(c2033?.credito), s(c2033?.custoLiquido)]).toEqual(['2094.86', '7905.14']);
    const naoSei = comparar(dados, novoFalso, entrada({ clientes: 'misto', regimeCliente: null }));
    expect(naoSei.anos[0]?.creditoCliente).toMatchObject({ regimeSuposto: true });
    expect(s(naoSei.anos[0]?.creditoCliente?.credito)).toBe('0');
    expect(s(naoSei.anos[7]?.creditoCliente?.credito)).toBe('2094.86');
    const simplesCliente = comparar(dados, novoFalso, entrada({ clientes: 'empresas', regimeCliente: 'simples' }));
    expect(s(simplesCliente.anos[7]?.creditoCliente?.credito)).toBe('0');
    expect(r.anos[0]?.creditoCliente).toBeNull();
  });

  it('goods in Lucro Real: ICMS credit assumes resale', () => {
    const g = comparar(dados, novoFalso, entrada({ regime: 'real', atividade: atividadePorId('mercadorias-geral'), compras: Big('2000'), clientes: 'empresas', regimeCliente: 'presumido' }));
    expect(g.anos[0]?.creditoCliente?.supoeRevenda).toBe(true);
    expect(g.avisos).toEqual([]);
  });
});

describe('Simples Nacional in the comparison', () => {
  const simples = (m: Partial<EntradaComparacao['simples'] & object> = {}) => entrada({ regime: 'simples', simples: { anexo: 'III', rbt12: Big('240000'), cbsIbsForaDoDas: false, ...m }, valor: Big('20000') });

  it('today: the consumption share of the DAS; no CBS/IBS test in the Simples', () => {
    const r = comparar(dados, novoFalso, simples());
    expect(s(r.hoje.totalImpostos)).toBe('716.86');
    expect(r.hoje.novo).toBeNull();
  });

  it('outside the DAS from 2027: CBS/IBS from the engine', () => {
    const r = comparar(dados, novoFalso, simples({ cbsIbsForaDoDas: true }));
    expect(r.anos[0]?.mesmoPreco.novo).toBeNull();
    expect(r.anos[7]?.mesmoPreco.novo).not.toBeNull();
  });

  it('revenue above the limit: not eligible, no years', () => {
    const r = comparar(dados, novoFalso, simples({ rbt12: Big('5000000') }));
    expect(r.inelegivel).toMatchObject({ motivo: 'acima-do-limite' });
    expect(r.anos).toEqual([]);
  });

  it('fails without the Simples inputs, and when a reading cannot converge', () => {
    expect(() => tributar(dados, novoFalso, entrada({ regime: 'simples' }), anoDaTransicao(dados, 2026), Big(1))).toThrow('faltam');
    let n = 0;
    const instavel: CalcularNovo = (e) => ({ ...novoFalso(e), total: centavos(e.valor.multiply(Big(n++ % 2 === 0 ? '0.3' : '0.1'))) });
    expect(() => comparar(dados, instavel, entrada())).toThrow(SemConvergenciaError);
  });

  it('warns when a year uses a reference rate (not fixed by law yet)', () => {
    expect(comparar(dados, novoFalso, entrada()).avisos).not.toContain('aliquota-referencia');
    const ref = { ...dados, transicao: dados.transicao.map((t) => (t.ano === 2033 && t.cbs !== null ? { ...t, cbs: { ...t.cbs, tipo: 'referencia' as const } } : t)) };
    expect(comparar(ref, novoFalso, entrada()).avisos).toContain('aliquota-referencia');
  });
});
