/**
 * What the visitor filled in on the current page, kept in memory for Continha
 * (assistant-mascot spec, "Uses what the visitor filled in"; design decision 4). Never written to
 * storage, the URL or the network; it lives only as long as the page.
 */
import { NAO_SEI, opcoesDe, perguntasVisiveis, validar, type Pergunta, type Respostas } from './simulador.ts';

/** One value as the page shows it: its label and its already formatted text. */
export interface ValorDaPagina {
  rotulo: string;
  texto: string;
}

/** The context a calculator page publishes. */
export interface ContextoPagina {
  /** Which calculator: `pme`, `empresa`, `comparativo` or `itens`. */
  calculadora: string;
  /** Values the visitor filled in, keyed by question id, formatted as on the page. */
  respostas: Readonly<Record<string, ValorDaPagina>>;
  /** Values of the result shown, keyed by an id, formatted as on the page; empty before a result. */
  resultado: Readonly<Record<string, ValorDaPagina>>;
}

type Ouvinte = (c: ContextoPagina | null) => void;

let atual: ContextoPagina | null = null;
const ouvintes = new Set<Ouvinte>();

/**
 * Replaces the page context and tells every subscriber.
 * @param contexto - The new context, or `null` to clear it.
 */
export function publicarContexto(contexto: ContextoPagina | null): void {
  atual = contexto;
  for (const o of ouvintes) o(atual);
}

/**
 * The page context right now.
 * @returns The latest context published, or `null`.
 */
export function contextoAtual(): ContextoPagina | null {
  return atual;
}

/**
 * Subscribes to context changes; the subscriber is called at once with the current value.
 * @param ouvinte - Called with each new context.
 * @returns A function that cancels the subscription.
 */
export function assinarContexto(ouvinte: Ouvinte): () => void {
  ouvintes.add(ouvinte);
  ouvinte(atual);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

/**
 * The context of a simulator: each visible question answered with a valid value, quoted as the
 * page shows it (the option's label, the amount as typed after "R$", the rate before "%").
 * Unanswered, invalid and "Não sei" answers are left out.
 * @param calculadora - Which calculator.
 * @param perguntas - The simulator's questions.
 * @param respostas - The answers.
 * @returns The context to publish, without a result.
 */
export function contextoDoSimulador(calculadora: string, perguntas: readonly Pergunta[], respostas: Respostas): ContextoPagina {
  const saida: Record<string, ValorDaPagina> = {};
  for (const p of perguntasVisiveis(perguntas, respostas)) {
    const valor = respostas[p.id] ?? '';
    if (valor === '' || valor === NAO_SEI || validar(p, valor, respostas) !== null) continue;
    const texto = p.tipo === 'escolha'
      ? opcoesDe(p, respostas).find((o) => o.valor === valor)?.rotulo
      : p.tipo === 'dinheiro' ? `R$ ${valor.trim().replace(/^R\$\s*/, '')}` : `${valor.trim().replace(/\s*%$/, '')}%`;
    if (texto !== undefined) saida[p.id] = { rotulo: p.rotulo, texto };
  }
  return { calculadora, respostas: saida, resultado: {} };
}

/** Answers Continha asks the open simulator to fill (assistant-form-filling design, decision 8). */
export type PedidoPreenchimento = Readonly<Record<string, string>>;

type OuvintePreenchimento = (pedido: PedidoPreenchimento) => void;
const preenchedores = new Set<OuvintePreenchimento>();

/**
 * Asks the open simulator to fill these answers; kept in memory only, like the context.
 * @param pedido - Answers by question id, as the simulator stores them.
 * @returns Whether a simulator on this page received the request.
 */
export function pedirPreenchimento(pedido: PedidoPreenchimento): boolean {
  for (const p of preenchedores) p(pedido);
  return preenchedores.size > 0;
}

/**
 * Subscribes a simulator to fill requests.
 * @param ouvinte - Called with each request.
 * @returns A function that cancels the subscription.
 */
export function assinarPreenchimento(ouvinte: OuvintePreenchimento): () => void {
  preenchedores.add(ouvinte);
  return () => {
    preenchedores.delete(ouvinte);
  };
}

if (typeof window !== 'undefined') window.addEventListener('pagehide', () => { publicarContexto(null); });
