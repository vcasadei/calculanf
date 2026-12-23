import { describe, expect, it } from 'vitest';
import { dadosOficiais } from '../comparativo/dados/index.ts';
import { decodificarRespostas, NAO_SEI } from '../lib/simulador.ts';
import { perguntasPme } from '../pme/perguntas.ts';
import { proximoPasso, validarReceita } from './triagem.ts';

describe('proximoPasso (tax-assistant: Guided conversation into a simulator)', () => {
  it('starts asking what the visitor wants', () => {
    const p = proximoPasso({});
    expect(p.tipo === 'escolha' && p.id).toBe('caminho');
  });

  it('Visitor is a small business: profile and revenue fill the PME simulator', () => {
    expect(proximoPasso({ caminho: 'pme' })).toMatchObject({ tipo: 'escolha', id: 'perfil', naoSei: true });
    expect(proximoPasso({ caminho: 'pme', perfil: 'tech' })).toMatchObject({ tipo: 'dinheiro', id: 'receita' });
    const fim = proximoPasso({ caminho: 'pme', perfil: 'tech', receita: '15.000,00' });
    expect(fim.tipo).toBe('destino');
    if (fim.tipo !== 'destino') return;
    const [caminho, fragmento = ''] = fim.url.split('#');
    expect(caminho).toBe('/simulador-pme?modo=assistente');
    const respostas = decodificarRespostas(fragmento, perguntasPme(() => [], dadosOficiais()));
    expect(respostas).toEqual({ perfil: 'tech', receita: '15.000,00' });
  });

  it('Visitor does not know an answer: it is left for the simulator', () => {
    const fim = proximoPasso({ caminho: 'pme', perfil: NAO_SEI, receita: NAO_SEI });
    expect(fim).toMatchObject({ tipo: 'destino', url: '/simulador-pme?modo=assistente' });
  });

  it('comparison and company paths open the comparison', () => {
    expect(proximoPasso({ caminho: 'comparar' })).toMatchObject({ tipo: 'destino', url: '/comparativo?modo=assistente' });
    const empresa = proximoPasso({ caminho: 'empresa' });
    expect(empresa).toMatchObject({ tipo: 'destino', url: '/comparativo?modo=assistente' });
    expect(empresa.tipo === 'destino' && empresa.frase).toContain('em preparação');
  });

  it('question path switches to free questions', () => {
    expect(proximoPasso({ caminho: 'duvida' })).toEqual({ tipo: 'duvida' });
  });
});

describe('validarReceita', () => {
  it.each([
    ['15.000,00', null],
    ['R$ 800', null],
    ['abc', 'Digite um valor em reais, como 15.000,00.'],
    ['0', 'O faturamento precisa ser maior que zero.'],
    ['0,00', 'O faturamento precisa ser maior que zero.'],
  ])('%s', (texto, erro) => {
    expect(validarReceita(texto)).toBe(erro);
  });
});
