import { describe, expect, it } from 'vitest';
import { lerJson } from './json.ts';
import { LeituraJsonError, lerOperacao, validarOperacao, valorImpostoSeletivoInformado, type ImpostoSeletivoInput } from './entrada.ts';

const PACOTE = 'br.gov.serpro.rtc.api.model.input.';
const ler = (texto: string) => lerOperacao(lerJson(texto));
const base = (extra: string) => `{"id": "1", "versao": "1", "municipio": 4314902, "itens": [{"numero": 1}]${extra}}`;

describe('lerOperacao (Jackson binding)', () => {
  it.each([
    ['true', `Cannot construct instance of \`${PACOTE}OperacaoInput\` (although at least one Creator exists): no boolean/Boolean-argument constructor/factory method to deserialize from Boolean value (true)`],
    ['1.5', `Cannot construct instance of \`${PACOTE}OperacaoInput\` (although at least one Creator exists): no double/Double-argument constructor/factory method to deserialize from Number value (1.5)`],
    ['3000000000', `Cannot construct instance of \`${PACOTE}OperacaoInput\` (although at least one Creator exists): no long/Long-argument constructor/factory method to deserialize from Number value (3000000000)`],
    ['99999999999999999999', `Cannot construct instance of \`${PACOTE}OperacaoInput\` (although at least one Creator exists): no BigInteger-argument constructor/factory method to deserialize from Number value (99999999999999999999)`],
    ['7', `Cannot construct instance of \`${PACOTE}OperacaoInput\` (although at least one Creator exists): no int/Int-argument constructor/factory method to deserialize from Number value (7)`],
  ])('rejects the root value %s like Jackson', (raiz, mensagem) => {
    expect(() => ler(raiz)).toThrow(LeituraJsonError);
    expect(() => ler(raiz)).toThrow(mensagem);
  });

  it.each([
    [', "versao": [1]', 'Cannot deserialize value of type `java.lang.String` from Array value (token `JsonToken.START_ARRAY`)'],
    [', "tpDoc": false', 'Cannot deserialize value of type `java.lang.Integer` from Boolean value (token `JsonToken.VALUE_FALSE`)'],
    [', "gCompraGov": {"tpEnteGov": true}', `Cannot deserialize value of type \`${PACOTE}calculadora.enumeration.TipoEnteGovernamental\` from String "": not one of the values accepted for Enum class: [1, 2, 3, 4, 5, 6]`],
    [', "dhFatoGerador": 20260101', "Campo 'dhFatoGerador' [20260101] inválido."],
    [', "dhFatoGerador": true', "Campo 'dhFatoGerador' [true] inválido."],
    [', "dhFatoGerador": {"a": 1}', `Campo 'dhFatoGerador' [{"a":{"texto":"1"}}] inválido.`],
    [', "dhFatoGerador": "2027-02-29T10:00:00Z"', "Campo 'dhFatoGerador' [2027-02-29T10:00:00Z] inválido."],
    [', "dhFatoGerador": "2026-06-01T24:00:00Z"', "Campo 'dhFatoGerador' [2026-06-01T24:00:00Z] inválido."],
    [', "dhFatoGerador": "2026-00-10T10:00:00Z"', "Campo 'dhFatoGerador' [2026-00-10T10:00:00Z] inválido."],
  ])('rejects %s', (extra, mensagem) => {
    // A later duplicate key wins, as in Jackson, so the extra field replaces the base one.
    expect(() => ler(base(extra))).toThrow(mensagem);
  });

  it('accepts a leap day and keeps the local date of the operation', () => {
    expect(ler(base(', "dhFatoGerador": "2028-02-29T23:30:00-03:00"')).dhFatoGerador).toBe('2028-02-29');
    expect(ler(base(', "dataHoraEmissao": "2026-06-01T01:00:00Z"')).dataHoraEmissao).toBe('2026-06-01');
  });
});

describe('validarOperacao', () => {
  it('reports values below the minimum', () => {
    const op = ler('{"id": "1", "versao": "1", "municipio": -1, "tpDoc": 0, "itens": [{"numero": 0}]}');
    const campos = validarOperacao(op).map((v) => `${v.campo}: ${v.mensagem}`);
    expect(campos).toContain('municipio: must be greater than or equal to 0');
    expect(campos).toContain('tpDoc: must be greater than or equal to 1');
    expect(campos).toContain('itens[0].numero: must be greater than or equal to 1');
  });
});

describe('valorImpostoSeletivoInformado', () => {
  it('reads an absent value as zero', () => {
    expect(valorImpostoSeletivoInformado({ impostoInformado: null } as ImpostoSeletivoInput).toPlainString()).toBe('0');
  });
});
