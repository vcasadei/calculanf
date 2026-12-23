import { describe, expect, it } from 'vitest';
import { definirCampo, novaOperacao, adicionarItem, type ObjetoJson } from './estado.ts';
import { lerViolacoes, posicionarErros } from './erros.ts';

const doisItens = (): ObjetoJson => {
  let op = adicionarItem(novaOperacao('2027-03-01T10:00:00-03:00'));
  op = definirCampo(op, ['itens', 0, 'cClassTrib'], '000001');
  op = definirCampo(op, ['itens', 0, 'ncm'], '10063011');
  op = definirCampo(op, ['itens', 1, 'cClassTrib'], '200022');
  return definirCampo(op, ['itens', 1, 'cst'], '200');
};

describe('placing official errors (invoice-item-calculator: Item with an error)', () => {
  it('reads the field list of a validation error', () => {
    expect(lerViolacoes('Um ou mais campos são inválidos - [municipio: must not be null] [itens[1].baseCalculo: numeric value out of bounds (<13 digits>.<2 digits> expected)] ')).toEqual([
      { campo: 'municipio', mensagem: 'must not be null' },
      { campo: 'itens[1].baseCalculo', mensagem: 'numeric value out of bounds (<13 digits>.<2 digits> expected)' },
    ]);
    expect(lerViolacoes('JSON parse error: x')).toEqual([]);
  });

  it('puts item fields next to their item and the rest on the operation', () => {
    const r = posicionarErros(
      { title: 'Bad Request', detail: 'Um ou mais campos são inválidos - [itens[1].cClassTrib: size must be between 6 and 6] [itens[1]: x] [uf: size must be between 2 and 2] ' },
      doisItens(),
    );
    expect(r.titulo).toBe('Bad Request');
    expect(r.porItem.get(1)).toEqual([{ campo: 'cClassTrib', mensagem: 'size must be between 6 and 6' }, { campo: '', mensagem: 'x' }]);
    expect(r.operacao).toEqual([{ campo: 'uf', mensagem: 'size must be between 2 and 2' }]);
    expect(r.geral).toEqual([]);
  });

  it('puts a business error next to the one item whose code it quotes, with the message unchanged', () => {
    const detalhe = 'Dados da tributação regular devem ser informados para cClassTrib 200022 e CST 200';
    const r = posicionarErros({ title: 'Grupo de tributação regular não informado', detail: detalhe }, doisItens());
    expect(r.porItem.get(1)).toEqual([{ campo: '', mensagem: detalhe }]);
    expect(r.geral).toEqual([]);
  });

  it('keeps a business error general when it quotes no item, or more than one', () => {
    expect(posicionarErros({ title: 't', detail: 'A base de cálculo calculada a partir dos componentes é negativa' }, doisItens()).geral).toHaveLength(1);
    const ambos = definirCampo(doisItens(), ['itens', 1, 'cClassTrib'], '000001');
    expect(posicionarErros({ title: 't', detail: 'Problema com cClassTrib 000001' }, ambos).geral).toEqual(['Problema com cClassTrib 000001']);
  });

  it('has a title even when the body has none', () => {
    expect(posicionarErros({}, doisItens())).toEqual({ titulo: 'Erro no cálculo', porItem: new Map(), operacao: [], geral: [''] });
  });
});
