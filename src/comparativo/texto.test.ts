import { Big } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { comparar, type ResultadoComparacao } from './comparar.ts';
import { dadosExemplo } from './exemplo.fixture.ts';
import { atividadePorId, type CalcularNovo } from './novo.ts';
import { AVISO_EDUCATIVO, fraseConclusao, moeda, percentual, resumoTexto } from './texto.ts';

describe('texts', () => {
  it('formats money and percentages in Brazilian Portuguese', () => {
    expect(moeda(Big('1234567.891'))).toBe('R$ 1.234.567,89');
    expect(moeda(Big('0'))).toBe('R$ 0,00');
    expect(moeda(Big('-10'))).toBe('-R$ 10,00');
    expect(percentual(Big('0.125'))).toBe('12,5%');
    expect(percentual(Big('0.12'), 0, true)).toBe('+12%');
    expect(percentual(Big('-0.05'), 0, true)).toBe('-5%');
  });

  const zero: CalcularNovo = (e) => ({ base: e.valor, cbs: Big(0), ibsUf: Big(0), ibsMun: Big(0), total: Big(0), aliquotas: { cbs: Big(0), ibsUf: Big(0), ibsMun: Big(0) }, memoria: { cbs: '', ibsUF: '', ibsMun: '' }, simulado: false });
  const r = comparar(dadosExemplo(), zero, {
    regime: 'presumido', uf: 'SP', municipio: 3550308, atividade: atividadePorId('servicos-geral'), valor: Big('10000'), compras: Big(0),
    aliquotaIss: Big('0.05'), aliquotaIcms: null, aliquotaIpi: null, simples: null, clientes: 'consumidores', regimeCliente: null,
  });

  it('Taxes go up / down / same: the conclusion sentence', () => {
    const com = (d: string, p: string | null): ResultadoComparacao => ({ ...r, diferenca: Big(d), diferencaPercentual: p === null ? null : Big(p) });
    expect(fraseConclusao(com('320', '0.12'))).toBe('Em 2033 você pagaria R$ 320,00 a mais por mês (+12%).');
    expect(fraseConclusao(com('-865', '-1'))).toBe('Em 2033 você pagaria R$ 865,00 a menos por mês (-100%).');
    expect(fraseConclusao(com('0', '0'))).toBe('Em 2033 você pagaria o mesmo imposto por mês que hoje.');
    expect(fraseConclusao(com('5', null))).toBe('Em 2033 você pagaria R$ 5,00 a mais por mês.');
  });

  it('the shared summary carries the brand, the disclaimer, every year, the assumptions, the versions and the link', () => {
    const t = resumoTexto(r, ['ISS suposto: 5%.'], { dados: 'comparativo-1', banco: 'V0074' }, 'https://calculanf.com.br/comparativo#x=1');
    expect(t).toContain('CalculaNF');
    expect(t).toContain(AVISO_EDUCATIVO);
    expect(t).toContain('2033: R$ 0,00');
    expect(t).toContain('- ISS suposto: 5%.');
    expect(t).toContain('banco oficial: V0074');
    expect(t.endsWith('https://calculanf.com.br/comparativo#x=1')).toBe(true);
    expect(resumoTexto(r, [], { dados: 'd', banco: null }, 'l')).toContain('não informado');
  });
});
