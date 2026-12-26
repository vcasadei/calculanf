/**
 * The amounts and percentages written in the guides (change add-monetization, task group 6). Every
 * one comes from the reviewed legal data, from the official engine or from the few limits of the
 * law listed in `LEI`, which no calculation of the site uses.
 */
import { Big, RoundingMode, type BigDecimal } from 'bigdecimal.js';
import { valorObrigatorio, type ValorLegal } from '../comparativo/dados.ts';
import { atividadePorId, type Atividade } from '../comparativo/novo.ts';
import { calcularDas, calcularFatorR, calcularMei, calcularRbt12, type ResultadoDas, type ResultadoMei } from '../comparativo/simples.ts';
import { moeda, percentual } from '../comparativo/texto.ts';
import { anoDaTransicao, PRIMEIRO_ANO, ULTIMO_ANO } from '../comparativo/transicao.ts';
import { prolaboreParaFatorR } from '../pme/divisao.ts';
import { avaliar, NOMES_OPCOES, salarioMinimo, type Avaliacao, type Contexto, type EntradaPme } from '../pme/opcoes.ts';
import { simularAno } from '../pme/simular.ts';

/** Named texts, ready to show. */
export type Numeros = Record<string, string>;

const ZERO = Big(0);
const CEM = Big(100);
const MIL = Big(1000);
const DOZE = Big(12);
const SEM_LEGADO = { icms: ZERO, iss: ZERO, pis: ZERO, cofins: ZERO };
const SAO_PAULO = { uf: 'SP', municipio: 3550308 };
/** ISS assumed in the Lucro Presumido examples: the highest rate of the law (LC 116/2003, art. 8º). */
const ISS_EXEMPLO = Big('0.05');

/** Limits of the law that only the guides use. */
const LEI = {
  /** LC 214/2025, art. 274, parágrafo único, I, "b": tips left out of the base. */
  gorjeta: Big('0.15'),
  /** LC 123/2006, art. 18-A, § 7º, III: how far above the limit the MEI leaves only the next year. */
  excessoMei: Big('0.20'),
} as const;

const data = (ano: number): string => `${String(ano)}-07-01`;
const pct = (v: BigDecimal): string => percentual(v, 2);
/** An amount of money without the cents when they are zero. */
const reais = (v: BigDecimal): string => moeda(v).replace(/,00$/, '');

type Das = Extract<ResultadoDas, { elegivel: true }>;
type Mei = Extract<ResultadoMei, { elegivel: true }>;

function cbsIbs(ctx: Contexto, ano: number, atividade: Atividade, valor: BigDecimal): { cbs: BigDecimal; ibs: BigDecimal; total: BigDecimal; pCbs: BigDecimal; pIbs: BigDecimal } {
  const r = ctx.calcularNovo({ ano: anoDaTransicao(ctx.comparativo, ano), ...SAO_PAULO, atividade, valor, componentes: SEM_LEGADO });
  return { cbs: r.cbs, ibs: r.ibsUf.add(r.ibsMun), total: r.total, pCbs: r.aliquotas.cbs.divide(CEM), pIbs: r.aliquotas.ibsUf.add(r.aliquotas.ibsMun).divide(CEM) };
}

function das(ctx: Contexto, ano: number, anexo: 'I' | 'III' | 'V', receitaMes: BigDecimal): Das {
  const r = calcularDas(ctx.comparativo, { data: data(ano), anexo, rbt12: calcularRbt12([], receitaMes), receitaMes, cbsIbsForaDoDas: false });
  if (!r.elegivel) throw new RangeError('exemplo do guia acima do limite do Simples');
  return r;
}

const consumoNovo = (d: Das): BigDecimal => (d.tributos.CBS ?? ZERO).add(d.tributos.IBS ?? ZERO);
const linha = (a: Avaliacao, nome: string): BigDecimal => a.empresa.filter((l) => l.tributo.startsWith(nome)).reduce((s, l) => s.add(l.valor), ZERO);

/** A service business in São Paulo that sells only to companies outside the Simples. */
function empresa(m: Pick<EntradaPme, 'atividade' | 'receitaMes' | 'anexo' | 'fatorR'> & Partial<EntradaPme>): EntradaPme {
  return {
    profissaoRegulamentada: false, ...SAO_PAULO, rbt12: null, folhaMes: ZERO, custosMes: ZERO, comprasMes: ZERO,
    aliquotaIss: ISS_EXEMPLO, aliquotaIcms: null, issFixoMensal: null, clientes: 'empresas', parteEmpresas: Big(1),
    regimeCliente: 'presumido', dependentes: 0, prolaboreAtual: null, opcaoAtual: null, podeMei: false, ...m,
  };
}

