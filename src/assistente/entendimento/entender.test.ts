import { Big } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { dadosOficiais } from '../../comparativo/dados/index.ts';
import { perguntasComparativo } from '../../comparativo/perguntas.ts';
import { perguntasEmpresa } from '../../empresa/perguntas.ts';
import { perguntasPme } from '../../pme/perguntas.ts';
import palavras from '../palavras.json' with { type: 'json' };
import { entender, type DadosEntender, type Entendimento } from './entender.ts';
import type { Municipio } from './lugares.ts';
import { montarRecibo, type LinhaRecibo } from './recibo.ts';

const M: Municipio[] = [
  [3106200, 'Belo Horizonte', 'MG'], [4205407, 'Florianópolis', 'SC'], [3550308, 'São Paulo', 'SP'],
  [2201507, 'Bom Jesus', 'PI'], [4302402, 'Bom Jesus', 'RS'], [4106902, 'Curitiba', 'PR'],
];
const opcoesMunicipio = (uf: string) => M.filter((m) => m[2] === uf).map((m) => ({ valor: String(m[0]), rotulo: m[1] }));
const oficiais = dadosOficiais();
const dados: DadosEntender = {
  palavras,
  municipios: M,
  limiteSimples: Big('4800000'),
  contexto: null,
  perguntasDe: (s) => (s === 'pme' ? perguntasPme(opcoesMunicipio, oficiais) : s === 'empresa' ? perguntasEmpresa(opcoesMunicipio, oficiais) : perguntasComparativo(opcoesMunicipio, oficiais)),
};

/** The receipt of a sentence, failing the test when Continha answers anything else. */
function recibo(frase: string, d: DadosEntender = dados): Extract<Entendimento, { tipo: 'recibo' }> {
  const r = entender(frase, d);
  if (r.tipo !== 'recibo') throw new Error(`esperava recibo, veio ${JSON.stringify(r)}`);
  return r;
}
const linha = (r: { linhas: LinhaRecibo[] }, id: string): LinhaRecibo | undefined => r.linhas.find((l) => l.id === id);

describe('entender: a question or a scenario', () => {
  it('scenario: A scenario', () => {
    const r = recibo('sou programador e faturo 15 mil por mês');
    expect(r.simulador).toBe('pme');
    expect(linha(r, 'perfil')?.valor).toBe('tech');
    expect(linha(r, 'receita')).toMatchObject({ valor: '15.000,00', origem: '15 mil', conta: null });
  });

  it('scenario: A question', () => {
    expect(entender('o que é fator R?', dados)).toEqual({ tipo: 'pergunta-base' });
    expect(entender('quando começa a reforma', dados)).toEqual({ tipo: 'pergunta-base' });
  });

  it('scenario: Nothing recognized', () => {
    expect(entender('tenho um negócio e quero pagar menos', dados)).toEqual({ tipo: 'nao-entendi' });
  });

  it('a product question opens the items calculator with the product', () => {
    expect(entender('quanto de imposto tem numa geladeira', dados)).toEqual({ tipo: 'itens', busca: 'geladeira' });
    expect(entender('faturo 10 mil, qual simulador?', { ...dados }, { simulador: 'itens' })).toEqual({ tipo: 'itens', busca: '' });
  });

  it('asks for the municipality list when the sentence may name a place', () => {
    expect(entender('sou dentista em Curitiba e faturo 30 mil por mês', { ...dados, municipios: null })).toEqual({ tipo: 'carregar-municipios' });
    expect(recibo('sou dentista e faturo 30 mil por mês', { ...dados, municipios: null }).simulador).toBe('pme');
  });
});

describe('entender: choosing the simulator', () => {
  it('above the Simples limit goes to the company simulator, with the reason', () => {
    const r = recibo('faturo 8 milhões por ano com minha loja');
    expect(r.simulador).toBe('empresa');
    expect(r.motivo).toContain('R$ 4.800.000,00');
  });

  it('two simulators that fit are asked, and the answer is kept', () => {
    const r = entender('em 2027 é melhor presumido ou real? faturo 100 mil por mês', dados);
    if (r.tipo !== 'perguntar') throw new Error(r.tipo);
    expect(r.pergunta.opcoes.map((o) => o.escolha.simulador)).toEqual(['empresa', 'comparativo']);
    const escolhida = r.pergunta.opcoes[1]?.escolha ?? {};
    const depois = entender('em 2027 é melhor presumido ou real? faturo 100 mil por mês', dados, escolhida);
    expect(depois.tipo === 'recibo' && depois.simulador).toBe('comparativo');
  });
});

