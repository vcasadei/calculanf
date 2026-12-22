/**
 * The small business simulator: which options the visitor can choose, their ranking, the
 * recommendation and the same ranking year by year (spec `small-business-simulator`, design
 * decisions 6 and 12).
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import { dividir } from '../engine/arredondamento.ts';
import { valorObrigatorio, type Fonte } from '../comparativo/dados.ts';
import { calcularMei } from '../comparativo/simples.ts';
import { anoDaTransicao, PRIMEIRO_ANO, ULTIMO_ANO } from '../comparativo/transicao.ts';
import { melhorDivisao, type Divisao } from './divisao.ts';
import { NOMES_OPCOES, rbt12De, type Contexto, type EntradaPme, type OpcaoId } from './opcoes.ts';
import { moeda } from '../comparativo/texto.ts';

const ZERO = Big(0);
const DOZE = Big(12);
/** Two options cost practically the same below this share of the total (owner, 22/12/2026). */
export const EMPATE = Big('0.01');
/** Year of the main result: the first with CBS/IBS and the option outside the DAS (P1). */
export const ANO_PRINCIPAL = 2027;
const ORDEM: readonly OpcaoId[] = ['mei', 'simples-dentro', 'simples-fora', 'presumido'];

/** Why an option is not available. */
export type MotivoExclusao = 'mei-limite' | 'mei-atividade' | 'simples-limite' | 'fora-antes-de-2027' | 'acima-do-simulador';

/** An option the visitor cannot choose, and why. */
export interface Exclusao {
  opcao: OpcaoId;
  motivo: MotivoExclusao;
  /** The limit that was exceeded, when there is one. */
  limite: BigDecimal | null;
  fonte: Fonte | null;
}

/** One option of the ranking, with its best split. */
export interface OpcaoRanqueada {
  opcao: OpcaoId;
  nome: string;
  divisao: Divisao;
  /** Monthly total of the best split. */
  total: BigDecimal;
  /** Monthly amount above the cheapest option. */
  diferenca: BigDecimal;
}

/** The recommendation of one year. */
export interface Recomendacao {
  melhor: OpcaoRanqueada;
  segunda: OpcaoRanqueada | null;
  /** The two cheapest differ by less than 1% of the cheapest's total. */
  empate: boolean;
  /** Against the visitor's current option, when known and eligible. */
  atual: OpcaoRanqueada | null;
  frase: string;
}

/** Result of one year. */
export interface ResultadoAno {
  ano: number;
  ranking: OpcaoRanqueada[];
  excluidas: Exclusao[];
  /** Null when no option is available (the company simulator is the way). */
  recomendacao: Recomendacao | null;
}

/** One year of the transition view. */
export interface AnoDaTransicao {
  ano: number;
  melhor: OpcaoId | null;
  totais: Partial<Record<OpcaoId, BigDecimal>>;
  /** The cheapest option is not the same as the year before. */
  mudou: boolean;
}

/** The whole simulation. */
export interface ResultadoSimulacao {
  principal: ResultadoAno;
  transicao: AnoDaTransicao[];
  /** What the simulation does not consider (spec: not advice). */
  naoConsiderado: readonly string[];
}

/** Factors the recommendation does not consider. */
export const NAO_CONSIDERADO_PME: readonly string[] = [
  'honorários do contador e custo de manter contabilidade completa',
  'obrigações acessórias de cada regime (declarações, livros, prazos)',
  'regimes municipais específicos de ISS, salvo o ISS fixo das sociedades de profissionais',
  'meses com faturamento diferente: o cálculo supõe 12 meses iguais',
  'contribuições a terceiros (Sistema S, salário-educação, Incra), RAT e FGTS sobre a folha',
  'imposto mínimo anual sobre altas rendas (IRPFM), só indicado acima de R$ 600 mil por ano',
  'sublimite estadual do Simples para ICMS e ISS',
  'atividades proibidas no Simples e lucros apurados até 2025',
];

/**
 * Which options the visitor cannot choose in a year, and why.
 * @param ctx - The context.
 * @param e - The inputs.
 * @param ano - The simulated year.
 * @returns The excluded options.
 */
