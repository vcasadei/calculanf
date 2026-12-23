import { describe, expect, it } from 'vitest';
import { dadosOficiais } from '../comparativo/dados/index.ts';
import { NAO_SEI, opcoesDe, perguntasVisiveis, type Respostas } from '../lib/simulador.ts';
import { converterRespostasEmpresa, perguntasEmpresa } from './perguntas.ts';

const dados = dadosOficiais();
const perguntas = perguntasEmpresa(() => [], dados);
const base: Respostas = {
  atividade: 'mercadorias-geral', receita: '12.000.000,00', uf: 'SP', regimeAtual: 'presumido', lucro: '1.200.000,00',
  prolabore: '240.000,00', folha: '1.200.000,00', compras: '7.200.000,00', divisao: 'sim', comprasSimplesDentro: '1.200.000,00',
  comprasSimplesFora: '0', comprasSemCredito: '0', clientes: 'empresas', regimeCliente: 'real',
};
const converter = (muda: Respostas = {}) => converterRespostasEmpresa(perguntas, { ...base, ...muda }, dados);

describe('converterRespostasEmpresa (spec company-simulator, Inputs in plain language)', () => {
  it('converts a full set of answers', () => {
    const c = converter();
    expect(c.ano).toBe(2027);
    expect(c.entrada?.compras.regular.toPlainString()).toBe('6000000.00');
    expect(c.entrada?.anexoFornecedorSimples).toBe('I');
    expect(c.entrada?.municipio).toBe(3550308);
    expect(c.entrada?.aliquotaIcms).toBeNull();
    expect(c.semDivisao).toBe(false);
    expect(c.suposicoes).toEqual([]);
  });

  it('Visitor does not know the supplier split: all regular, and the no-credit range', () => {
    const c = converter({ divisao: NAO_SEI });
    expect(c.entrada?.compras.regular.toPlainString()).toBe('7200000.00');
    expect(c.semDivisao).toBe(true);
    expect(c.suposicoes[0]).toContain('regime normal');
  });

  it('Visitor does not know the profit: null profit and the assumption', () => {
    const c = converter({ lucro: NAO_SEI });
    expect(c.entrada?.lucroAno).toBeNull();
    expect(c.suposicoes[0]).toContain('margem');
  });

  it('accepts a loss typed with a minus sign', () => {
    expect(converter({ lucro: '-50.000,00' }).entrada?.lucroAno?.toPlainString()).toBe('-50000.00');
  });

  it('a second activity splits the revenue', () => {
    const c = converter({ atividade2: 'cesta-basica', parte2: '30' });
    expect(c.entrada?.vendas.map((v) => [v.atividade.id, v.parte.toPlainString()])).toEqual([['mercadorias-geral', '0.70'], ['cesta-basica', '0.30']]);
  });

  it('services need the ISS rate, and regulated professions are flagged', () => {
    expect(converter({ atividade: 'profissoes-intelectuais' }).entrada).toBeNull();
    const c = converter({ atividade: 'profissoes-intelectuais', iss: '2' });
    expect(c.entrada?.aliquotaIss?.toPlainString()).toBe('0.02');
    expect(c.entrada?.profissaoRegulamentada).toBe(true);
    expect(c.entrada?.anexoFornecedorSimples).toBe('III');
    expect(converter({ atividade: 'servicos-geral', iss: NAO_SEI }).suposicoes).toContain('ISS suposto: 5%, o máximo permitido pela lei.');
  });

  it.each([
    ['no activity', { atividade: '' }],
    ['zero revenue', { receita: '0' }],
    ['no state', { uf: 'XX' }],
    ['no regime', { regimeAtual: '' }],
    ['bad profit', { lucro: 'muito' }],
    ['bad loss', { prejuizo: 'x' }],
    ['no payroll', { folha: '' }],
    ['split larger than purchases', { comprasSemCredito: '9.000.000,00' }],
    ['split not answered', { divisao: '' }],
    ['second activity without share', { atividade2: 'cesta-basica' }],
    ['second activity at 100%', { atividade2: 'cesta-basica', parte2: '100' }],
    ['unknown second activity', { atividade2: 'xyz', parte2: '10' }],
    ['no customers', { clientes: '' }],
    ['no customer regime', { regimeCliente: '' }],
    ['bad ICMS', { icms: 'x' }],
    ['bad CBS', { cbsRef: 'x' }],
  ])('missing or invalid: %s', (_, muda) => {
    expect(converter(muda).entrada).toBeNull();
  });

  it('"Não sei" answers become assumptions', () => {
    const c = converter({ regimeAtual: NAO_SEI, prolabore: NAO_SEI, folha: NAO_SEI, regimeCliente: NAO_SEI });
    expect(c.entrada?.regimeAtual).toBeNull();
    expect(c.entrada?.prolaboreAno.signum()).toBe(0);
    expect(c.suposicoes).toHaveLength(4);
  });

  it('no purchases: no split asked; unknown purchases count as zero', () => {
    expect(converter({ compras: '0', divisao: '' }).entrada?.compras.regular.signum()).toBe(0);
    expect(converter({ compras: NAO_SEI, divisao: '' }).suposicoes).toContain('Compras supostas: zero, então sem créditos.');
  });

  it('edited rates and the chosen year', () => {
    const c = converter({ cbsRef: '9', ibsRef: '17', ano: '2033', anexoFornecedor: 'II', municipio: '3509502', icms: '12' });
    expect(c.ano).toBe(2033);
    expect(c.entrada?.aliquotasEditadas).toBeDefined();
    expect(c.entrada?.anexoFornecedorSimples).toBe('II');
    expect(c.entrada?.municipio).toBe(3509502);
    expect(c.entrada?.aliquotaIcms?.toPlainString()).toBe('0.12');
  });

  it('every question with "Não sei" says where to find the answer', () => {
    for (const p of perguntas) if (p.naoSei !== undefined) expect(p.naoSei.ondeEncontrar.length).toBeGreaterThan(10);
  });
});

