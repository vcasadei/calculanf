import { Big } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { escolherSimulador, produtoPerguntado, type FatosDaEscolha } from './escolha.ts';

const LIMITE = Big('4800000');
const palavras = (frase: string): string[] => frase.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9-]+/).filter((p) => p !== '');
const fatos = (frase: string, extra: Partial<FatosDaEscolha> = {}): FatosDaEscolha => ({ palavras: palavras(frase), comparaPresumidoReal: false, receitaAnual: null, ...extra });

describe('choosing the simulator', () => {
  it('Revenue above the Simples limit: the company simulator, with the limit in the reason', () => {
    const e = escolherSimulador(fatos('sou PJ de TI e faturo 6 milhões por ano, como pago menos?', { receitaAnual: Big('6000000') }), LIMITE);
    expect(e).toMatchObject({ tipo: 'simulador', simulador: 'empresa' });
    expect(e.tipo === 'simulador' ? e.motivo : '').toContain('R$ 4.800.000,00');
  });

  it('A product: the item calculator with the product in the search', () => {
    expect(escolherSimulador(fatos('Quanto de imposto tem num notebook de 5 mil reais?'), LIMITE)).toEqual({ tipo: 'simulador', simulador: 'itens', motivo: null, busca: 'notebook' });
    expect(produtoPerguntado(palavras('quanto de imposto vou pagar?'))).toBeNull();
    expect(produtoPerguntado(palavras('faturo 20 mil'))).toBeNull();
  });

  it('A product after the other ways of asking: up to two words, never a regime or the business', () => {
    expect(produtoPerguntado(palavras('quanto de imposto tem no preço da minha pizza?'))).toBe('pizza');
    expect(produtoPerguntado(palavras('quanto incide de imposto numa venda de software?'))).toBe('software');
    expect(produtoPerguntado(palavras('imposto em venda de alimentos industrializados?'))).toBe('alimentos industrializados');
    expect(produtoPerguntado(palavras('quanto de pis/cofins tem num servico de tatuagem?'))).toBe('tatuagem');
    expect(produtoPerguntado(palavras('quanto de imposto tem na venda de um carro usado?'))).toBe('carro usado');
    expect(produtoPerguntado(palavras('quanto de imposto eu pago no simples?'))).toBeNull();
    expect(produtoPerguntado(palavras('quanto de imposto na minha empresa?'))).toBeNull();
    expect(produtoPerguntado(palavras('imposto na reforma'))).toBeNull();
  });

  it('Pró-labore question: the PME simulator', () => {
    expect(escolherSimulador(fatos('qual o melhor pró-labore para levar mais para casa?', { receitaAnual: Big('240000') }), LIMITE)).toMatchObject({ simulador: 'pme' });
  });

  it('Before and after the reform, or a transition year: the comparison', () => {
    expect(escolherSimulador(fatos('quanto vou pagar depois da reforma?'), LIMITE)).toMatchObject({ simulador: 'comparativo' });
    expect(escolherSimulador(fatos('vendo peças de carro, como fica hoje e em 2033?'), LIMITE)).toMatchObject({ simulador: 'comparativo' });
  });

  it('Current regime only, or nothing said: the PME simulator', () => {
    expect(escolherSimulador(fatos('dentista no Lucro Presumido', { receitaAnual: Big('1200000') }), LIMITE)).toMatchObject({ simulador: 'pme' });
    expect(escolherSimulador(fatos('sou programador'), LIMITE)).toMatchObject({ simulador: 'pme', motivo: null });
  });

  it('Comparing Presumido and Real up to the limit: the company simulator', () => {
    expect(escolherSimulador(fatos('é melhor Presumido ou Real?', { comparaPresumidoReal: true, receitaAnual: Big('3600000') }), LIMITE)).toMatchObject({ simulador: 'empresa' });
  });

  it('Two simulators fit: asked, naming both', () => {
    expect(escolherSimulador(fatos('é melhor Presumido ou Real, e qual o melhor pró-labore?', { comparaPresumidoReal: true }), LIMITE)).toEqual({ tipo: 'perguntar', opcoes: ['empresa', 'pme'] });
    expect(escolherSimulador(fatos('qual o melhor pró-labore depois da reforma?'), LIMITE)).toEqual({ tipo: 'perguntar', opcoes: ['comparativo', 'pme'] });
  });
});
