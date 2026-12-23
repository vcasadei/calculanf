import { describe, expect, it } from 'vitest';
import { lerJson, NumeroJson } from '../engine/json.ts';
import {
  adicionarItem,
  copiar,
  definirCampo,
  duplicarItem,
  ID_PADRAO,
  itensDe,
  lerCampo,
  novaOperacao,
  paraTexto,
  removerItem,
  valorDigitado,
  VERSAO_PADRAO,
  type ObjetoJson,
} from './estado.ts';

const DATA = '2027-03-01T10:00:00-03:00';

describe('operation state (invoice-item-calculator: Operation with several items)', () => {
  it('starts with the required identifiers, the date and one item numbered 1', () => {
    const op = novaOperacao(DATA);
    expect(paraTexto(op)).toBe(`{"id":"${ID_PADRAO}","versao":"${VERSAO_PADRAO}","dhFatoGerador":"${DATA}","itens":[{"numero":1}]}`);
  });

  it('adds, duplicates and removes items, numbering new ones after the highest', () => {
    let op = novaOperacao(DATA);
    op = definirCampo(op, ['itens', 0, 'ncm'], '10063011');
    op = adicionarItem(op);
    op = duplicarItem(op, 0);
    expect(itensDe(op).map((i) => paraTexto(i))).toEqual(['{"numero":1,"ncm":"10063011"}', '{"numero":3,"ncm":"10063011"}', '{"numero":2}']);
    op = removerItem(op, 1);
    expect(itensDe(op).map((i) => lerCampo(i, ['numero']))).toEqual(['1', '2']);
    expect(itensDe(adicionarItem(op)).map((i) => lerCampo(i, ['numero']))).toEqual(['1', '2', '3']);
  });

  it('never changes the request it receives', () => {
    const op = novaOperacao(DATA);
    const antes = paraTexto(op);
    definirCampo(op, ['itens', 0, 'cst'], '000');
    adicionarItem(op);
    duplicarItem(op, 0);
    removerItem(op, 0);
    expect(paraTexto(op)).toBe(antes);
  });

  it('ignores a duplicate of an item that does not exist', () => {
    const op = novaOperacao(DATA);
    expect(paraTexto(duplicarItem(op, 5))).toBe(paraTexto(op));
  });

  it('creates nested objects, and removes a cleared field', () => {
    let op = definirCampo(novaOperacao(DATA), ['itens', 0, 'aliquotasNominais', 'cbs'], valorDigitado('8,8', 'numero'));
    expect(lerCampo(op, ['itens', 0, 'aliquotasNominais', 'cbs'])).toBe('8.8');
    op = definirCampo(op, ['itens', 0, 'aliquotasNominais', 'cbs'], null);
    expect(paraTexto(itensDe(op)[0] ?? {})).toBe('{"numero":1,"aliquotasNominais":{}}');
    op = definirCampo(op, ['gCompraGov', 'tpEnteGov'], valorDigitado('1', 'numero'));
    expect(lerCampo(op, ['gCompraGov', 'tpEnteGov'])).toBe('1');
  });

  it('creates a list on the way when the next key is a position, and clears a list entry to null', () => {
    const op = definirCampo({}, ['itens', 0, 'cst'], '000');
    expect(paraTexto(op)).toBe('{"itens":[{"cst":"000"}]}');
    expect(paraTexto(definirCampo(op, ['itens', 0], null))).toBe('{"itens":[null]}');
  });

  it('reads typed numbers in the Brazilian and the API form, and keeps anything else as text', () => {
    expect(valorDigitado('1.234,56', 'numero')).toEqual(new NumeroJson('1234.56'));
    expect(valorDigitado('200.00', 'numero')).toEqual(new NumeroJson('200.00'));
    expect(valorDigitado('-3', 'numero')).toEqual(new NumeroJson('-3'));
    expect(valorDigitado('abc', 'numero')).toBe('abc');
    expect(valorDigitado('  ', 'numero')).toBeNull();
    expect(valorDigitado(' KG ', 'texto')).toBe('KG');
  });

  it('keeps number literals exactly through copy and writing', () => {
    const op = lerJson('{"itens":[{"numero":1,"baseCalculo":100.00,"x":[true,null,1e3]}]}') as ObjetoJson;
    expect(paraTexto(copiar(op))).toBe('{"itens":[{"numero":1,"baseCalculo":100.00,"x":[true,null,1e3]}]}');
  });

  it('writes indented JSON for files', () => {
    expect(paraTexto({ a: [], b: {}, c: [new NumeroJson('1')] }, '  ')).toBe('{\n  "a": [],\n  "b": {},\n  "c": [\n    1\n  ]\n}');
  });

  it('reads absent, nested and non-scalar fields as empty', () => {
    const op = novaOperacao(DATA);
    expect(lerCampo(op, ['municipio'])).toBe('');
    expect(lerCampo(op, ['itens'])).toBe('');
    expect(lerCampo(op, ['id', 'x'])).toBe('');
    expect(itensDe({ itens: 'x' })).toEqual([]);
    expect(itensDe({ itens: [null, 1 as never, {}] })).toEqual([{}]);
  });
});