/** Rates and shares of every year of the transition. */
function transicao(ctx: Contexto): Numeros {
  const n: Numeros = {};
  for (let ano = PRIMEIRO_ANO; ano <= ULTIMO_ANO; ano++) {
    const a = cbsIbs(ctx, ano, atividadePorId('servicos-geral'), MIL);
    n[`cbs${String(ano)}`] = pct(a.pCbs);
    n[`ibs${String(ano)}`] = pct(a.pIbs);
    n[`soma${String(ano)}`] = pct(a.pCbs.add(a.pIbs));
    n[`antigos${String(ano)}`] = percentual(anoDaTransicao(ctx.comparativo, ano).fatorIcmsIss, 0);
  }
  return n;
}

/** Limits of the Simples. */
function limites(ctx: Contexto): Numeros {
  const em = (s: readonly ValorLegal[], ano: number): BigDecimal => valorObrigatorio(s, data(ano), 'limite').valor.valor;
  const s = ctx.comparativo.simples;
  return { limiteSimples: reais(em(s.limite, 2027)), sublimite: reais(em(s.sublimite, 2027)), limiar: pct(em(s.fatorR, 2027)) };
}

/** Limits and monthly amounts of the MEI. */
function mei(ctx: Contexto): Numeros {
  const m = ctx.comparativo.simples.mei;
  const n: Numeros = { salarioMinimo: reais(salarioMinimo(ctx, 2026).valor), inssPercentual: pct(valorObrigatorio(m.inss, data(2026), 'INSS').valor.valor), excesso: pct(LEI.excessoMei) };
  for (const ano of [2026, 2027, 2028]) {
    const limite = valorObrigatorio(m.limite, data(ano), 'limite do MEI').valor.valor;
    n[`limite${String(ano)}`] = reais(limite);
    n[`media${String(ano)}`] = moeda(limite.divide(DOZE, 2, RoundingMode.HALF_EVEN));
    n[`metade${String(ano)}`] = reais(limite.divide(Big(2)));
  }
  for (const ano of [2026, 2027, 2029, 2033]) {
    const de = (mercadorias: boolean): Mei => calcularMei(ctx.comparativo, data(ano), ZERO, { mercadorias, servicos: !mercadorias }) as Mei;
    const [c, s] = [de(true), de(false)];
    Object.assign(n, {
      [`inss${String(ano)}`]: moeda(c.inss), [`icms${String(ano)}`]: moeda(c.icms), [`iss${String(ano)}`]: moeda(s.iss),
      [`novos${String(ano)}`]: moeda(c.cbs.add(c.ibs)), [`comercio${String(ano)}`]: moeda(c.total), [`servicos${String(ano)}`]: moeda(s.total),
    });
  }
  return n;
}

/** The fator R of a business with the given revenue and no employees, in 2027. */
function fatorR(ctx: Contexto, receita: BigDecimal): Numeros {
  const e = empresa({ atividade: atividadePorId('servicos-geral'), receitaMes: receita, anexo: 'V', fatorR: true });
  const minimo = salarioMinimo(ctx, 2027).valor;
  const limiar = valorObrigatorio(ctx.comparativo.simples.fatorR, data(2027), 'fator R').valor.valor;
  const alvo = prolaboreParaFatorR(e, limiar);
  const [sem, com] = [avaliar(ctx, e, 'simples-dentro', 2027, minimo), avaliar(ctx, e, 'simples-dentro', 2027, alvo)];
  const f = calcularFatorR(ctx.comparativo, data(2027), minimo.multiply(DOZE), receita.multiply(DOZE));
  return {
    receita: reais(receita), receitaAno: reais(receita.multiply(DOZE)), minimo: reais(minimo), fatorMinimo: pct(f.fator), alvo: reais(alvo),
    dasV: moeda(linha(sem, 'DAS')), dasIII: moeda(linha(com, 'DAS')), aliquotaV: pct(das(ctx, 2027, 'V', receita).aliquota.efetiva), aliquotaIII: pct(das(ctx, 2027, 'III', receita).aliquota.efetiva),
    inssV: moeda(sem.inssSocio), inssIII: moeda(com.inssSocio), irV: moeda(sem.irpf?.valor ?? ZERO), irIII: moeda(com.irpf?.valor ?? ZERO),
    totalV: moeda(sem.total), totalIII: moeda(com.total), economia: moeda(sem.total.subtract(com.total)), economiaAno: moeda(sem.total.subtract(com.total).multiply(DOZE)),
  };
}

