import { Big } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { dadosOficiais } from '../comparativo/dados/index.ts';
import { faltando, NAO_SEI, perguntasVisiveis, type Respostas } from '../lib/simulador.ts';
import { perfilPorId, PERFIS } from './perfis.ts';
import { converterRespostasPme, perguntasPme } from './perguntas.ts';

const dados = dadosOficiais();
const perguntas = perguntasPme(() => [], dados);
const tech: Respostas = {
  perfil: 'tech', receita: '20.000,00', uf: 'SP', regimeAtual: 'simples', prolabore: '3.000,00', folha: '0', custos: '2.000,00',
  compras: '500,00', iss: '2', clientes: 'empresas', regimeCliente: 'real',
};
const converter = (r: Respostas) => converterRespostasPme(perguntas, r, dados);

describe('profiles drive the questions (spec small-business-simulator)', () => {
  it('Doctor profile: activity, the health reduction and the fator R are preset and explained', () => {
    const p = perfilPorId('saude');
    expect(p).toMatchObject({ atividade: 'saude', fatorR: true, profissaoRegulamentada: true, issFixo: true });
    expect(p?.explicacao).toContain('60%');
    const ids = perguntasVisiveis(perguntas, { perfil: 'saude' }).map((q) => q.id);
    expect(ids).toContain('issFixo');
    expect(ids).not.toContain('meiPossivel');
    const e = converter({ ...tech, perfil: 'saude', issFixo: 'nao' }).entrada;
    expect(e?.atividade.id).toBe('saude');
    expect(e?.anexo).toBe('V');
  });

  it('every profile has an activity or asks for one, and a known annex', () => {
    for (const p of PERFIS) expect(['I', 'III', 'IV', 'V']).toContain(p.anexo);
    expect(perguntasVisiveis(perguntas, { perfil: 'mei' }).map((q) => q.id)).toContain('atividadeMei');
  });

  it('regulated professions pick their annex: law firms in Annex IV without the fator R', () => {
    const e = converter({ ...tech, perfil: 'profissoes', profissao: 'advocacia', issFixo: 'nao' }).entrada;
    expect([e?.anexo, e?.fatorR]).toEqual(['IV', false]);
    expect(converter({ ...tech, perfil: 'profissoes', issFixo: 'nao' }).entrada).toBeNull();
  });
});

describe('the owner’s pay in the assistant (spec owner-income)', () => {
  it('Visitor who never heard of pró-labore: the help says what it is and how it differs from profit', () => {
    const ajuda = perguntas.find((q) => q.id === 'prolabore')?.ajuda ?? '';
    expect(ajuda).toContain('salário do dono');
    expect(ajuda).toContain('INSS e imposto de renda');
    expect(ajuda).toContain('lucro');
  });

  it('"Não sei" on current pró-labore: assumes the minimum wage and says so', () => {
    const c = converter({ ...tech, prolabore: NAO_SEI });
    expect(c.entrada?.prolaboreAtual).toBeNull();
    expect(c.suposicoes).toContain('Pró-labore atual suposto: um salário mínimo.');
  });
});

describe('conversion of the answers', () => {
  it('a tech PJ: Annex V with the fator R, everything typed', () => {
    const e = converter(tech).entrada;
    expect(e).toMatchObject({ anexo: 'V', fatorR: true, podeMei: false, opcaoAtual: 'simples-dentro', clientes: 'empresas', regimeCliente: 'real', municipio: 3550308 });
    expect([e?.receitaMes, e?.prolaboreAtual, e?.custosMes, e?.comprasMes, e?.aliquotaIss, e?.parteEmpresas].map((v) => v?.toPlainString())).toEqual(['20000.00', '3000.00', '2000.00', '500.00', '0.02', '1']);
  });

  it('waits for the required answers', () => {
    expect(faltando(perguntas, {})).toContain('perfil');
    expect(converter({ ...tech, receita: '' }).entrada).toBeNull();
    expect(converter({ ...tech, receita: '0' }).entrada).toBeNull();
    expect(converter({ ...tech, custos: '' }).entrada).toBeNull();
    expect(converter({ ...tech, clientes: '' }).entrada).toBeNull();
    expect(converter({ ...tech, regimeAtual: '' }).entrada).toBeNull();
    expect(converter({ ...tech, rbt12: 'abc' }).entrada).toBeNull();
    expect(converter({ ...tech, cbsRef: 'x' }).entrada).toBeNull();
  });

  it('"Não sei" on costs, purchases, ISS and the customers’ regime: zero, 5% and Lucro Presumido, all said', () => {
    const c = converter({ ...tech, custos: NAO_SEI, compras: NAO_SEI, iss: NAO_SEI, regimeCliente: NAO_SEI, regimeAtual: NAO_SEI });
    expect(c.entrada?.custosMes.toPlainString()).toBe('0');
    expect(c.entrada?.aliquotaIss).toBeNull();
    expect(c.entrada?.regimeCliente).toBeNull();
    expect(c.entrada?.opcaoAtual).toBeNull();
    expect(c.suposicoes).toHaveLength(5);
  });

  it('MEI: no pró-labore questions; MEI allowed only when the visitor says so', () => {
    const mei = { perfil: 'mei', atividadeMei: 'mercadorias-geral', meiPossivel: 'sim', receita: '6.000,00', uf: 'MG', regimeAtual: 'mei', custos: '1.000,00', compras: '0', clientes: 'consumidores' };
    expect(perguntasVisiveis(perguntas, mei).map((q) => q.id)).not.toContain('prolabore');
    const e = converter(mei).entrada;
    expect([e?.podeMei, e?.anexo, e?.opcaoAtual]).toEqual([true, 'I', 'mei']);
    expect(e?.aliquotaIcms).toBeNull();
    expect(converter({ ...mei, meiPossivel: NAO_SEI }).entrada?.podeMei).toBe(false);
    expect(converter({ ...mei, meiPossivel: '' }).entrada).toBeNull();
  });

  it('fixed ISS: professionals × the yearly amount ÷ 12', () => {
    const e = converter({ ...tech, perfil: 'saude', issFixo: 'sim', profissionais: '2', issFixoValor: '579,24' }).entrada;
    expect(e?.issFixoMensal?.toPlainString()).toBe('96.54');
    expect(e?.aliquotaIss).toBeNull();
    expect(converter({ ...tech, perfil: 'saude', issFixo: 'sim', profissionais: '2' }).entrada).toBeNull();
    expect(converter({ ...tech, perfil: 'saude', issFixo: NAO_SEI }).suposicoes).toContain('Suposto: ISS pela alíquota, sem o regime fixo.');
  });

  it('edited reference rates and the 12-month revenue', () => {
    const e = converter({ ...tech, cbsRef: '11', rbt12: '300.000,00', dependentes: '2' }).entrada;
    expect(e?.aliquotasEditadas?.[2033]?.cbs?.compareTo(Big(11))).toBe(0);
    expect(e?.rbt12?.toPlainString()).toBe('300000.00');
    expect(e?.dependentes).toBe(2);
  });
});
