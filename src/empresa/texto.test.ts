import { Big } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { dadosOficiais } from '../comparativo/dados/index.ts';
import { atividadePorId } from '../comparativo/novo.ts';
import { dadosPmeOficiais } from '../pme/dados/index.ts';
import { novoFalso } from '../pme/exemplo.fixture.ts';
import { simularAnoEmpresa, simularEmpresa, type AnoEmpresa, type ContextoEmpresa, type EntradaEmpresa } from './simular.ts';
import { explicarDiferenca, fraseEmpresa, fraseEquilibrio, NAO_CONSIDERADO_EMPRESA, resumoTextoEmpresa } from './texto.ts';

const Z = Big(0);
const ctx = (): ContextoEmpresa => ({ comparativo: dadosOficiais(), pme: dadosPmeOficiais(), calcularNovo: novoFalso });
const e = (muda: Partial<EntradaEmpresa> = {}): EntradaEmpresa => ({
  vendas: [{ atividade: atividadePorId('mercadorias-geral'), parte: Big(1) }], profissaoRegulamentada: false, uf: 'SP', municipio: 3550308,
  receitaAno: Big(12_000_000), compras: { regular: Big(6_000_000), simplesFora: Z, simplesDentro: Z, semCredito: Z }, anexoFornecedorSimples: 'I',
  folhaAno: Z, prolaboreAno: Z, lucroAno: Big(600_000), prejuizoAnterior: Z, aliquotaIss: null, aliquotaIcms: null, clientes: 'empresas',
  regimeCliente: null, regimeAtual: null, ...muda,
});

describe('company result texts', () => {
  it('headline with the yearly and monthly difference', () => {
    const a = simularAnoEmpresa(ctx(), e(), 2033, Big(600_000));
    expect(fraseEmpresa(a)).toMatch(/^Em 2033, o Lucro (Real|Presumido) custa R\$ [\d.]+,\d\d a menos por ano \(R\$ [\d.]+,\d\d por mês\)\.$/);
  });
  it('tie and only-Real headlines', () => {
    const empate: AnoEmpresa = { ...simularAnoEmpresa(ctx(), e(), 2033, Big(600_000)), maisBarato: null };
    expect(fraseEmpresa(empate)).toBe('Em 2033, os dois regimes custam praticamente o mesmo.');
    const so = simularAnoEmpresa(ctx(), e({ receitaAno: Big(90_000_000) }), 2033, Big(600_000));
    expect(fraseEmpresa(so)).toBe('Com esse faturamento, só o Lucro Real é permitido.');
    expect(explicarDiferenca(so)).toContain('obrigada ao Lucro Real');
  });
  it('explains that from 2027 the difference is IRPJ and CSLL only', () => {
    expect(explicarDiferenca(simularAnoEmpresa(ctx(), e(), 2033, Big(600_000)))).toContain('a diferença vem só do IRPJ e da CSLL');
    expect(explicarDiferenca(simularAnoEmpresa(ctx(), e(), 2026, Big(600_000)))).toContain('PIS e a Cofins');
  });
  it('break-even sentences', () => {
    expect(fraseEquilibrio({ tipo: 'margem', margem: Big('0.0832'), abaixo: 'real', acima: 'presumido' }, 2027)).toBe('Em 2027, os dois regimes custam o mesmo com uma margem de lucro de 8,32% do faturamento. Com margem menor, o Lucro Real custa menos; com margem maior, o Lucro Presumido.');
    expect(fraseEquilibrio({ tipo: 'sempre', regime: 'presumido' }, 2027)).toBe('Em 2027, o Lucro Presumido custa menos com qualquer margem de lucro.');
    expect(fraseEquilibrio({ tipo: 'so-real' }, 2027)).toBe('Com esse faturamento, só o Lucro Real é permitido.');
  });
  it('the summary has the headline, both totals, assumptions, the notice and the link', () => {
    const r = simularEmpresa(ctx(), e(), 2033);
    const t = resumoTextoEmpresa(r, ['Suposto: x.'], { dados: 'd1', banco: null }, 'https://calculanf.com.br/simulador-empresa#a=1');
    expect(t).toContain('Lucro Presumido: R$');
    expect(t).toContain('- Suposto: x.');
    expect(t).toContain('Conteúdo educativo');
    expect(t.endsWith('https://calculanf.com.br/simulador-empresa#a=1')).toBe(true);
    const semLucro = resumoTextoEmpresa(simularEmpresa(ctx(), e({ lucroAno: null }), 2033), [], { dados: 'd1', banco: 'b' }, 'x');
    expect(semLucro).toContain('margem de lucro');
  });
  it('lists what is not considered, including incentives', () => {
    expect(NAO_CONSIDERADO_EMPRESA.some((n) => n.startsWith('Incentivos fiscais'))).toBe(true);
  });
});
