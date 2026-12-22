import { Big } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { centavos, DadosInvalidosError, validarDados, valorEm, valorObrigatorio } from './dados.ts';
import { dadosBrutosExemplo, dadosExemplo } from './exemplo.fixture.ts';

type Bruto = Record<string, unknown>;
const at = (o: unknown, ...keys: (string | number)[]): Bruto => keys.reduce<unknown>((acc, k) => (acc as Bruto)[k], o) as Bruto;

function invalido(mudar: (b: Bruto) => void): string {
  const b = dadosBrutosExemplo();
  mudar(b);
  try {
    validarDados(b);
  } catch (e) {
    expect(e).toBeInstanceOf(DadosInvalidosError);
    return (e as Error).message;
  }
  throw new Error('validarDados aceitou dados inválidos');
}

describe('validarDados', () => {
  it('reads the example data into BigDecimal values', () => {
    const d = dadosExemplo();
    expect(d.versao).toBe('exemplo-1');
    expect(d.legado.cofinsNaoCumulativo[0]?.valor.toPlainString()).toBe('0.076');
    expect(d.transicao).toHaveLength(8);
    expect(d.simples.anexos.map((a) => a.nome)).toEqual(['III', 'V']);
  });

  it('rejects a value without a source link', () => {
    expect(invalido((b) => { at(b, 'legado', 'pisCumulativo', 0, 'fonte').url = ''; })).toContain('legado.pisCumulativo[0].fonte.url');
    expect(invalido((b) => { at(b, 'legado', 'pisCumulativo', 0, 'fonte').url = 'http://inseguro'; })).toContain('link https');
  });

  it('rejects overlapping validity periods', () => {
    expect(invalido((b) => { at(b, 'icms', 'MG', 1).inicio = '2025-06-01'; })).toContain('se sobrepõem');
    expect(invalido((b) => { at(b, 'icms', 'MG', 0).fim = null; })).toContain('se sobrepõem');
  });

  it('rejects a missing or repeated year of the transition', () => {
    expect(invalido((b) => { (b.transicao as unknown[]).pop(); })).toContain('2033');
    expect(invalido((b) => { at(b, 'transicao', 1).ano = 2026; })).toContain('2026');
  });

  it('rejects an estimate without publisher and date', () => {
    expect(invalido((b) => { delete at(b, 'transicao', 1, 'cbs', 'fonte').publicador; })).toContain('publicador e data');
  });

  it('rejects malformed values', () => {
    expect(invalido((b) => { at(b, 'legado', 'pisCumulativo', 0).valor = '0,65'; })).toContain('não é um número decimal');
    expect(invalido((b) => { at(b, 'legado', 'pisCumulativo', 0).valor = 0.0065; })).toContain('texto não vazio');
    expect(invalido((b) => { at(b, 'legado', 'pisCumulativo', 0).inicio = '01/01/2000'; })).toContain('AAAA-MM-DD');
    expect(invalido((b) => { at(b, 'legado', 'pisCumulativo', 0).fim = '1999-01-01'; })).toContain('antes do início');
    expect(invalido((b) => { at(b, 'legado').pisCumulativo = []; })).toContain('vazia');
    expect(invalido((b) => { at(b, 'legado').pisCumulativo = {}; })).toContain('esperada uma lista');
    expect(invalido((b) => { b.legado = null; })).toContain('esperado um objeto');
    expect(invalido((b) => { at(b, 'transicao', 0).pisCofins = 'sim'; })).toContain('true ou false');
    expect(invalido((b) => { at(b, 'transicao', 0).ano = '2026'; })).toContain('ano inteiro');
    expect(invalido((b) => { at(b, 'transicao', 1, 'cbs').tipo = 'chute'; })).toContain('lei, teste, estimativa ou referencia');
    expect(invalido((b) => { at(b, 'transicao', 1, 'cbs', 'fonte').data = 'ontem'; })).toContain('AAAA-MM-DD');
    expect(invalido((b) => { at(b, 'icms').sp = at(b, 'icms').SP; })).toContain('sigla da UF');
  });

  it('rejects a Simples split that does not add up to 1, unknown annexes and unsorted brackets', () => {
    expect(invalido((b) => { at(b, 'simples', 'anexos', 0, 'versoes', 0, 'faixas', 0, 'percentuais').IRPJ = '0.05'; })).toContain('soma 1.0100');
    expect(invalido((b) => { at(b, 'simples', 'anexos', 0).nome = 'VI'; })).toContain('anexo desconhecido');
    expect(invalido((b) => { at(b, 'simples', 'anexos', 1).nome = 'III'; })).toContain('aparece duas vezes');
    expect(invalido((b) => { at(b, 'simples', 'anexos', 0, 'versoes', 0, 'faixas', 1).ate = '100'; })).toContain('ordem crescente');
    expect(invalido((b) => { at(b, 'simples', 'anexos', 0, 'versoes', 0).faixas = []; })).toContain('não tem faixas');
    expect(invalido((b) => { at(b, 'simples', 'anexos', 0).versoes = []; })).toContain('não tem tabelas');
  });

  it('rejects overlapping annex tables and a malformed ISS cap', () => {
    const fonte = { norma: 'LC de exemplo', artigo: 'art. 1º', url: 'https://exemplo.test/lc' };
    expect(invalido((b) => {
      const versoes = at(b, 'simples', 'anexos', 0).versoes as Bruto[];
      versoes.push({ ...versoes[0], inicio: '2027-01-01', fim: null, fonte });
    })).toContain('se sobrepõem');
    const comTeto = (percentuais: Record<string, string>) => (b: Bruto) => {
      at(b, 'simples', 'anexos', 0, 'versoes', 0, 'faixas', 1).tetoIss = { limiteEfetiva: '0.1492537', teto: '0.05', percentuais };
    };
    const certo = { IRPJ: '0.0602', CSLL: '0.0526', COFINS: '0.1928', PIS: '0.0418', CPP: '0.6526' };
    const b = dadosBrutosExemplo();
    comTeto(certo)(b);
    expect(validarDados(b).simples.anexos[0]?.versoes[0]?.faixas[1]?.tetoIss?.teto.toPlainString()).toBe('0.05');
    expect(invalido(comTeto({ ...certo, CPP: '0.65' }))).toContain('longe de 1');
    expect(invalido(comTeto({ ...certo, CPP: '0.6524', IBS: '0.0002' }))).toContain('mesmos tributos');
    expect(invalido(comTeto({ ...certo, ISS: '0' }))).toContain('mesmos tributos');
    expect(invalido((b2) => {
      comTeto(certo)(b2);
      const f = at(b2, 'simples', 'anexos', 0, 'versoes', 0, 'faixas', 1);
      f.percentuais = { IRPJ: '0.04', CSLL: '0.035', COFINS: '0.1282', PIS: '0.0278', CPP: '0.769' };
    })).toContain('ISS na faixa');
  });
});

describe('valorEm and valorObrigatorio', () => {
  const mg = dadosExemplo().icms.MG ?? [];

  it('picks the value valid on the date', () => {
    expect(valorEm(mg, '2025-12-31')?.valor.toPlainString()).toBe('0.18');
    expect(valorEm(mg, '2026-01-01')?.valor.toPlainString()).toBe('0.19');
    expect(valorEm(mg, '1999-12-31')).toBeNull();
  });

  it('repeats the latest value for a future year and says so (owner decision P3)', () => {
    expect(valorObrigatorio(mg, '2026-07-01', 'ICMS MG')).toMatchObject({ repetido: false });
    const futuro = valorObrigatorio(mg, '2029-07-01', 'ICMS MG');
    expect(futuro.repetido).toBe(true);
    expect(futuro.valor.valor.toPlainString()).toBe('0.19');
    expect(() => valorObrigatorio(mg, '1990-01-01', 'ICMS MG')).toThrow(RangeError);
  });
});

describe('centavos', () => {
  it('rounds half to even', () => {
    expect(centavos(Big('2420.775')).toPlainString()).toBe('2420.78');
    expect(centavos(Big('2420.765')).toPlainString()).toBe('2420.76');
  });
});
