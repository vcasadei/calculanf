import { describe, expect, it } from 'vitest';
import { ETIQUETAS, lacunasCorpus, resumir, type LinhaCorpus } from './corpus-continha.ts';

describe('resumir', () => {
  it('keeps the receipt answers as the simulator stores them', () => {
    const linha = { id: 'receita', rotulo: 'R', valor: '20.000,00', texto: 'R$ 20.000,00', origem: '20 mil', conta: null, antes: null, erro: null };
    expect(resumir({ tipo: 'recibo', simulador: 'pme', motivo: null, linhas: [linha], naoUsados: [] })).toEqual({ tipo: 'recibo', simulador: 'pme', valores: { receita: '20.000,00' } });
  });

  it('keeps the question text, the product searched, or only the kind', () => {
    expect(resumir({ tipo: 'perguntar', pergunta: { texto: 'É por mês?', opcoes: [] } })).toEqual({ tipo: 'perguntar', pergunta: 'É por mês?' });
    expect(resumir({ tipo: 'itens', busca: 'notebook' })).toEqual({ tipo: 'itens', busca: 'notebook' });
    expect(resumir({ tipo: 'nao-entendi' })).toEqual({ tipo: 'nao-entendi' });
  });
});

describe('lacunasCorpus', () => {
  const recibo = (valores: Record<string, string>, simulador = 'pme'): LinhaCorpus['esperado'] => ({ tipo: 'recibo', simulador, valores });
  const completo: LinhaCorpus[] = [
    { frase: 'a', etiquetas: [...ETIQUETAS, 'perfil:tech', 'regime:mei'], esperado: recibo({ perfil: 'tech', regimeAtual: 'mei' }) },
    ...['mei', 'saude', 'profissoes', 'comercio', 'servicos'].map((p) => ({ frase: p, etiquetas: [], esperado: recibo({ perfil: p }) })),
    ...['simples', 'presumido'].map((g) => ({ frase: g, etiquetas: [], esperado: recibo({ regimeAtual: g }) })),
    { frase: 'real', etiquetas: [], esperado: recibo({ regime: 'real' }, 'comparativo') },
    { frase: 'e', etiquetas: [], esperado: recibo({}, 'empresa') },
    { frase: 'i', etiquetas: [], esperado: { tipo: 'itens', busca: 'x' } },
    { frase: 'b', etiquetas: [], esperado: { tipo: 'pergunta-base' } },
    { frase: 'n', etiquetas: [], esperado: { tipo: 'nao-entendi' } },
    { frase: 'p', etiquetas: [], esperado: { tipo: 'perguntar', pergunta: '?' } },
  ];

  it('finds nothing missing in a complete corpus', () => {
    expect(lacunasCorpus(completo)).toEqual([]);
  });

  it('names a tag with no sentence, an unknown tag and an outcome never reached', () => {
    const sem = completo.filter((l) => l.frase !== 'i' && l.frase !== 'a');
    sem.push({ frase: 'x', etiquetas: ['valor:romano'], esperado: { tipo: 'nao-entendi' } });
    const lacunas = lacunasCorpus(sem);
    expect(lacunas).toContain('etiqueta sem frase: calc:pme');
    expect(lacunas).toContain('etiqueta fora da lista: valor:romano');
    expect(lacunas).toContain('resultado sem frase: calculadora de itens');
    expect(lacunas).toContain('resultado sem frase: perfil tech');
  });
});
