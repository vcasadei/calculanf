import { describe, expect, it } from 'vitest';
import { JsonInvalidoError, lerJson, NumeroJson } from './json.ts';

describe('lerJson', () => {
  it('keeps number literals exactly as written', () => {
    const v = lerJson('{"a": 100.00, "b": -0.5e+3, "c": [0, 12]}') as Record<string, unknown>;
    expect(v['a']).toEqual(new NumeroJson('100.00'));
    expect(String(v['b'])).toBe('-0.5e+3');
    expect(v['c']).toEqual([new NumeroJson('0'), new NumeroJson('12')]);
  });

  it('reads strings with escapes, literals and empty containers', () => {
    expect(lerJson(' "a\\"b\\\\c\\/\\b\\f\\n\\r\\t\\u00e7" ')).toBe('a"b\\c/\b\f\n\r\tç');
    expect(lerJson('[true, false, null, {}, []]')).toEqual([true, false, null, {}, []]);
  });

  it('keeps the last value of a duplicate key and accepts a key named like a prototype field', () => {
    const v = lerJson('{"a": 1, "a": 2, "__proto__": {"x": 1}}') as Record<string, unknown>;
    expect(v['a']).toEqual(new NumeroJson('2'));
    expect(Object.keys(v)).toEqual(['a', '__proto__']);
    expect(({} as Record<string, unknown>)['x']).toBeUndefined();
  });

  it.each([
    ['', 'Unexpected end-of-input'],
    ['{"a": }', "Unexpected character ('}' (code 125)): expected a value"],
    ['{"a": lixo}', "Unrecognized token 'lixo': was expecting (JSON String, Number, Array, Object or token 'null', 'true' or 'false')"],
    ['[\u0001]', 'Unexpected character ((CTRL-CHAR, code 1)): expected a value'],
    ['-', 'Invalid numeric value'],
    ['"abc', 'Unexpected end-of-input in string'],
    ['"\\u12G4"', 'Invalid unicode escape'],
    ['"\\x"', "Unrecognized character escape 'x'"],
    ['"a\nb"', 'Illegal unquoted character in string'],
    ['[1 2]', "Unexpected character ('2' (code 50)): was expecting comma to separate Array entries"],
    ['{a: 1}', "Unexpected character ('a' (code 97)): was expecting double-quote to start field name"],
    ['{"a" 1}', "Unexpected character ('1' (code 49)): was expecting a colon to separate field name and value"],
    ['{"a": 1 "b": 2}', "Unexpected character ('\"' (code 34)): was expecting comma to separate Object entries"],
    ['{} lixo', "Unrecognized token 'lixo'"],
    ['{} {}', 'Trailing token'],
    ['{} null', 'Trailing token'],
  ])('rejects %j', (texto, mensagem) => {
    expect(() => lerJson(texto)).toThrow(JsonInvalidoError);
    expect(() => lerJson(texto)).toThrow(mensagem);
  });

  it('reports the position of the problem', () => {
    try {
      lerJson('[1, ?]');
    } catch (e) {
      expect(e).toMatchObject({ name: 'JsonInvalidoError', posicao: 4 });
    }
  });
});