export function exclusoes(ctx: Contexto, e: EntradaPme, ano: number): Exclusao[] {
  const data = `${String(anoDaTransicao(ctx.comparativo, ano).anoRegras)}-07-01`;
  const anual = e.receitaMes.multiply(DOZE);
  const limiteSimples = valorObrigatorio(ctx.comparativo.simples.limite, data, 'limite do Simples').valor;
  const fora: Exclusao[] = [];
  if (!e.podeMei) fora.push({ opcao: 'mei', motivo: 'mei-atividade', limite: null, fonte: null });
  else {
    const mei = calcularMei(ctx.comparativo, data, anual, { mercadorias: e.atividade.tipo === 'mercadorias', servicos: e.atividade.tipo === 'servicos' });
    if (!mei.elegivel) fora.push({ opcao: 'mei', motivo: 'mei-limite', limite: mei.limite, fonte: valorObrigatorio(ctx.comparativo.simples.mei.limite, data, 'limite do MEI').valor.fonte });
  }
  const acimaSimples = rbt12De(e).compareTo(limiteSimples.valor) > 0;
  for (const op of ['simples-dentro', 'simples-fora'] as const) {
    if (acimaSimples) fora.push({ opcao: op, motivo: 'simples-limite', limite: limiteSimples.valor, fonte: limiteSimples.fonte });
    else if (op === 'simples-fora' && ano < ANO_PRINCIPAL) fora.push({ opcao: op, motivo: 'fora-antes-de-2027', limite: null, fonte: null });
  }
  // The simulator covers revenue up to the Simples limit; above it, the company simulator (D8).
  if (anual.compareTo(limiteSimples.valor) > 0) fora.push({ opcao: 'presumido', motivo: 'acima-do-simulador', limite: limiteSimples.valor, fonte: limiteSimples.fonte });
  return fora;
}

/**
 * The recommendation in one plain sentence (spec: Recommendation).
 * @param r - The cheapest option, the second, the tie flag and the current option.
 * @returns The sentence.
 */
export function fraseRecomendacao(r: Omit<Recomendacao, 'frase'>): string {
  const nome = r.melhor.nome;
  if (r.empate && r.segunda !== null) return `${nome} e ${r.segunda.nome} custam praticamente o mesmo para você: a diferença é menor que 1% do total. Veja na ajuda o que mais pesa na escolha.`;
  const contra = r.atual !== null && r.atual.opcao !== r.melhor.opcao ? r.atual : null;
  if (contra !== null) return `Para você, a opção mais barata é ${nome}: ${moeda(contra.diferenca)} a menos por mês que a sua opção atual (${moeda(contra.diferenca.multiply(DOZE))} por ano).`;
  if (r.atual !== null) return `Para você, a opção mais barata é ${nome}, que já é a sua opção atual.`;
  if (r.segunda === null) return `Para você, a única opção disponível é ${nome}.`;
  return `Para você, a opção mais barata é ${nome}: ${moeda(r.segunda.diferenca)} a menos por mês que ${r.segunda.nome} (${moeda(r.segunda.diferenca.multiply(DOZE))} por ano).`;
}

/**
 * Ranks the options of one year.
 * @param ctx - The context.
 * @param e - The inputs.
 * @param ano - The simulated year.
 * @returns The ranking, the exclusions and the recommendation.
 */
export function simularAno(ctx: Contexto, e: EntradaPme, ano: number): ResultadoAno {
  const excluidas = exclusoes(ctx, e, ano);
  const ranking = ORDEM.filter((op) => !excluidas.some((x) => x.opcao === op))
    .map((op) => ({ opcao: op, divisao: melhorDivisao(ctx, e, op, ano) }))
    .sort((a, b) => a.divisao.melhor.total.compareTo(b.divisao.melhor.total));
  const primeiro = ranking[0];
  if (primeiro === undefined) return { ano, ranking: [], excluidas, recomendacao: null };
  const base = primeiro.divisao.melhor.total;
  const ranqueadas: OpcaoRanqueada[] = ranking.map((r) => ({ opcao: r.opcao, nome: NOMES_OPCOES[r.opcao], divisao: r.divisao, total: r.divisao.melhor.total, diferenca: r.divisao.melhor.total.subtract(base) }));
  const melhor = ranqueadas[0] as OpcaoRanqueada;
  const segunda = ranqueadas[1] ?? null;
  const empate = segunda !== null && base.compareTo(ZERO) > 0 && (dividir(segunda.diferenca, base) as BigDecimal).compareTo(EMPATE) < 0;
  const atual = e.opcaoAtual === null ? null : (ranqueadas.find((r) => r.opcao === e.opcaoAtual) ?? null);
  const rec = { melhor, segunda, empate, atual };
  return { ano, ranking: ranqueadas, excluidas, recomendacao: { ...rec, frase: fraseRecomendacao(rec) } };
}

/**
 * The whole simulation: the main year (2027) in detail and the cheapest option of each year from
 * 2026 to 2033, highlighting the years in which it changes.
 * @param ctx - The context.
 * @param e - The inputs.
 * @returns The main year, the transition and what is not considered.
 */
export function simular(ctx: Contexto, e: EntradaPme): ResultadoSimulacao {
  const principal = simularAno(ctx, e, ANO_PRINCIPAL);
  const transicao: AnoDaTransicao[] = [];
  for (let ano = PRIMEIRO_ANO; ano <= ULTIMO_ANO; ano++) {
    const r = ano === ANO_PRINCIPAL ? principal : simularAno(ctx, e, ano);
    const melhor = r.recomendacao?.melhor.opcao ?? null;
    const anterior = transicao[transicao.length - 1];
    transicao.push({ ano, melhor, totais: Object.fromEntries(r.ranking.map((x) => [x.opcao, x.total])), mudou: anterior !== undefined && anterior.melhor !== melhor });
  }
  return { principal, transicao, naoConsiderado: NAO_CONSIDERADO_PME };
}
