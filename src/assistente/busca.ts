/**
 * Finds the reviewed answer for a free-text question (tax-assistant spec, "Answers only from
 * reviewed content"; design decision 6). Deterministic keyword matching: no model, no network.
 */
import base from './base.json' with { type: 'json' };

/** Where a reviewed answer comes from: a page of the site or an official or reputable source. */
export interface Fonte {
  titulo: string;
  url: string;
  /** When the source was published ("2023" or "2026-01"), if it says. */
  data?: string;
  /** When an outside source was read for the base (ISO date). */
  consultado?: string;
}

/** One reviewed question and answer. */
export interface Entrada {
  id: string;
  /** Ways a visitor may ask it. */
  perguntas: string[];
  /** Extra words that point to it (already without accents, lower case). */
  palavras: string[];
  /** The answer shown: a sentence of the source, or a summary that adds nothing to {@link Entrada.trecho}. */
  resposta: string;
  /** The exact excerpt of the source that supports the answer. */
  trecho: string;
  fonte: Fonte;
  /** Only entries the owner reviewed are shown (assistant-mascot spec, "A large base"). */
  revisado: boolean;
  /** Question ids whose values, when the visitor filled them in on the page, are quoted under the answer. */
  usa?: string[];
}

/** The result of a search: the entry found, or none. */
export type Achado = { tipo: 'resposta'; entrada: Entrada; pontos: number } | { tipo: 'nao-sei' };

/** The reviewed base shipped with the site: only entries marked reviewed. */
export const BASE: readonly Entrada[] = (base.entradas as Entrada[]).filter((e) => e.revisado);

/** Version of the reviewed base, shown with each answer. */
export const VERSAO_BASE: string = base.versao;

/** Minimum score for an answer; below it the assistant says it does not know. */
export const PONTUACAO_MINIMA = 0.6;

const PARADAS = new Set([
  'a', 'o', 'as', 'os', 'um', 'uma', 'de', 'do', 'da', 'dos', 'das', 'e', 'em', 'no', 'na', 'nos', 'nas', 'que', 'qual', 'quais',
  'como', 'eu', 'meu', 'minha', 'meus', 'minhas', 'me', 'se', 'por', 'para', 'pra', 'com', 'ser', 'sao', 'e', 'esta', 'isso',
  'isto', 'voce', 'voces', 'ao', 'aos', 'ou', 'mais', 'muito', 'tem', 'ter', 'vai', 'fica', 'posso', 'pode', 'sobre', 'o que',
]);

/**
 * The words of a text: lower case, without accents or punctuation, "por que" joined, without stop words, with a
 * trailing plural `s` removed from words longer than three letters.
 * @param texto - Any text.
 * @returns The normalized words, in order.
 */
export function palavrasDe(texto: string): string[] {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\bpor que\b/g, 'porque')
    .replace(/[^a-z0-9,-]+/g, ' ')
    .split(' ')
    .map((p) => p.replace(/^[-,]+|[-,]+$/g, ''))
    .filter((p) => p !== '' && !PARADAS.has(p))
    .map((p) => (p.length > 3 && p.endsWith('s') ? p.slice(0, -1) : p));
}

function termosDa(e: Entrada): Set<string> {
  return new Set([...e.perguntas.flatMap(palavrasDe), ...e.palavras.flatMap(palavrasDe)]);
}

/**
 * Searches a base for the best answer. Each word of the question weighs by how rare it is in
 * the base (ln(1 + entries / entries that have it); a word no entry has weighs the most). An
 * entry scores the share of the question's weight it covers, plus 1 when the whole question
 * matches one of its questions word for word. On a tie the earlier entry wins.
 * @param pergunta - What the visitor typed.
 * @param entradas - The base; defaults to {@link BASE}.
 * @returns The best entry when its score reaches {@link PONTUACAO_MINIMA}, else "não sei".
 */
export function buscar(pergunta: string, entradas: readonly Entrada[] = BASE): Achado {
  const consulta = [...new Set(palavrasDe(pergunta))];
  if (consulta.length === 0) return { tipo: 'nao-sei' };
  const termos = entradas.map(termosDa);
  const frequencia = new Map<string, number>();
  for (const t of termos) for (const p of t) frequencia.set(p, (frequencia.get(p) ?? 0) + 1);
  const peso = (p: string): number => Math.log(1 + entradas.length / Math.max(1, frequencia.get(p) ?? 0));
  const total = consulta.reduce((soma, p) => soma + peso(p), 0);
  let melhor: { entrada: Entrada; pontos: number } | null = null;
  entradas.forEach((entrada, i) => {
    const t = termos[i] ?? new Set<string>();
    let pontos = 0;
    for (const p of consulta) if (t.has(p)) pontos += peso(p) / total;
    const exata = entrada.perguntas.some((q) => palavrasDe(q).join(' ') === consulta.join(' '));
    if (exata) pontos += 1;
    if (melhor === null || pontos > melhor.pontos) melhor = { entrada, pontos };
  });
  const m = melhor as { entrada: Entrada; pontos: number } | null;
  return m !== null && m.pontos >= PONTUACAO_MINIMA ? { tipo: 'resposta', entrada: m.entrada, pontos: m.pontos } : { tipo: 'nao-sei' };
}