/** Profit amounts above which the owner's income tax changes. */
function lucros(ctx: Contexto): Numeros {
  const p = ctx.pme.pessoa;
  return {
    limiteLucro: reais(valorObrigatorio(p.limiteRetencaoDividendos, data(2027), 'retenção de dividendos').valor.valor),
    limiteAnual: reais(valorObrigatorio(p.limiteIrpfm, data(2027), 'IRPFM').valor.valor),
  };
}

/** What the simulator finds in 2027 for a business: the total of each option at its best pró-labore. */
function opcoes(ctx: Contexto, e: EntradaPme): Numeros {
  const r = simularAno(ctx, e, 2027);
  const n: Numeros = { receita: reais(e.receitaMes), iss: pct(ISS_EXEMPLO) };
  for (const id of ['simples-dentro', 'simples-fora', 'presumido'] as const) {
    const o = r.ranking.find((x) => x.opcao === id);
    if (o === undefined) throw new RangeError(`exemplo do guia sem ${NOMES_OPCOES[id]}`);
    const nome = { 'simples-dentro': 'Dentro', 'simples-fora': 'Fora', 'presumido': 'Presumido' }[id];
    n[`total${nome}`] = moeda(o.total);
    n[`prolabore${nome}`] = moeda(o.divisao.melhor.prolabore);
    n[`credito${nome}`] = moeda(o.divisao.melhor.creditoClientes ?? ZERO);
  }
  return n;
}

/** CBS and IBS inside and outside the DAS, for a service business in the Annex III. */
function dentroOuFora(ctx: Contexto, receita: BigDecimal): Numeros {
  const e = empresa({ atividade: atividadePorId('servicos-geral'), receitaMes: receita, anexo: 'III', fatorR: false });
  const n: Numeros = { receita: reais(receita), receitaAno: reais(receita.multiply(DOZE)) };
  for (const ano of [2027, 2033]) {
    const p = salarioMinimo(ctx, ano).valor;
    const [d, f] = [avaliar(ctx, e, 'simples-dentro', ano, p), avaliar(ctx, e, 'simples-fora', ano, p)];
    const custo = (a: Avaliacao): BigDecimal => receita.subtract(a.creditoClientes ?? ZERO);
    Object.assign(n, {
      [`dasDentro${String(ano)}`]: moeda(linha(d, 'DAS')), [`dasFora${String(ano)}`]: moeda(linha(f, 'DAS')), [`porFora${String(ano)}`]: moeda(linha(f, 'CBS').add(linha(f, 'IBS'))),
      [`empresaDentro${String(ano)}`]: moeda(d.totalEmpresa), [`empresaFora${String(ano)}`]: moeda(f.totalEmpresa), [`aMais${String(ano)}`]: moeda(f.totalEmpresa.subtract(d.totalEmpresa)),
      [`creditoDentro${String(ano)}`]: moeda(d.creditoClientes ?? ZERO), [`creditoFora${String(ano)}`]: moeda(f.creditoClientes ?? ZERO),
      [`custoDentro${String(ano)}`]: moeda(custo(d)), [`custoFora${String(ano)}`]: moeda(custo(f)),
    });
  }
  return n;
}

/** CBS and IBS of a R$ 1.000 sale, outside the Simples. */
function venda(ctx: Contexto, ano: number, atividade: Atividade): Numeros {
  const r = cbsIbs(ctx, ano, atividade, MIL);
  return { venda: reais(MIL), [`cbsVenda${String(ano)}`]: moeda(r.cbs), [`ibsVenda${String(ano)}`]: moeda(r.ibs), [`totalVenda${String(ano)}`]: moeda(r.total), [`aliquota${String(ano)}`]: pct(r.total.divide(MIL)) };
}

const reducao = (ctx: Contexto, a: Atividade): string => {
  const cheia = cbsIbs(ctx, ULTIMO_ANO, atividadePorId('servicos-geral'), MIL).total;
  return percentual(Big(1).subtract(cbsIbs(ctx, ULTIMO_ANO, a, MIL).total.divide(cheia, 6, RoundingMode.HALF_EVEN)), 0);
};

