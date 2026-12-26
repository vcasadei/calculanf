import { Big } from 'bigdecimal.js';
import initSqlJs from 'sql.js';
import { describe, expect, it } from 'vitest';
import { bytesDoBanco, temBanco } from '../../tests/support/dados.ts';
import { anoDaTransicao } from '../comparativo/transicao.ts';
import { dadosOficiais } from '../comparativo/dados/index.ts';
import { atividadePorId, criarCalculoNovo } from '../comparativo/novo.ts';
import { createEngine } from '../engine/index.ts';
import { dadosPmeOficiais } from './dados/index.ts';
import { contextoExemplo, entradaExemplo } from './exemplo.fixture.ts';
import { avaliar, criarContexto, type EntradaPme } from './opcoes.ts';
import { atividadeDoPme, RESTAURANTE } from './perfis.ts';
import { converterRespostasPme, perguntasPme } from './perguntas.ts';
import { simular, simularAno } from './simular.ts';
import { AVISOS_PME, resumoTextoPme } from './texto.ts';

const dados = dadosOficiais();
const perguntas = perguntasPme(() => [], dados);
const ctx = contextoExemplo();
const restaurante = (m: Partial<EntradaPme> = {}): EntradaPme =>
  entradaExemplo({ atividade: RESTAURANTE, anexo: 'I', fatorR: false, aliquotaIss: null, aliquotaIcms: Big('0.18'), receitaMes: Big('60000'), ...m });

describe('restaurant profile (spec: Profiles drive the questions)', () => {
  it('presets the reduced activity in Annex I, asks the ICMS and says what it assumes', () => {
    const r = { perfil: 'restaurante', receita: '60.000,00', uf: 'SP', meiPossivel: 'nao', regimeAtual: 'simples', prolabore: '3.000,00', folha: '0', custos: '2.000,00', compras: '500,00', icms: '18', clientes: 'consumidores' };
    const c = converterRespostasPme(perguntas, r, dados);
    expect(c.entrada).toMatchObject({ anexo: 'I', fatorR: false, atividade: { cClassTrib: '200047', tipo: 'mercadorias' } });
    expect(c.entrada?.aliquotaIcms?.toPlainString()).toBe('0.18');
    expect(c.suposicoes.join(' ')).toContain('Bebidas com álcool e produtos comprados prontos pagam a alíquota normal');
    expect(atividadeDoPme('nao-existe')).toBeUndefined();
  });

  it('business customers take no credit for meals, unlike other goods', () => {
    const comercio = simularAno(ctx, restaurante({ atividade: atividadePorId('mercadorias-geral') }), 2027);
    for (const o of comercio.ranking) expect(o.divisao.melhor.creditoClientes?.signum()).toBe(1);
    const refeicao = simularAno(ctx, restaurante(), 2027);
    expect(refeicao.ranking.length).toBe(3);
    for (const o of refeicao.ranking) expect(o.divisao.melhor.creditoClientes?.signum()).toBe(0);
  });

  it.skipIf(!temBanco)('the official engine charges 60% of the full CBS/IBS in 2033', async () => {
    const oficial = criarContexto(dados, dadosPmeOficiais(), criarCalculoNovo(createEngine({ sqlJs: await initSqlJs(), database: Uint8Array.from(bytesDoBanco()) })));
    const ano = anoDaTransicao(dados, 2033);
    const entrada = { ano, valor: Big('1000'), componentes: { icms: Big(0), iss: Big(0), pis: Big(0), cofins: Big(0) }, uf: 'SP', municipio: 3550308 };
    const cheio = oficial.calcularNovo({ ...entrada, atividade: atividadePorId('mercadorias-geral') }).total;
    const reduzido = oficial.calcularNovo({ ...entrada, atividade: RESTAURANTE }).total;
    expect(reduzido.subtract(cheio.multiply(Big('0.6'))).abs().compareTo(Big('0.02'))).toBeLessThanOrEqual(0);
    expect(avaliar(oficial, restaurante(), 'simples-fora', 2027, Big('1621')).total.signum()).toBe(1);
  });
});

describe('deadline to pay CBS/IBS outside the DAS in 2027 (LC 123/2006, art. 13, § 10)', () => {
  it('warns only in that option and only in 2027', () => {
    for (const ano of [2027, 2028]) {
      for (const o of simularAno(ctx, entradaExemplo(), ano).ranking) {
        expect(o.divisao.melhor.avisos.includes('prazo-por-fora')).toBe(ano === 2027 && o.opcao === 'simples-fora');
      }
    }
  });

  it('goes into the shared text only when the option is in the ranking', () => {
    const texto = (e: EntradaPme): string => resumoTextoPme(simular(ctx, e), [], { dados: 'x', banco: null }, 'l');
    expect(AVISOS_PME['prazo-por-fora']).toContain('março de 2027');
    expect(texto(entradaExemplo())).toContain(AVISOS_PME['prazo-por-fora']);
    expect(texto(entradaExemplo({ receitaMes: Big('500000'), rbt12: Big('6000000') }))).not.toContain(AVISOS_PME['prazo-por-fora']);
  });
});