describe('recibo: lines, conversions and the simulator rules', () => {
  it('scenario: Receipt lines', () => {
    const r = recibo('sou programador, faturo 15k por mês, moro em Floripa');
    expect(r.linhas.map((l) => [l.id, l.texto, l.origem])).toEqual([
      ['perfil', 'PJ de tecnologia (desenvolvimento, consultoria de TI, design)', 'programador'],
      ['receita', 'R$ 15.000,00', '15k'],
      ['uf', 'Santa Catarina', 'Floripa'],
      ['municipio', 'Florianópolis', 'Floripa'],
    ]);
  });

  it('scenario: Margin into profit', () => {
    const r = recibo('faturamento de 8 milhões por ano e margem de 30%');
    expect(linha(r, 'lucro')).toMatchObject({ valor: '2.400.000,00', origem: '30%', conta: '30% de R$ 8.000.000,00' });
  });

  it('a margin outside the company simulator is listed as not used', () => {
    const r = recibo('sou programador, faturo 20 mil por mês com margem de 30%');
    expect(linha(r, 'lucro')).toBeUndefined();
    expect(r.naoUsados.join(' ')).toContain('a margem só entra no simulador de empresas');
  });

  it('scenario: Monthly amount into a yearly field', () => {
    const r = recibo('vendo 300 mil por mês, é melhor Presumido ou Real?');
    expect(r.simulador).toBe('empresa');
    expect(linha(r, 'receita')).toMatchObject({ valor: '3.600.000,00', conta: '300 mil × 12' });
  });

  it('a yearly revenue fills the monthly field ÷ 12 and the last 12 months', () => {
    const r = recibo('sou dentista e faturo 600 mil por ano');
    expect(linha(r, 'receita')).toMatchObject({ valor: '50.000,00', conta: '600 mil ÷ 12' });
    expect(linha(r, 'rbt12')).toMatchObject({ valor: '600.000,00', conta: null });
  });

  it('scenario: Conflicting values', () => {
    const r = entender('faturo 20 mil por mês, uns 500 mil por ano', dados);
    if (r.tipo !== 'perguntar') throw new Error(r.tipo);
    expect(r.pergunta.opcoes.map((o) => o.rotulo)).toEqual(['20 mil (R$ 240.000,00 por ano)', '500 mil (R$ 500.000,00 por ano)']);
    const ficou = entender('faturo 20 mil por mês, uns 500 mil por ano', dados, r.pergunta.opcoes[1]?.escolha);
    expect(ficou.tipo === 'recibo' && linha(ficou, 'receita')?.valor).toBe('41.666,67');
  });

  it('each amount keeps its own period', () => {
    const r = entender('faturo 20 mil por mês e 300 mil por ano', dados);
    if (r.tipo !== 'perguntar') throw new Error(r.tipo);
    expect(r.pergunta.opcoes.map((o) => o.rotulo)).toEqual(['20 mil (R$ 240.000,00 por ano)', '300 mil (R$ 300.000,00 por ano)']);
  });

  it('scenario: Out of range (the value fills; the result of the simulator says only the Lucro Real applies)', () => {
    const r = recibo('faturo 90 milhões por ano, é melhor presumido ou real?');
    expect(linha(r, 'receita')).toMatchObject({ valor: '90.000.000,00', erro: null });
  });


  it('an amount with no period is asked, then used', () => {
    const r = entender('minha loja fatura 40 mil', dados);
    if (r.tipo !== 'perguntar') throw new Error(r.tipo);
    expect(r.pergunta.texto).toBe('“40 mil” é por mês ou por ano?');
    const depois = entender('minha loja fatura 40 mil', dados, r.pergunta.opcoes[0]?.escolha);
    expect(depois.tipo === 'recibo' && linha(depois, 'receita')?.valor).toBe('40.000,00');
  });

  it('an amount with no measure is asked when the sentence has none or several', () => {
    const r = entender('sou programador, 15 mil por mês', dados);
    if (r.tipo !== 'perguntar') throw new Error(r.tipo);
    expect(r.pergunta.texto).toBe('O que é “15 mil”?');
    const descartado = entender('sou programador, 15 mil por mês', dados, r.pergunta.opcoes[4]?.escolha);
    expect(descartado.tipo === 'recibo' && linha(descartado, 'receita')).toBeUndefined();
    const receita = entender('sou programador, 15 mil por mês', dados, r.pergunta.opcoes[0]?.escolha);
    expect(receita.tipo === 'recibo' && linha(receita, 'receita')?.valor).toBe('15.000,00');
  });

  it('an amount with no measure takes the only measure only when that was said before it', () => {
    const r = entender('ganho 22k por mes, prolabore 8k por mes', dados);
    expect(r.tipo === 'perguntar' && r.pergunta.texto).toBe('O que é “22k”?');
  });

  it('a homonym city is asked, and the chosen one fills state and city', () => {
    const r = entender('tenho uma loja em bom jesus e faturo 30 mil por mês', dados);
    if (r.tipo !== 'perguntar') throw new Error(r.tipo);
    expect(r.pergunta.texto).toBe('Qual Bom Jesus?');
    expect(r.pergunta.opcoes.map((o) => o.rotulo)).toEqual(['Bom Jesus (PI)', 'Bom Jesus (RS)']);
    const depois = entender('tenho uma loja em Bom Jesus e faturo 30 mil por mês', dados, r.pergunta.opcoes[1]?.escolha);
    if (depois.tipo !== 'recibo') throw new Error(depois.tipo);
    expect([linha(depois, 'uf')?.valor, linha(depois, 'municipio')?.valor]).toEqual(['RS', '4302402']);
  });

  it('an unrecognized place name is listed as not used', () => {
    const r = recibo('sou programador em Xpto e faturo 15 mil por mês');
    expect(r.naoUsados).toContain('não reconheci “Xpto” como município');
  });

  it('MEI with a kind of sale, a new company and the clients', () => {
    const mei = recibo('Sou MEI, vendo bolos, faturo 5 mil por mês');
    expect([linha(mei, 'perfil')?.valor, linha(mei, 'atividadeMei')?.valor]).toEqual(['mei', 'mercadorias-geral']);
    const nova = recibo('quero abrir uma loja virtual em SP, vou faturar 15 mil por mês');
    expect([linha(nova, 'regimeAtual')?.valor, linha(nova, 'uf')?.valor]).toEqual(['nova', 'SP']);
    const adv = recibo('advogada, faturo 25 mil por mês e só atendo empresas');
    expect([linha(adv, 'profissao')?.valor, linha(adv, 'clientes')?.valor]).toEqual(['advocacia', 'empresas']);
  });

  it('the comparison takes the activity, the regime and a new company in its own fields', () => {
    const r = recibo('em 2027 quanto vou pagar faturando 30 mil por mês com minha loja no Simples');
    expect(r.simulador).toBe('comparativo');
    expect([linha(r, 'atividade')?.valor, linha(r, 'valor')?.valor, linha(r, 'regime')?.valor]).toEqual(['mercadorias-geral', '30.000,00', 'simples']);
    const nova = recibo('vou abrir uma loja no Simples e em 2027 vou faturar 30 mil por mês');
    expect(linha(nova, 'empresaNova')?.valor).toBe('sim');
  });

  it('a measure the simulator has no field for is listed as not used', () => {
    const r = entender('em 2027 quanto pago faturando 30 mil por mês com pró-labore de 5 mil', dados, { simulador: 'comparativo' });
    if (r.tipo !== 'recibo') throw new Error(r.tipo);
    expect(r.naoUsados.some((n) => n.includes('pró-labore'))).toBe(true);
  });

  it('marks what the receipt changes on the page', () => {
    const contexto = { calculadora: 'pme', respostas: { receita: { rotulo: 'Quanto você fatura por mês?', texto: 'R$ 10.000,00' }, perfil: { rotulo: 'Perfil', texto: 'PJ de tecnologia (desenvolvimento, consultoria de TI, design)' } }, resultado: {} };
    const r = recibo('sou programador e faturo 15 mil por mês', { ...dados, contexto });
    expect(linha(r, 'receita')?.antes).toBe('R$ 10.000,00');
    expect(linha(r, 'perfil')?.antes).toBeNull();
  });

  it('the items calculator has no receipt', () => {
    const vazio = { entrada: null, origem: null, conflito: [], regimeAtual: null, comparaPresumidoReal: null, empresaNova: null, clientes: null, primeiraPessoa: false };
    expect(montarRecibo({ frase: '', simulador: 'itens', perguntas: [], valores: [], negocio: vazio, lugar: { uf: null, municipio: null, homonimo: null, naoReconhecido: null }, escolhas: {}, contexto: null }))
      .toEqual({ tipo: 'recibo', linhas: [], naoUsados: [] });
  });
});
