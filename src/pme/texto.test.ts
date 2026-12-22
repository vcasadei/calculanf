import { Big } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import type { Divisao } from './divisao.ts';
import { contextoExemplo, entradaExemplo } from './exemplo.fixture.ts';
import { simular } from './simular.ts';
import { AVISOS_PME, explicarDivisao, MOTIVOS_LINHA, resumoTextoPme, textoExclusao } from './texto.ts';

const ctx = contextoExemplo();
const versoes = { dados: 'pme-2026.12.1', banco: null };

describe('texts of the small business result', () => {
  it('the summary carries the disclaimer, the recommendation, every option, the years and the link', () => {
    const r = simular(ctx, entradaExemplo());
    const t = resumoTextoPme(r, ['Custos supostos: zero.'], versoes, 'https://calculanf.com.br/simulador-pme#x');
    expect(t).toContain('Conteúdo educativo');
    expect(t).toContain(r.principal.recomendacao?.frase ?? '?');
    for (const o of r.principal.ranking) expect(t).toContain(o.nome);
    expect(t).toContain('2033: ');
    expect(t).toContain('Fora da comparação');
    expect(t).toContain('- Custos supostos: zero.');
    expect(t).toContain('banco oficial: não informado');
    expect(t.endsWith('https://calculanf.com.br/simulador-pme#x')).toBe(true);
  });

  it('a revenue above the simulator: no option, and the change of option is flagged', () => {
    const r = simular(ctx, entradaExemplo({ receitaMes: Big(500000), rbt12: Big(6000000) }));
    const t = resumoTextoPme(r, [], { dados: 'x', banco: 'y' }, 'l');
    expect(t).toContain('Nenhuma opção deste simulador vale');
    expect(t).toContain('2027: nenhuma');
    const mei = simular(ctx, entradaExemplo({ receitaMes: Big(8000), podeMei: true, rbt12: null }));
    expect(resumoTextoPme(mei, [], versoes, 'l')).toContain('2027: MEI (muda)');
  });

  it('every exclusion, warning and split row has a text', () => {
    const limite = { limite: Big(81000), fonte: null };
    expect(textoExclusao({ opcao: 'mei', motivo: 'mei-limite', ...limite })).toBe('MEI: o faturamento passa do limite do MEI (R$ 81.000,00 por ano).');
    expect(textoExclusao({ opcao: 'mei', motivo: 'mei-atividade', limite: null, fonte: null })).toContain('ocupações');
    expect(textoExclusao({ opcao: 'simples-dentro', motivo: 'simples-limite', ...limite })).toContain('12 meses');
    expect(textoExclusao({ opcao: 'simples-fora', motivo: 'fora-antes-de-2027', limite: null, fonte: null })).toContain('2027');
    expect(textoExclusao({ opcao: 'presumido', motivo: 'acima-do-simulador', ...limite })).toContain('simulador de empresas');
    for (const t of [...Object.values(AVISOS_PME), ...Object.values(MOTIVOS_LINHA)]) expect(t.length).toBeGreaterThan(10);
  });

  it('explains each kind of best split', () => {
    const r = simular(ctx, entradaExemplo());
    const simples = r.principal.ranking.find((o) => o.opcao === 'simples-dentro')?.divisao as Divisao;
    expect(explicarDivisao(simples)).toContain('Anexo III');
    expect(explicarDivisao({ ...simples, melhor: { ...simples.melhor, fatorR: null } })).toContain('28%');
    expect(explicarDivisao({ ...simples, explicacao: 'salario-minimo' })).toContain('salário mínimo');
    expect(explicarDivisao({ ...simples, explicacao: 'atual' })).toContain('atual');
    expect(explicarDivisao({ ...simples, explicacao: 'sem-prolabore' })).toContain('MEI');
  });
});
