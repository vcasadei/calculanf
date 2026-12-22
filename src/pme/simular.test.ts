import { Big } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { contextoExemplo, entradaExemplo } from './exemplo.fixture.ts';
import type { OpcaoRanqueada } from './simular.ts';
import { fraseRecomendacao, NAO_CONSIDERADO_PME, simular, simularAno } from './simular.ts';

const ctx = contextoExemplo();
const opcao = (opcaoId: OpcaoRanqueada['opcao'], nome: string, diferenca: string): OpcaoRanqueada =>
  ({ opcao: opcaoId, nome, diferenca: Big(diferenca), total: Big(0), divisao: null as never });

describe('options compared (spec small-business-simulator)', () => {
  it('Tech PJ in 2027: Simples inside, Simples outside and Lucro Presumido, each split by tax, with the owner’s taxes', () => {
    const r = simularAno(ctx, entradaExemplo(), 2027);
    expect(r.ranking.map((o) => o.opcao).sort()).toEqual(['presumido', 'simples-dentro', 'simples-fora']);
    for (const o of r.ranking) {
      const m = o.divisao.melhor;
      expect(m.empresa.length).toBeGreaterThan(0);
      expect(m.total.compareTo(m.totalEmpresa.add(m.inssSocio))).toBeGreaterThanOrEqual(0);
      expect(m.inssSocio.compareTo(Big(0))).toBeGreaterThan(0);
    }
    expect(r.ranking[0]?.diferenca.compareTo(Big(0))).toBe(0);
  });

  it('Year 2026: no option outside the DAS, and the reason says it starts in 2027', () => {
    const r = simularAno(ctx, entradaExemplo(), 2026);
    expect(r.ranking.map((o) => o.opcao)).not.toContain('simples-fora');
    expect(r.excluidas).toContainEqual(expect.objectContaining({ opcao: 'simples-fora', motivo: 'fora-antes-de-2027' }));
  });
});

describe('eligibility', () => {
  it('Revenue above MEI limit: excluded with the limit and its law', () => {
    const r = simularAno(ctx, entradaExemplo({ receitaMes: Big('10000'), podeMei: true }), 2027);
    const mei = r.excluidas.find((x) => x.opcao === 'mei');
    expect(mei?.motivo).toBe('mei-limite');
    expect(mei?.limite?.toPlainString()).toBe('110000');
    expect(mei?.fonte?.norma).toContain('LC');
  });

  it('an activity not allowed in the MEI is excluded too', () => {
    expect(simularAno(ctx, entradaExemplo(), 2027).excluidas.find((x) => x.opcao === 'mei')?.motivo).toBe('mei-atividade');
  });

  it('No eligible option: above the Simples limit there is nothing to rank, the company simulator is the way', () => {
    const r = simularAno(ctx, entradaExemplo({ receitaMes: Big('500000') }), 2027);
    expect(r.ranking).toEqual([]);
    expect(r.recomendacao).toBeNull();
    expect(r.excluidas.map((x) => x.motivo)).toEqual(['mei-atividade', 'simples-limite', 'simples-limite', 'acima-do-simulador']);
  });
});

describe('recommendation', () => {
  it('Clear winner: one plain sentence with the monthly and yearly difference', () => {
    const r = simularAno(ctx, entradaExemplo(), 2027);
    expect(r.recomendacao?.empate).toBe(false);
    expect(r.recomendacao?.frase).toMatch(/^Para você, a opção mais barata é .+: R\$ [\d.,]+ a menos por mês que .+ \(R\$ [\d.,]+ por ano\)\.$/);
  });

  it('against the current option, when the visitor gives it', () => {
    const r = simularAno(ctx, entradaExemplo({ opcaoAtual: 'presumido' }), 2027);
    expect(r.recomendacao?.frase).toContain('a menos por mês que a sua opção atual');
    const mesma = simularAno(ctx, entradaExemplo({ opcaoAtual: 'simples-dentro' }), 2027);
    expect(mesma.recomendacao?.frase).toContain('que já é a sua opção atual');
  });

  it('Tie within a small margin: says they cost practically the same', () => {
    const f = fraseRecomendacao({ melhor: opcao('presumido', 'Lucro Presumido', '0'), segunda: opcao('simples-dentro', 'Simples', '10'), empate: true, atual: null });
    expect(f).toContain('custam praticamente o mesmo');
  });

  it('only one option available', () => {
    expect(fraseRecomendacao({ melhor: opcao('presumido', 'Lucro Presumido', '0'), segunda: null, empate: false, atual: null })).toBe('Para você, a única opção disponível é Lucro Presumido.');
  });

  it('Mostly consumers: no business customer credit in any option', () => {
    const r = simularAno(ctx, entradaExemplo({ clientes: 'consumidores', parteEmpresas: Big(0) }), 2027);
    for (const o of r.ranking) expect(o.divisao.melhor.creditoClientes).toBeNull();
  });

  it('business customers recover the CBS/IBS charged outside the DAS', () => {
    const r = simularAno(ctx, entradaExemplo(), 2027);
    const fora = r.ranking.find((o) => o.opcao === 'simples-fora');
    expect(fora?.divisao.melhor.creditoClientes?.compareTo(Big(0))).toBeGreaterThan(0);
  });
});

describe('transition view', () => {
  it('Best option changes over time: the year it changes is highlighted', () => {
    // R$ 8.000,00 a month is above the 2026 MEI limit (R$ 81 mil) but not the 2027 one (R$ 110 mil).
    const r = simular(ctx, entradaExemplo({ receitaMes: Big('8000'), podeMei: true }));
    expect(r.transicao.map((a) => a.ano)).toEqual([2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]);
    expect(r.transicao[0]?.melhor).not.toBe('mei');
    expect(r.transicao[1]).toMatchObject({ melhor: 'mei', mudou: true });
    expect(r.transicao.filter((a) => a.mudou).map((a) => a.ano)).toEqual([2027]);
    expect(r.principal.ano).toBe(2027);
  });

  it('Factors not considered: the list and the accountant', () => {
    expect(NAO_CONSIDERADO_PME.join(' ')).toContain('contador');
    expect(simular(ctx, entradaExemplo()).naoConsiderado).toBe(NAO_CONSIDERADO_PME);
  });
});

describe('12-month revenue of zero (a new company)', () => {
  it('uses 12 × the monthly revenue, as with no answer, instead of dividing by zero', () => {
    const zero = simular(ctx, entradaExemplo({ rbt12: Big(0) }));
    const vazio = simular(ctx, entradaExemplo({ rbt12: null }));
    expect(zero.principal.recomendacao?.frase).toBe(vazio.principal.recomendacao?.frase);
    expect(zero.principal.ranking.map((o) => o.total.toPlainString())).toEqual(vazio.principal.ranking.map((o) => o.total.toPlainString()));
  });
});
