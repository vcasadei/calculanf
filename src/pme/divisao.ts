/**
 * The best split between pró-labore and profit for each option (spec `owner-income`, design
 * decision 5). Within one annex the total only grows with the pró-labore, so the minimum is at one
 * of a few candidate points: the minimum wage, the lowest pró-labore that reaches the fator R, and
 * the visitor's own value.
 */
import { Big, RoundingMode, type BigDecimal } from 'bigdecimal.js';
import { valorObrigatorio } from '../comparativo/dados.ts';
import { anoDaTransicao } from '../comparativo/transicao.ts';
import { avaliar, rbt12De, salarioMinimo, type Avaliacao, type Contexto, type EntradaPme, type OpcaoId } from './opcoes.ts';

const ZERO = Big(0);
const DOZE = Big(12);
/** Fator R a bit above the threshold suggested as a margin (spec: close to the limit). */
const MARGEM = Big('0.01');

/** Why a row is in the split table. */
export type MotivoLinha = 'salario-minimo' | 'fator-r' | 'margem' | 'atual' | 'teto-inss';

/** One row of "Ver outras divisões". */
export interface LinhaDivisao {
  motivo: MotivoLinha;
  avaliacao: Avaliacao;
  melhor: boolean;
}

/** The best split of one option in one year. */
export interface Divisao {
  melhor: Avaliacao;
  /** Why the best pró-labore is what it is. */
  explicacao: 'fator-r' | 'salario-minimo' | 'atual' | 'sem-prolabore';
  /** The best pró-labore keeps the fator R less than one point above the threshold. */
  margem: { prolabore: BigDecimal } | null;
  /** The visitor's own split, when given, and its yearly difference to the best. */
  atual: { avaliacao: Avaliacao; diferencaAnual: BigDecimal } | null;
  linhas: LinhaDivisao[];
  /** The minimum wage was repeated from an earlier year. */
  salarioRepetido: boolean;
}

/**
 * Lowest monthly pró-labore whose payroll reaches a fator R, rounded up to the cent.
 * @param e - The inputs.
 * @param limiar - The fator R wanted, fraction.
 * @returns The pró-labore, never negative.
 */
export function prolaboreParaFatorR(e: EntradaPme, limiar: BigDecimal): BigDecimal {
  const p = rbt12De(e).multiply(limiar).divide(DOZE, 10, RoundingMode.HALF_EVEN).subtract(e.folhaMes).setScale(2, RoundingMode.CEILING);
  return p.compareTo(ZERO) > 0 ? p : ZERO;
}

/**
 * Finds the pró-labore that gives the lowest total for the company and the owner together.
 * @param ctx - The context.
 * @param e - The inputs.
 * @param opcao - The option (not the MEI, which has no pró-labore).
 * @param ano - The simulated year.
 * @returns The best split, the margin warning, the visitor's split and the table rows.
 */
export function melhorDivisao(ctx: Contexto, e: EntradaPme, opcao: OpcaoId, ano: number): Divisao {
  const sm = salarioMinimo(ctx, ano);
  if (opcao === 'mei') {
    const a = avaliar(ctx, e, 'mei', ano, ZERO);
    return { melhor: a, explicacao: 'sem-prolabore', margem: null, atual: null, linhas: [], salarioRepetido: sm.repetido };
  }
  const linhas: { motivo: MotivoLinha; avaliacao: Avaliacao }[] = [{ motivo: 'salario-minimo', avaliacao: avaliar(ctx, e, opcao, ano, sm.valor) }];
  const simples = opcao !== 'presumido';
  let limiar: BigDecimal | null = null;
  if (simples && e.fatorR) {
    const data = `${String(anoDaTransicao(ctx.comparativo, ano).anoRegras)}-07-01`;
    limiar = valorObrigatorio(ctx.comparativo.simples.fatorR, data, 'fator R').valor.valor;
    const p = prolaboreParaFatorR(e, limiar);
    if (p.compareTo(sm.valor) > 0) linhas.push({ motivo: 'fator-r', avaliacao: avaliar(ctx, e, opcao, ano, p) });
  }
  const atual = e.prolaboreAtual === null ? null : avaliar(ctx, e, opcao, ano, e.prolaboreAtual.compareTo(sm.valor) < 0 ? sm.valor : e.prolaboreAtual);
  const candidatos = [...linhas.map((l) => l.avaliacao), ...(atual === null ? [] : [atual])];
  const melhor = candidatos.reduce((a, b) => (b.total.compareTo(a.total) < 0 ? b : a));

  let margem: Divisao['margem'] = null;
  if (limiar !== null && melhor.fatorR !== null && melhor.fatorR.compareTo(limiar) >= 0 && melhor.fatorR.compareTo(limiar.add(MARGEM)) < 0) {
    const p = prolaboreParaFatorR(e, limiar.add(MARGEM));
    margem = { prolabore: p };
    linhas.push({ motivo: 'margem', avaliacao: avaliar(ctx, e, opcao, ano, p) });
  }
  if (atual !== null) linhas.push({ motivo: 'atual', avaliacao: atual });
  const teto = valorObrigatorio(ctx.pme.diretos.tetoInss, `${String(anoDaTransicao(ctx.comparativo, ano).anoRegras)}-07-01`, 'teto do INSS').valor.valor;
  if (!linhas.some((l) => l.avaliacao.prolabore.compareTo(teto) === 0)) linhas.push({ motivo: 'teto-inss', avaliacao: avaliar(ctx, e, opcao, ano, teto) });
  linhas.sort((a, b) => a.avaliacao.prolabore.compareTo(b.avaliacao.prolabore));

  const explicacao: Divisao['explicacao'] = melhor === atual ? 'atual' : melhor.prolabore.compareTo(sm.valor) === 0 ? 'salario-minimo' : 'fator-r';
  return {
    melhor, explicacao, margem,
    atual: atual === null ? null : { avaliacao: atual, diferencaAnual: atual.total.subtract(melhor.total).multiply(DOZE) },
    linhas: linhas.map((l) => ({ ...l, melhor: l.avaliacao === melhor })),
    salarioRepetido: sm.repetido,
  };
}
