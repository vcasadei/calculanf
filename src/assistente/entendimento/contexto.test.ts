import { describe, expect, it } from 'vitest';
import { tokenizar } from './texto.ts';
import { situarValores, type ValorSituado } from './contexto.ts';
import { lerValores } from './valores.ts';

const situar = (frase: string): ValorSituado[] =>
  situarValores(tokenizar(frase), lerValores(tokenizar(frase)));

const first = <T>(arr: readonly T[]): T => {
  const v = arr.at(0);
  if (v === undefined) throw new Error('Empty array');
  return v;
};

const get = <T>(arr: readonly T[], i: number): T => {
  const v = arr.at(i);
  if (v === undefined) throw new Error('Index ' + String(i) + ' out of bounds');
  return v;
};

describe('situarValores', () => {
  it('reads the period from words around the amount, and the short revenue words', () => {
    expect(first(situar('faturei 12000 no primeiro mes')).periodo).toBe('mes');
    expect(first(situar('vendas de 22500 em maio')).periodo).toBe('mes');
    expect(first(situar('a receita do ano atual deve bater 95 mil')).periodo).toBe('ano');
    expect(first(situar('vendi 300 mil nos doze meses')).periodo).toBe('doze-meses');
    expect(first(situar('tenho 7 milhoes de fat')).medida).toBe('receita');
    expect(first(situar('tenho 7 milhoes de fat')).periodo).toBeNull();
  });

  it('faturo 20 mil por mês → receita, mes, não herdado', () => {
    const resultados = situar('faturo 20 mil por mês');
    expect(resultados).toHaveLength(1);
    const r = first(resultados);
    expect(r.medida).toBe('receita');
    expect(r.periodo).toBe('mes');
    expect(r.periodoHerdado).toBe(false);
    expect(r.gatilho).not.toBeNull();
    if (r.gatilho) {
      expect('faturo 20 mil por mês'.slice(r.gatilho.inicio, r.gatilho.fim)).toBe('faturo');
    }
  });

  it('vendo 300 mil por mês, é melhor Presumido ou Real? → receita, mes', () => {
    const resultados = situar('vendo 300 mil por mês, é melhor Presumido ou Real?');
    expect(resultados).toHaveLength(1);
    const r = first(resultados);
    expect(r.medida).toBe('receita');
    expect(r.periodo).toBe('mes');
  });

  it('faturo 20 mil → receita, periodo null', () => {
    const resultados = situar('faturo 20 mil');
    expect(resultados).toHaveLength(1);
    const r = first(resultados);
    expect(r.medida).toBe('receita');
    expect(r.periodo).toBeNull();
  });

  it('fatura 12 milhões por ano, lucro de 1,5 milhão e compras de 6 milhões → receita/ano; lucro/ano herdado; compras/ano herdado', () => {
    const resultados = situar('fatura 12 milhões por ano, lucro de 1,5 milhão e compras de 6 milhões');
    expect(resultados).toHaveLength(3);
    // 12 milhões
    expect(get(resultados, 0).medida).toBe('receita');
    expect(get(resultados, 0).periodo).toBe('ano');
    expect(get(resultados, 0).periodoHerdado).toBe(false);
    // 1,5 milhão
    expect(get(resultados, 1).medida).toBe('lucro');
    expect(get(resultados, 1).periodo).toBe('ano');
    expect(get(resultados, 1).periodoHerdado).toBe(true);
    // 6 milhões
    expect(get(resultados, 2).medida).toBe('compras');
    expect(get(resultados, 2).periodo).toBe('ano');
    expect(get(resultados, 2).periodoHerdado).toBe(true);
  });

  it('tiro 8 mil de pró-labore e a empresa fatura 30 mil por mês → prolabore/mes herdado; receita/mes', () => {
    const resultados = situar('tiro 8 mil de pró-labore e a empresa fatura 30 mil por mês');
    expect(resultados).toHaveLength(2);
    // 8 mil
    expect(get(resultados, 0).medida).toBe('prolabore');
    expect(get(resultados, 0).periodo).toBe('mes');
    // 30 mil
    expect(get(resultados, 1).medida).toBe('receita');
    expect(get(resultados, 1).periodo).toBe('mes');
  });

  it('compro 45 mil de mercadoria e pago 12 mil de salários → compras; folha (gatilho depois: salarios)', () => {
    const resultados = situar('compro 45 mil de mercadoria e pago 12 mil de salários');
    expect(resultados).toHaveLength(2);
    // 45 mil
    expect(get(resultados, 0).medida).toBe('compras');
    // 12 mil
    expect(get(resultados, 1).medida).toBe('folha');
    const r1 = get(resultados, 1);
    expect(r1.gatilho).not.toBeNull();
    if (r1.gatilho) {
      expect('compro 45 mil de mercadoria e pago 12 mil de salários'
        .slice(r1.gatilho.inicio, r1.gatilho.fim)).toBe('salários');
    }
  });

  it('faturamento de 8 milhões por ano e margem de 30% → receita/ano; percentual margem, periodo null', () => {
    const resultados = situar('faturamento de 8 milhões por ano e margem de 30%');
    expect(resultados).toHaveLength(2);
    // 8 milhões
    expect(get(resultados, 0).medida).toBe('receita');
    expect(get(resultados, 0).periodo).toBe('ano');
    // 30%
    expect(get(resultados, 1).tipo).toBe('percentual');
    expect(get(resultados, 1).medida).toBe('margem');
    expect(get(resultados, 1).periodo).toBeNull();
  });

  it('temos prejuízo de 500 mil do ano passado e faturamos 6 milhões no ano → prejuizo, periodo null; receita/ano', () => {
    const resultados = situar('temos prejuizo de 500 mil do ano passado e faturamos 6 milhões no ano');
    expect(resultados).toHaveLength(2);
    // 500 mil
    expect(get(resultados, 0).medida).toBe('prejuizo');
    expect(get(resultados, 0).periodo).toBeNull();
    // 6 milhões
    expect(get(resultados, 1).medida).toBe('receita');
    expect(get(resultados, 1).periodo).toBe('ano');
  });

  it('faturo 20 mil por mês, uns 500 mil por ano → 20000 receita/mes; 500000 medida null, ano', () => {
    const resultados = situar('faturo 20 mil por mês, uns 500 mil por ano');
    expect(resultados).toHaveLength(2);
    // 20000
    expect(get(resultados, 0).medida).toBe('receita');
    expect(get(resultados, 0).periodo).toBe('mes');
    // 500000
    expect(get(resultados, 1).medida).toBeNull();
    expect(get(resultados, 1).periodo).toBe('ano');
  });

  it('faturei 600 mil nos últimos 12 meses → receita, doze-meses', () => {
    const resultados = situar('faturei 600 mil nos últimos 12 meses');
    expect(resultados).toHaveLength(1);
    const r = first(resultados);
    expect(r.medida).toBe('receita');
    expect(r.periodo).toBe('doze-meses');
  });

  it('ganho 10 mil → medida null, periodo null', () => {
    const resultados = situar('ganho 10 mil');
    expect(resultados).toHaveLength(1);
    const r = first(resultados);
    expect(r.medida).toBeNull();
    expect(r.periodo).toBeNull();
  });

  it('o gatilho: em faturo 20 mil por mês o gatilho aponta faturo (slice = faturo)', () => {
    const resultados = situar('faturo 20 mil por mês');
    expect(resultados).toHaveLength(1);
    const r = first(resultados);
    expect(r.gatilho).not.toBeNull();
    if (r.gatilho) {
      expect('faturo 20 mil por mês'.slice(r.gatilho.inicio, r.gatilho.fim)).toBe('faturo');
    }
  });

  it('pro labore 8 mil → prolabore, periodo null (gatilho = pro labore)', () => {
    const resultados = situar('pro labore 8 mil');
    expect(resultados).toHaveLength(1);
    const r = first(resultados);
    expect(r.medida).toBe('prolabore');
    expect(r.periodo).toBeNull();
    if (r.gatilho) {
      expect('pro labore 8 mil'.slice(r.gatilho.inicio, r.gatilho.fim)).toBe('pro labore');
    }
  });

  it('faturo 200 mil últimos 12 meses → receita, doze-meses, não herdado', () => {
    const resultados = situar('faturo 200 mil ultimos 12 meses');
    expect(resultados).toHaveLength(1);
    const r = first(resultados);
    expect(r.medida).toBe('receita');
    expect(r.periodo).toBe('doze-meses');
    expect(r.periodoHerdado).toBe(false);
  });

  it('faturo 200 mil em 12 meses → receita, doze-meses, não herdado', () => {
    const resultados = situar('faturo 200 mil em 12 meses');
    expect(resultados).toHaveLength(1);
    const r = first(resultados);
    expect(r.medida).toBe('receita');
    expect(r.periodo).toBe('doze-meses');
    expect(r.periodoHerdado).toBe(false);
  });

  it('faturo 200 mil ultimos doze meses → receita, doze-meses (ramo doze)', () => {
    const resultados = situar('faturo 200 mil ultimos doze meses');
    expect(resultados).toHaveLength(1);
    const r = first(resultados);
    expect(r.medida).toBe('receita');
    expect(r.periodo).toBe('doze-meses');
    expect(r.periodoHerdado).toBe(false);
  });

  it('faturo 200 mil em doze meses → receita, doze-meses (ramo doze)', () => {
    const resultados = situar('faturo 200 mil em doze meses');
    expect(resultados).toHaveLength(1);
    const r = first(resultados);
    expect(r.medida).toBe('receita');
    expect(r.periodo).toBe('doze-meses');
    expect(r.periodoHerdado).toBe(false);
  });

  it('gasto 5 mil mensal → custos, mes', () => {
    const resultados = situar('gasto 5 mil mensal');
    expect(resultados).toHaveLength(1);
    const r = first(resultados);
    expect(r.medida).toBe('custos');
    expect(r.periodo).toBe('mes');
    expect(r.periodoHerdado).toBe(false);
  });

  it('custo de 10k / mes → custos, mes', () => {
    const resultados = situar('custo de 10k / mes');
    expect(resultados).toHaveLength(1);
    const r = first(resultados);
    expect(r.medida).toBe('custos');
    expect(r.periodo).toBe('mes');
    expect(r.periodoHerdado).toBe(false);
  });

  it('gasto 5 mil ao mes → custos, mes (ramo ao mes)', () => {
    const resultados = situar('gasto 5 mil ao mes');
    expect(resultados).toHaveLength(1);
    const r = first(resultados);
    expect(r.medida).toBe('custos');
    expect(r.periodo).toBe('mes');
    expect(r.periodoHerdado).toBe(false);
  });

  it('fatura 100 mil ao ano → receita, ano (ramo ao ano)', () => {
    const resultados = situar('fatura 100 mil ao ano');
    expect(resultados).toHaveLength(1);
    const r = first(resultados);
    expect(r.medida).toBe('receita');
    expect(r.periodo).toBe('ano');
    expect(r.periodoHerdado).toBe(false);
  });

  it('gasto 5k / ano → custos, ano (ramo /ano)', () => {
    const resultados = situar('gasto 5k / ano');
    expect(resultados).toHaveLength(1);
    const r = first(resultados);
    expect(r.medida).toBe('custos');
    expect(r.periodo).toBe('ano');
    expect(r.periodoHerdado).toBe(false);
  });

  it('200 mil faturo → receita, periodo null (gatilho depois do valor)', () => {
    const resultados = situar('200 mil faturo');
    expect(resultados).toHaveLength(1);
    const r = first(resultados);
    expect(r.medida).toBe('receita');
    expect(r.periodo).toBeNull();
  });

  it('margem de lucro 30% → percentual, margem', () => {
    const resultados = situar('margem de lucro 30%');
    expect(resultados).toHaveLength(1);
    const r = first(resultados);
    expect(r.medida).toBe('margem');
  });
});

describe('situarValores: each amount its own period', () => {
  const situar = (frase: string) => {
    const t = tokenizar(frase);
    return situarValores(t, lerValores(t)).map((v) => [v.valor.toString(), v.periodo]);
  };

  it('the period after an amount is its own', () => {
    expect(situar('faturo 20 mil por mês e 300 mil por ano')).toEqual([['20000', 'mes'], ['300000', 'ano']]);
  });

  it('a period written before the amount counts when none follows it', () => {
    expect(situar('por ano faturo 300 mil')).toEqual([['300000', 'ano']]);
  });
});
