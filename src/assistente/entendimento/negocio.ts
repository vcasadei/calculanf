/**
 * Business fact extraction from tokens: entry, regime, new company, clients.
 */
import type { Token } from './texto.ts';
import { normalizar } from './texto.ts';

/** A span of the original sentence. */
export interface Trecho { inicio: number; fim: number }
/** A word-list entry. */
export interface EntradaPalavras { id: string; termos: string[]; perfil?: string; profissao?: string; atividade?: string; revisado: boolean }
/** A city nickname. */
export interface Apelido { termo: string; municipio: number; revisado: boolean }
/** The word-list file. */
export interface ArquivoPalavras { entradas: EntradaPalavras[]; apelidos: Apelido[] }
/** A tax regime. */
export type Regime = 'mei' | 'simples' | 'presumido' | 'real';
/** What the sentence says about the business. */
export interface Negocio {
  /** The entry of the longest term found, or null. */
  entrada: EntradaPalavras | null;
  origem: Trecho | null;
  /** Other entries whose term has the same length as the longest one found (a conflict to ask about). */
  conflito: EntradaPalavras[];
  /** The regime named as the current one. */
  regimeAtual: { valor: Regime; origem: Trecho } | null;
  /** The sentence compares Presumido and Real. */
  comparaPresumidoReal: Trecho | null;
  empresaNova: Trecho | null;
  clientes: { valor: 'empresas' | 'consumidores'; origem: Trecho } | null;
  /** The sentence speaks of the visitor's own business in the first person. */
  primeiraPessoa: boolean;
}

/**
 * Finds the first place where the words of a term appear as whole consecutive tokens.
 * @param tokens - The token list.
 * @param termo - The term, normalized, words separated by spaces.
 * @returns The index of the first token and the number of tokens, or null.
 */
function acharTermo(tokens: readonly Token[], termo: string): { start: number; count: number } | null {
  const words = normalizar(termo).split(/\s+/);
  for (let i = 0; i + words.length <= tokens.length; i++) {
    if (words.every((w, j) => tokens[i + j]?.texto === w)) return { start: i, count: words.length };
  }
  return null;
}

/**
 * The span of the sentence covered by some tokens.
 * @param tokens - The token list.
 * @param start - The index of the first token.
 * @param count - How many tokens.
 * @returns The span from the first token's start to the last token's end.
 */
function trechoDe(tokens: readonly Token[], start: number, count: number): Trecho {
  return { inicio: (tokens[start] as Token).inicio, fim: (tokens[start + count - 1] as Token).fim };
}

/**
 * Finds the longest of some patterns in the tokens (the first one listed wins a tie).
 * @param tokens - The token list.
 * @param padroes - The patterns.
 * @returns The span of the longest pattern found, or null.
 */
function maisLongo(tokens: readonly Token[], padroes: readonly string[]): Trecho | null {
  let melhor: { start: number; count: number } | null = null;
  for (const p of padroes) {
    const achado = acharTermo(tokens, p);
    if (achado !== null && (melhor === null || achado.count > melhor.count)) melhor = achado;
  }
  return melhor === null ? null : trechoDe(tokens, melhor.start, melhor.count);
}

const COMPARACAO = [
  'presumido ou real', 'real ou presumido', 'presumido ou lucro real', 'lucro presumido ou lucro real',
  'lucro presumido ou real', 'migrar para o real', 'migrar para o presumido', 'mudar para o real',
  'mudar para o presumido', 'vale o real', 'vale migrar para o real',
];
/**
 * The two regimes named in one sentence ("no presumido pago menos ou no real?"): that is comparing
 * them too (design decision 6, rule 2), even without "ou" or "migrar" right between them.
 * @param tokens - The sentence's tokens.
 * @returns The words from the first regime to the last, or null.
 */