describe('perguntasEmpresa: which questions show', () => {
  const ids = (r: Respostas) => perguntasVisiveis(perguntas, r).map((p) => p.id);
  it('goods ask ICMS (with the state default), services ask ISS', () => {
    expect(ids({ atividade: 'mercadorias-geral', uf: 'SP' })).toContain('icms');
    expect(ids({ atividade: 'mercadorias-geral', uf: 'SP' })).not.toContain('iss');
    expect(ids({ atividade: 'servicos-geral' })).toContain('iss');
    expect(ids({ atividade: 'mercadorias-geral', atividade2: 'servicos-geral', uf: 'SP' })).toEqual(expect.arrayContaining(['iss', 'icms', 'parte2']));
    const icms = perguntas.find((p) => p.id === 'icms');
    expect(icms?.padrao?.({ uf: 'SP' })?.origem).toContain('alíquota geral');
    expect(icms?.padrao?.({ uf: 'XX' })).toBeNull();
    expect(typeof icms?.opcional === 'function' && icms.opcional({ uf: 'SP' })).toBe(true);
  });
  it('the supplier split shows only when the purchases are known and split', () => {
    expect(ids({ compras: NAO_SEI })).not.toContain('divisao');
    expect(ids({ compras: '100,00' })).toContain('divisao');
    expect(ids({ compras: '100,00', divisao: 'sim' })).toEqual(expect.arrayContaining(['comprasSimplesDentro', 'comprasSimplesFora', 'comprasSemCredito']));
    expect(ids({ compras: '100,00', divisao: 'sim', comprasSimplesDentro: '10,00' })).toContain('anexoFornecedor');
    expect(ids({ compras: '100,00', divisao: 'sim', comprasSimplesDentro: '0' })).not.toContain('anexoFornecedor');
  });
  it('the customer regime shows for business customers; municipalities come from the state', () => {
    expect(ids({ clientes: 'metade' })).toContain('regimeCliente');
    expect(ids({ clientes: 'consumidores' })).not.toContain('regimeCliente');
    const comMunicipios = perguntasEmpresa((uf) => (uf === 'SP' ? [{ valor: '3550308', rotulo: 'São Paulo' }] : []), dados);
    const municipio = comMunicipios.find((p) => p.id === 'municipio');
    expect(municipio === undefined ? [] : opcoesDe(municipio, { uf: 'SP' })).toHaveLength(1);
    expect(ids({ uf: 'SP' })).toContain('municipio');
    for (const id of ['cbsRef', 'ibsRef']) expect(perguntas.find((p) => p.id === id)?.padrao?.({})?.valor).toMatch(/\d/);
  });
});
