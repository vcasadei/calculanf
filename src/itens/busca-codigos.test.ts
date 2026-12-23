import { describe, expect, it } from 'vitest';
import { buscarCodigos, LIMITE_RESULTADOS, NADA_ENCONTRADO, palavrasDaBusca } from './busca-codigos.ts';

const NBS = [
  { codigo: '109055000', descricao: 'Serviços de consultoria financeira' },
  { codigo: '110014000', descricao: 'Serviços de consultoria imobiliária' },
  { codigo: '113011000', descricao: 'Serviços de representação e consultoria jurídica criminal' },
  { codigo: '115022000', descricao: 'Serviços de desenvolvimento de software' },
];

describe('buscarCodigos (invoice-item-calculator: Code search)', () => {
  it('Search by description: "consultoria" finds the consulting NBS codes, in code order', () => {
    expect(buscarCodigos(NBS, 'consultoria').itens.map((c) => c.codigo)).toEqual(['109055000', '110014000', '113011000']);
  });

  it('ignores accents and case, and every word must match the start of a word', () => {
    expect(buscarCodigos(NBS, 'CONSULT imobiliaria').itens.map((c) => c.codigo)).toEqual(['110014000']);
    expect(buscarCodigos(NBS, 'juridica consultoria').itens.map((c) => c.codigo)).toEqual(['113011000']);
    expect(buscarCodigos(NBS, 'ultoria').itens).toEqual([]);
  });

  it('searches by code prefix, ignoring dots and dashes', () => {
    expect(buscarCodigos(NBS, '1.1').itens.map((c) => c.codigo)).toEqual(['110014000', '113011000', '115022000']);
    expect(buscarCodigos(NBS, '1150.22').itens.map((c) => c.codigo)).toEqual(['115022000']);
  });

  it('Nothing found: an empty result and the message that suggests fewer words', () => {
    expect(buscarCodigos(NBS, 'consultoria espacial')).toEqual({ itens: [], cortado: false });
    expect(NADA_ENCONTRADO).toContain('menos palavras');
  });

  it('lists the preferred codes first', () => {
    expect(buscarCodigos(NBS, 'consultoria', ['113011000']).itens.map((c) => c.codigo)).toEqual(['113011000', '109055000', '110014000']);
  });

  it('an empty query suggests only the preferred codes', () => {
    expect(buscarCodigos(NBS, '  ').itens).toEqual([]);
    expect(buscarCodigos(NBS, '', ['115022000', '999']).itens.map((c) => c.codigo)).toEqual(['115022000']);
  });

  it('caps the results and says so', () => {
    const muitos = Array.from({ length: LIMITE_RESULTADOS + 5 }, (_, i) => ({ codigo: String(1000 + i), descricao: 'Serviço' }));
    const r = buscarCodigos(muitos, 'servico');
    expect(r.itens).toHaveLength(LIMITE_RESULTADOS);
    expect(r.cortado).toBe(true);
  });

  it('returns nothing for a blank query', () => {
    expect(buscarCodigos(NBS, '   ')).toEqual({ itens: [], cortado: false });
  });

  it('splits words without accents', () => {
    expect(palavrasDaBusca('Serviços de Consultoria—Jurídica')).toEqual(['servicos', 'de', 'consultoria', 'juridica']);
  });
});