/** The DAS of a month and its CBS and IBS share, by annex. */
function guiaDoSimples(ctx: Contexto, anexo: 'I' | 'III', receita: BigDecimal): Numeros {
  const n: Numeros = { receita: reais(receita), receitaAno: reais(receita.multiply(DOZE)) };
  for (const ano of [2027, 2033]) {
    const d = das(ctx, ano, anexo, receita);
    Object.assign(n, { [`das${String(ano)}`]: moeda(d.das), [`efetiva${String(ano)}`]: pct(d.aliquota.efetiva), [`novos${String(ano)}`]: moeda(consumoNovo(d)) });
  }
  return n;
}

/** The salon that passes part of the revenue to partner professionals. */
function parceria(ctx: Contexto, receita: BigDecimal, repasse: BigDecimal): Numeros {
  const [cheio, menor] = [das(ctx, 2027, 'III', receita), das(ctx, 2027, 'III', receita.subtract(repasse))];
  return { repasse: reais(repasse), parteSalao: reais(receita.subtract(repasse)), dasCheio: moeda(cheio.das), dasParceria: moeda(menor.das), economiaParceria: moeda(cheio.das.subtract(menor.das)) };
}

const escolher = (n: Numeros, nomes: RegExp): Numeros => Object.fromEntries(Object.entries(n).filter(([k]) => nomes.test(k)));

/**
 * The numbers of every guide, by the guide's file name.
 * @param ctx - The legal data and the official engine.
 * @param atividades - The activities of the activity guides.
 * @returns The named texts of each guide.
 */
export function calcularExemplos(ctx: Contexto, atividades: Readonly<Record<string, Atividade>>): Record<string, Numeros> {
  const anos = transicao(ctx);
  const lim = limites(ctx);
  const saude = atividadePorId('saude');
  const doGuia = (id: string): Atividade => {
    const a = atividades[id];
    if (a === undefined) throw new RangeError(`atividade sem guia: ${id}`);
    return a;
  };
  return {
    'reforma-tributaria': { ...escolher(anos, /^(cbs|ibs|soma)20(26|27|33)$/), ...escolher(lim, /^limiteSimples$/), ...venda(ctx, 2033, atividadePorId('servicos-geral')) },
    'como-usar-a-calculadora': { ...escolher(lim, /^limiteSimples$/), ...escolher(anos, /^soma2033$/) },
    'o-que-muda-em-cada-ano': anos,
    'fator-r': { ...lim, ...fatorR(ctx, Big(10000)) },
    'simples-dentro-ou-fora-do-das': { ...lim, ...escolher(anos, /^(cbs|ibs|soma)20(27|33)$/), ...dentroOuFora(ctx, Big(30000)) },
    'pj-de-tecnologia': { ...lim, ...lucros(ctx), ...escolher(anos, /^soma20(27|33)$/), ...fatorR(ctx, Big(20000)), ...opcoes(ctx, empresa({ atividade: atividadePorId('servicos-geral'), receitaMes: Big(20000), anexo: 'V', fatorR: true })) },
    'mei': { ...lim, ...mei(ctx) },
    'profissionais-de-saude': {
      ...lim, ...escolher(anos, /^soma20(27|33)$/), reducao: reducao(ctx, saude), reducaoProfissoes: reducao(ctx, atividadePorId('profissoes-intelectuais')),
      ...venda(ctx, 2027, saude), ...venda(ctx, 2033, saude),
      ...opcoes(ctx, empresa({ atividade: saude, profissaoRegulamentada: true, receitaMes: Big(30000), anexo: 'V', fatorR: true, clientes: 'consumidores', parteEmpresas: ZERO, regimeCliente: null })),
    },
    'restaurante': { ...lim, ...escolher(anos, /^soma20(27|33)$/), gorjeta: pct(LEI.gorjeta), reducao: reducao(ctx, doGuia('restaurante')), ...venda(ctx, 2027, doGuia('restaurante')), ...venda(ctx, 2033, doGuia('restaurante')), ...guiaDoSimples(ctx, 'I', Big(50000)) },
    'salao-de-beleza': { ...lim, ...escolher(anos, /^soma20(27|33)$/), ...venda(ctx, 2033, doGuia('salao-de-beleza')), ...guiaDoSimples(ctx, 'III', Big(20000)), ...parceria(ctx, Big(20000), Big(8000)) },
  };
}
