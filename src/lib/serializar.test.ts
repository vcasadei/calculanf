import { Big, type BigDecimal } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { desserializar, serializar } from './serializar.ts';

describe('result transfer to and from the Web Worker', () => {
  it('keeps every BigDecimal exact, with its scale, through structured clone', () => {
    const r = { total: Big('2094.86'), anos: [{ ano: 2033, aliquota: Big('0.1050'), nada: null, ok: true }], texto: 'x', vazio: Big('0E-2') };
    const enviado = structuredClone(serializar(r));
    expect(enviado).toMatchObject({ total: { $decimal: '2094.86' } });
    const volta = desserializar(enviado) as typeof r;
    expect(volta.total.toPlainString()).toBe('2094.86');
    expect((volta.anos[0]?.aliquota as BigDecimal).toPlainString()).toBe('0.1050');
    expect(volta.vazio.scale()).toBe(2);
    expect(volta.anos[0]).toMatchObject({ ano: 2033, nada: null, ok: true });
    expect(volta.texto).toBe('x');
  });

  it('leaves objects that only look like the marker alone', () => {
    expect(desserializar({ $decimal: '1', outro: 2 })).toEqual({ $decimal: '1', outro: 2 });
    expect(desserializar({ $decimal: 1 })).toEqual({ $decimal: 1 });
  });
});
