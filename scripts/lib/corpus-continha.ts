/**
 * The corpus of Continha's sentences (change add-assistant-form-filling, task group 7): the short
 * form of what `entender` answers, kept in `src/assistente/entendimento/corpus.json` as the expected
 * result of each sentence, and the coverage the corpus must keep.
 */
import type { Entendimento } from '../../src/assistente/entendimento/entender.ts';

/** What `entender` answered, short: the receipt's answers as the simulator stores them. */
export type Resumo =
  | { tipo: 'pergunta-base' | 'nao-entendi' | 'carregar-municipios' }
  | { tipo: 'perguntar'; pergunta: string }
  | { tipo: 'itens'; busca: string }
  | { tipo: 'recibo'; simulador: string; valores: Record<string, string> };

/** One corpus line. */
export interface LinhaCorpus {
  /** The sentence, as a visitor would type it. */
  frase: string;
  /** What the sentence exercises, from the closed list in `ETIQUETAS`. */
  etiquetas: string[];
  /** What Continha must answer, checked by hand before the line entered the corpus. */
  esperado: Resumo;
}

/**
 * The short form of an answer.
 * @param e - What `entender` answered.
 * @returns The short form, as the corpus stores it.
 */
export function resumir(e: Entendimento): Resumo {
  if (e.tipo === 'perguntar') return { tipo: 'perguntar', pergunta: e.pergunta.texto };
  if (e.tipo === 'itens') return { tipo: 'itens', busca: e.busca };
  if (e.tipo === 'recibo') return { tipo: 'recibo', simulador: e.simulador, valores: Object.fromEntries(e.linhas.map((l) => [l.id, l.valor])) };
  return { tipo: e.tipo };
}

/** Every tag a corpus line may carry; each one needs at least one sentence. */
export const ETIQUETAS: readonly string[] = [
  'calc:pme', 'calc:empresa', 'calc:comparativo', 'calc:itens', 'calc:base',
  'valor:digitos', 'valor:mil', 'valor:k', 'valor:reais', 'valor:extenso', 'valor:milhoes', 'valor:percentual',
  'periodo:mes', 'periodo:ano', 'periodo:doze-meses', 'periodo:sem',
  'medida:receita', 'medida:prolabore', 'medida:folha', 'medida:compras', 'medida:lucro', 'medida:margem', 'medida:prejuizo',
  'lugar:sigla', 'lugar:estado', 'lugar:cidade', 'lugar:apelido', 'lugar:homonimo',
  'conflito', 'empresa-nova', 'clientes', 'nada',
];

/** Outcomes the corpus must reach at least once, by what Continha answers. */
const RESULTADOS: readonly (readonly [string, (r: Resumo) => boolean])[] = [
  ...(['pme', 'empresa', 'comparativo'] as const).map((s) => [`simulador ${s}`, (r: Resumo) => r.tipo === 'recibo' && r.simulador === s] as const),
  ['calculadora de itens', (r) => r.tipo === 'itens'],
  ['pergunta da base', (r) => r.tipo === 'pergunta-base'],
  ['não entendi', (r) => r.tipo === 'nao-entendi'],
  ['pergunta antes do recibo', (r) => r.tipo === 'perguntar'],
  ...(['tech', 'mei', 'saude', 'profissoes', 'comercio', 'servicos'] as const).map((p) => [`perfil ${p}`, (r: Resumo) => r.tipo === 'recibo' && r.valores['perfil'] === p] as const),
  ...(['mei', 'simples', 'presumido', 'real'] as const).map((g) => [`regime ${g}`, (r: Resumo) => r.tipo === 'recibo' && (r.valores['regimeAtual'] === g || r.valores['regime'] === g)] as const),
];

/**
 * What the corpus does not cover: tags with no sentence, outcomes never reached, and tags
 * outside the closed list.
 * @param corpus - The corpus lines.
 * @returns One description per gap; empty when the corpus covers everything.
 */
export function lacunasCorpus(corpus: readonly LinhaCorpus[]): string[] {
  const usadas = new Set(corpus.flatMap((l) => l.etiquetas));
  const faltam = ETIQUETAS.filter((e) => !usadas.has(e)).map((e) => `etiqueta sem frase: ${e}`);
  const desconhecidas = [...usadas].filter((e) => !ETIQUETAS.includes(e) && !e.startsWith('perfil:') && !e.startsWith('regime:')).map((e) => `etiqueta fora da lista: ${e}`);
  const nunca = RESULTADOS.filter(([, ok]) => !corpus.some((l) => ok(l.esperado))).map(([nome]) => `resultado sem frase: ${nome}`);
  return [...faltam, ...desconhecidas, ...nunca];
}