function presumidoEReal(tokens: readonly Token[]): Trecho | null {
  const p = tokens.findIndex((t) => t.texto === 'presumido');
  const r = tokens.findIndex((t) => t.texto === 'real');
  if (p < 0 || r < 0) return null;
  const [a, b] = p < r ? [p, r] : [r, p];
  return trechoDe(tokens, a, b - a + 1);
}

const NOVA = ['vou abrir', 'quero abrir', 'acabei de abrir', 'empresa nova', 'abrindo'];
const CLIENTES = [
  { valor: 'empresas' as const, padroes: ['so atendo empresas', 'atendo empresas', 'vendo para empresas', 'clientes sao empresas', 'b2b'] },
  { valor: 'consumidores' as const, padroes: ['consumidor final', 'pessoas fisicas', 'pessoa fisica', 'vendo para pessoas', 'b2c'] },
];
const PRIMEIRA_PESSOA = new Set(['sou', 'tenho', 'temos', 'minha', 'meu', 'faturo', 'vendo', 'faturamos', 'vendemos', 'gero', 'tiro', 'quero', 'vou', 'atendo', 'trabalho', 'moro']);
const ANTES_DO_SIMPLES = new Set(['no', 'pelo', 'do', 'sou', 'estou']);

/**
 * The regime named as the current one (called only when the sentence does not compare Presumido and Real).
 * @param tokens - The token list.
 * @returns The regime and its span, or null.
 */
function lerRegime(tokens: readonly Token[]): { valor: Regime; origem: Trecho } | null {
  const mei = maisLongo(tokens, ['mei', 'microempreendedor']);
  if (mei !== null) return { valor: 'mei', origem: mei };
  const i = tokens.findIndex((t, k) => t.texto === 'simples' && ANTES_DO_SIMPLES.has(tokens[k - 1]?.texto ?? ''));
  if (i >= 0) return { valor: 'simples', origem: maisLongo(tokens.slice(i), ['simples nacional', 'simples']) as Trecho };
  const presumido = maisLongo(tokens, ['lucro presumido', 'presumido']);
  if (presumido !== null) return { valor: 'presumido', origem: presumido };
  const real = maisLongo(tokens, ['lucro real']);
  return real === null ? null : { valor: 'real', origem: real };
}

/**
 * Reads the business, the regime, a new company and the clients.
 * @param tokens - The token list from tokenizar.
 * @param palavras - The word list (the caller passes only the reviewed entries).
 * @returns The extracted business facts.
 */
export function lerNegocio(tokens: readonly Token[], palavras: ArquivoPalavras): Negocio {
  const achados: { entry: EntradaPalavras; start: number; count: number }[] = [];
  for (const entry of palavras.entradas) {
    let melhor: { start: number; count: number } | null = null;
    for (const termo of entry.termos) {
      const a = acharTermo(tokens, termo);
      if (a !== null && (melhor === null || a.count > melhor.count)) melhor = a;
    }
    if (melhor !== null) achados.push({ entry, ...melhor });
  }
  achados.sort((a, b) => b.count - a.count || a.start - b.start);
  const best = achados[0];
  const comparaPresumidoReal = maisLongo(tokens, COMPARACAO) ?? presumidoEReal(tokens);
  let clientes: Negocio['clientes'] = null;
  for (const c of CLIENTES) {
    const origem = maisLongo(tokens, c.padroes);
    if (origem !== null) { clientes = { valor: c.valor, origem }; break; }
  }
  return {
    entrada: best?.entry ?? null,
    origem: best === undefined ? null : trechoDe(tokens, best.start, best.count),
    conflito: best === undefined ? [] : achados.slice(1).filter((a) => a.count === best.count).map((a) => a.entry),
    regimeAtual: comparaPresumidoReal === null ? lerRegime(tokens) : null,
    comparaPresumidoReal,
    empresaNova: maisLongo(tokens, NOVA),
    clientes,
    primeiraPessoa: tokens.some((t) => PRIMEIRA_PESSOA.has(t.texto)),
  };
}
