import { afterEach, describe, expect, it, vi } from 'vitest';
import { assinarContexto, contextoAtual, contextoDoSimulador, publicarContexto, type ContextoPagina } from './contexto-pagina.ts';
import type { Pergunta } from './simulador.ts';

const exemplo: ContextoPagina = { calculadora: 'pme', respostas: { receita: { rotulo: 'Receita', texto: 'R$ 1.000,00' } }, resultado: {} };

afterEach(() => { publicarContexto(null); });

describe('contexto-pagina', () => {
  it('starts empty and keeps the latest context', () => {
    expect(contextoAtual()).toBeNull();
    publicarContexto(exemplo);
    expect(contextoAtual()).toBe(exemplo);
  });

  it('calls a subscriber at once and on every change, until it cancels', () => {
    const ouvinte = vi.fn();
    const cancelar = assinarContexto(ouvinte);
    expect(ouvinte).toHaveBeenLastCalledWith(null);
    publicarContexto(exemplo);
    expect(ouvinte).toHaveBeenLastCalledWith(exemplo);
    cancelar();
    publicarContexto(null);
    expect(ouvinte).toHaveBeenCalledTimes(2);
  });

  it('quotes valid answers as the page shows them and skips the rest', () => {
    const perguntas: Pergunta[] = [
      { id: 'uf', rotulo: 'Estado?', ajuda: '', tipo: 'escolha', opcoes: [{ valor: 'SP', rotulo: 'São Paulo' }] },
      { id: 'receita', rotulo: 'Receita?', ajuda: '', tipo: 'dinheiro' },
      { id: 'iss', rotulo: 'ISS?', ajuda: '', tipo: 'percentual' },
      { id: 'folha', rotulo: 'Folha?', ajuda: '', tipo: 'dinheiro', naoSei: { ondeEncontrar: 'x', suposicao: 'y' } },
      { id: 'custos', rotulo: 'Custos?', ajuda: '', tipo: 'dinheiro' },
      { id: 'oculta', rotulo: 'Oculta?', ajuda: '', tipo: 'dinheiro', visivel: () => false },
      { id: 'vazia', rotulo: 'Vazia?', ajuda: '', tipo: 'dinheiro', opcional: true },
    ];
    const c = contextoDoSimulador('pme', perguntas, { uf: 'SP', receita: 'R$ 38.000,00', iss: '2,5 %', folha: '?', custos: 'abc', oculta: '10', vazia: '' });
    expect(c).toEqual({ calculadora: 'pme', resultado: {}, respostas: {
      uf: { rotulo: 'Estado?', texto: 'São Paulo' }, receita: { rotulo: 'Receita?', texto: 'R$ 38.000,00' }, iss: { rotulo: 'ISS?', texto: '2,5%' },
    } });
  });
});

describe('fill requests from Continha', () => {
  it('reach every subscribed simulator until it unsubscribes, and say whether one listened', async () => {
    const { assinarPreenchimento, pedirPreenchimento } = await import('./contexto-pagina.ts');
    const recebidos: Record<string, string>[] = [];
    const cancelar = assinarPreenchimento((p) => { recebidos.push({ ...p }); });
    expect(pedirPreenchimento({ receita: '20.000' })).toBe(true);
    cancelar();
    expect(pedirPreenchimento({ receita: '30.000' })).toBe(false);
    expect(recebidos).toEqual([{ receita: '20.000' }]);
  });
});
