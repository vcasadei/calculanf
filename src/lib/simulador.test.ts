import { describe, expect, it } from 'vitest';
import {
  codificarRespostas, decodificarRespostas, faltando, lerDinheiro, obrigatoria, lerPercentual, NAO_SEI, opcoesDe, perguntasVisiveis, validar, type Pergunta,
} from './simulador.ts';

const perguntas: Pergunta[] = [
  { id: 'tipo', rotulo: 'Tipo', ajuda: '', tipo: 'escolha', opcoes: [{ valor: 'a', rotulo: 'A' }, { valor: 'b', rotulo: 'B' }] },
  { id: 'valor', rotulo: 'Valor', ajuda: '', tipo: 'dinheiro' },
  { id: 'iss', rotulo: 'ISS', ajuda: '', tipo: 'percentual', visivel: (r) => r.tipo === 'b' },
  { id: 'obs', rotulo: 'Obs', ajuda: '', tipo: 'escolha', opcional: true, opcoes: (r) => [{ valor: r.tipo ?? 'x', rotulo: 'X' }] },
];

describe('answer store rules (spec guided-input)', () => {
  it('User switches input modes mid-calculation: both modes read the same answers and ask the next missing one', () => {
    expect(faltando(perguntas, {})).toEqual(['tipo', 'valor']);
    expect(faltando(perguntas, { tipo: 'b' })).toEqual(['valor', 'iss']);
    expect(faltando(perguntas, { tipo: 'b', valor: '10,00', iss: NAO_SEI })).toEqual([]);
    expect(perguntasVisiveis(perguntas, { tipo: 'a' }).map((p) => p.id)).toEqual(['tipo', 'valor', 'obs']);
  });

  it('options may depend on other answers', () => {
    expect(opcoesDe(perguntas[3] as Pergunta, { tipo: 'a' })).toEqual([{ valor: 'a', rotulo: 'X' }]);
    expect(opcoesDe(perguntas[1] as Pergunta, {})).toEqual([]);
  });

  it('reads Brazilian amounts and percentages', () => {
    expect(lerDinheiro('10.000,50')).toBe('10000.50');
    expect(lerDinheiro('R$ 1.234')).toBe('1234');
    expect(lerDinheiro('10000,5')).toBe('10000.5');
    expect(lerDinheiro('10,000.50')).toBeNull();
    expect(lerDinheiro('abc')).toBeNull();
    expect(lerPercentual('2,5')).toBe('2.5');
    expect(lerPercentual('5 %')).toBe('5');
    expect(lerPercentual('-1')).toBeNull();
  });

  it('validates answers, accepting "Não sei" and empty', () => {
    const [tipo, valor, iss] = perguntas as [Pergunta, Pergunta, Pergunta];
    expect(validar(valor, 'dez', {})).toContain('reais');
    expect(validar(valor, '10,00', {})).toBeNull();
    expect(validar(iss, '2,x', {})).toContain('percentual');
    expect(validar(iss, NAO_SEI, {})).toBeNull();
    expect(validar(tipo, 'z', {})).toContain('Escolha');
    expect(validar(tipo, 'a', {})).toBeNull();
    expect(validar(tipo, '', {})).toBeNull();
  });

  it('share link: answers in the fragment, unknown keys ignored', () => {
    const f = codificarRespostas({ tipo: 'b', valor: '10.000,00', iss: '', x: '1' });
    expect(f).toBe('tipo=b&valor=10.000%2C00&x=1');
    expect(decodificarRespostas(`#${f}`, perguntas)).toEqual({ tipo: 'b', valor: '10.000,00' });
  });
});

describe('obrigatoria', () => {
  const base: Pergunta = { id: 'x', rotulo: 'X', tipo: 'dinheiro', ajuda: '' };
  it('a question is required unless it says it is optional, now or for these answers', () => {
    expect(obrigatoria(base, {})).toBe(true);
    expect(obrigatoria({ ...base, opcional: true }, {})).toBe(false);
    expect(obrigatoria({ ...base, opcional: (r) => r.uf === 'SP' }, { uf: 'SP' })).toBe(false);
    expect(obrigatoria({ ...base, opcional: (r) => r.uf === 'SP' }, { uf: 'RJ' })).toBe(true);
  });
});
