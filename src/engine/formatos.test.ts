import { Big } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import {
  moedaMemoria,
  percentualMemoria,
  SerializacaoError,
  tCST,
  tcClassTrib,
  tDec0302_04,
  tDec1104OpRTC,
  tDec1302,
  uTrib,
} from './formatos.ts';

describe('layout serializers', () => {
  it('format non-negative values and pass null through', () => {
    expect(tDec1302(Big('247.3'))).toBe('247.30');
    expect(tDec0302_04(Big('8.4000'))).toBe('8.40');
    expect(tDec1104OpRTC(Big('1'))).toBe('1');
    expect(tDec1302(null)).toBeNull();
    expect(tDec0302_04(null)).toBeNull();
    expect(tDec1104OpRTC(null)).toBeNull();
  });

  it('reject negative values with upstream messages', () => {
    expect(() => tDec1302(Big('-1'))).toThrow('Números negativos não são permitidos para TDec1302');
    expect(() => tDec0302_04(Big('-1'))).toThrow('Números negativos não são permitidos para TDec_0302_04');
    expect(() => tDec1104OpRTC(Big('-1'))).toThrow(SerializacaoError);
  });

  it('check code formats', () => {
    expect(tCST('000')).toBe('000');
    expect(tcClassTrib('000001')).toBe('000001');
    expect(uTrib('VN')).toBe('VN');
    expect(tCST(null)).toBeNull();
    expect(tcClassTrib(null)).toBeNull();
    expect(uTrib(null)).toBeNull();
    expect(() => tCST('00')).toThrow('TCST deve ser uma string de exatamente 3 dígitos numéricos');
    expect(() => tcClassTrib('00001A')).toThrow('TcClassTrib deve ser uma string de exatamente 6 dígitos numéricos');
    expect(() => uTrib('')).toThrow('uTrib deve ter entre 1 e 6 caracteres');
    expect(() => uTrib('1234567')).toThrow(SerializacaoError);
  });
});

describe('memória de cálculo numbers (pt-BR DecimalFormat)', () => {
  it('formats money like #,##0.00', () => {
    expect(moedaMemoria(Big('247.3'))).toBe('247,30');
    expect(moedaMemoria(Big('1234567.891'))).toBe('1.234.567,89');
    expect(moedaMemoria(Big('0.125'))).toBe('0,12');
    expect(moedaMemoria(Big('0.135'))).toBe('0,14');
    expect(moedaMemoria(null)).toBe('0,00');
  });

  it('formats percentages like #,##0.00##', () => {
    expect(percentualMemoria(Big('13'))).toBe('13,00');
    expect(percentualMemoria(Big('0.9000'))).toBe('0,90');
    expect(percentualMemoria(Big('0.208'))).toBe('0,208');
    expect(percentualMemoria(Big('12.34565'))).toBe('12,3456');
    expect(percentualMemoria(Big('1000'))).toBe('1.000,00');
    expect(percentualMemoria(null)).toBe('0,00');
  });

  it('keeps the minus sign of a negative value that rounds to zero, like Java', () => {
    expect(moedaMemoria(Big('-0.001'))).toBe('-0,00');
    expect(moedaMemoria(Big('-1234.5'))).toBe('-1.234,50');
  });
});
