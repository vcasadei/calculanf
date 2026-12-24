import { describe, expect, it } from 'vitest';
import type { ContextoPagina } from '../lib/contexto-pagina.ts';
import { BASE } from './busca.ts';
import { PERGUNTA_RESUMO, SUGESTOES_POR_PAGINA, sugestoesDaPagina, valoresCitados } from './sugestoes.ts';

const contexto: ContextoPagina = {
  calculadora: 'pme',
  respostas: { prolabore: { rotulo: 'Pró-labore?', texto: 'R$ 1.621,00' }, receita: { rotulo: 'Receita?', texto: 'R$ 38.000,00' } },
  resultado: {},
};

describe('sugestoesDaPagina', () => {
  it('offers only entries of the reviewed base', () => {
    for (const [, ids] of SUGESTOES_POR_PAGINA) for (const id of ids) expect(BASE.some((e) => e.id === id), id).toBe(true);
  });
  it('puts the summary first on a calculator with values', () => {
    const s = sugestoesDaPagina('/simulador-pme/', BASE, contexto);
    expect(s[0]).toBe(PERGUNTA_RESUMO);
    expect(s).toContain('O que é fator R?');
    expect(s).toHaveLength(5);
  });
  it('offers general questions elsewhere, without the summary', () => {
    expect(sugestoesDaPagina('/guias/', BASE, null)).toEqual(['O que é a reforma tributária?', 'Quando a reforma começa?', 'O que é a CBS?', 'O que é o IBS?', 'De onde vêm os cálculos?']);
    expect(sugestoesDaPagina('/glossario/', BASE, { ...contexto, respostas: {} })).not.toContain(PERGUNTA_RESUMO);
  });
  it('offers nothing for an unknown path', () => {
    expect(sugestoesDaPagina('sem-barra', BASE, null)).toEqual([]);
  });
});

describe('valoresCitados', () => {
  const fatorR = BASE.find((e) => e.id === 'fator-r');
  it('quotes the filled values the entry uses, in its order', () => {
    expect(fatorR).toBeDefined();
    if (fatorR === undefined) return;
    expect(valoresCitados(fatorR, contexto)).toEqual([{ rotulo: 'Pró-labore?', texto: 'R$ 1.621,00' }, { rotulo: 'Receita?', texto: 'R$ 38.000,00' }]);
    expect(valoresCitados(fatorR, null)).toEqual([]);
  });
  it('quotes nothing for an entry without values', () => {
    const cbs = BASE.find((e) => e.id === 'cbs');
    if (cbs !== undefined) expect(valoresCitados(cbs, contexto)).toEqual([]);
  });
});

describe('ofereceFrase', () => {
  it('is offered on the home page and on every simulator only', async () => {
    const { ofereceFrase, SUGESTAO_FRASE } = await import('./sugestoes.ts');
    expect(SUGESTAO_FRASE).toBe('Descreva sua empresa em uma frase');
    expect(['/', '/simulador-pme/', '/simulador-empresa', '/comparativo/'].map(ofereceFrase)).toEqual([true, true, true, true]);
    expect(['/guias/', '/calculadora-itens/', '/assistente'].map(ofereceFrase)).toEqual([false, false, false]);
  });
});
