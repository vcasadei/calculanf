/**
 * One sentence in, one answer out: a question for the reviewed base, a question to ask, the
 * "Entendi" receipt, or "não entendi" (assistant-form-filling spec; design decisions 1 and 10).
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import type { ContextoPagina } from '../../lib/contexto-pagina.ts';
import type { Pergunta } from '../../lib/simulador.ts';
import { situarValores, type ValorSituado } from './contexto.ts';
import { escolherSimulador, produtoPerguntado, type Simulador } from './escolha.ts';
import { lerLugar, temCandidatoDeLugar, type Municipio } from './lugares.ts';
import { lerNegocio, type ArquivoPalavras } from './negocio.ts';
import { montarRecibo, type Escolhas, type LinhaRecibo, type PerguntaRecibo } from './recibo.ts';
import { tokenizar } from './texto.ts';
import { lerValores } from './valores.ts';

/** What `entender` needs besides the sentence. */
export interface DadosEntender {
  /** The reviewed word list (`palavras.json`). */
  palavras: ArquivoPalavras;
  /** `municipios.json`, or null while not downloaded. */
  municipios: readonly Municipio[] | null;
  /** Each simulator's questions. */
  perguntasDe: (s: Exclude<Simulador, 'itens'>) => readonly Pergunta[];
  /** The Simples revenue limit in force. */
  limiteSimples: BigDecimal;
  /** The page context, when Continha is on a simulator. */
  contexto: ContextoPagina | null;
}

/** The answer. */
export type Entendimento =
  | { tipo: 'pergunta-base' }
  | { tipo: 'nao-entendi' }
  | { tipo: 'carregar-municipios' }
  | { tipo: 'perguntar'; pergunta: PerguntaRecibo }
  | { tipo: 'itens'; busca: string }
  | { tipo: 'recibo'; simulador: Exclude<Simulador, 'itens'>; motivo: string | null; linhas: LinhaRecibo[]; naoUsados: string[] };

const DEFINICAO = /^(o que (e|sao|significa)|como funciona|qual (e )?a diferenca|para que serve|quando)\b/;
const INTENCAO = ['pagar menos', 'menos imposto', 'levar para casa', 'minha empresa', 'meu negocio', 'um negocio', 'abrir empresa', 'reforma'];
/** Each simulator's name, as Continha says it. */
export const NOMES: Readonly<Record<Simulador, string>> = { pme: 'Simulador PME (pequena empresa e MEI)', empresa: 'Simulador de empresas (Lucro Presumido ou Real)', comparativo: 'Comparativo (hoje e depois da reforma)', itens: 'Calculadora de itens da nota' };

/** The yearly revenue the choice looks at: the first revenue amount with a period. */
function receitaAnual(valores: readonly ValorSituado[]): BigDecimal | null {
  const r = valores.find((v) => v.medida === 'receita' && v.tipo === 'dinheiro' && v.periodo !== null);
  if (r === undefined) return null;
  return r.periodo === 'mes' ? r.valor.multiply(Big(12)) : r.valor;
}

/**
 * Understands one sentence.
 * @param frase - What the visitor typed.
 * @param dados - The word list, the municipalities, the simulators' questions, the limit, the page.
 * @param escolhas - The visitor's answers to earlier questions about this sentence.
 * @returns What Continha does next.
 */
export function entender(frase: string, dados: DadosEntender, escolhas: Escolhas = {}): Entendimento {
  const tokens = tokenizar(frase);
  const palavras = tokens.map((t) => t.texto);
  const junto = ` ${palavras.join(' ')} `;
  const valoresLidos = lerValores(tokens);
  const produto = produtoPerguntado(palavras);
  if (produto !== null) return { tipo: 'itens', busca: produto };
  if (valoresLidos.length === 0 && DEFINICAO.test(palavras.join(' '))) return { tipo: 'pergunta-base' };
  const negocio = lerNegocio(tokens, dados.palavras);
  const acerto = negocio.entrada !== null || negocio.regimeAtual !== null || negocio.comparaPresumidoReal !== null || negocio.empresaNova !== null;
  const intencao = INTENCAO.some((x) => junto.includes(` ${x} `));
  if (valoresLidos.length === 0 && !(negocio.primeiraPessoa && (acerto || intencao))) return { tipo: 'pergunta-base' };
  if (valoresLidos.length === 0 && !acerto) return { tipo: 'nao-entendi' };
  if (dados.municipios === null && temCandidatoDeLugar(frase, tokens)) return { tipo: 'carregar-municipios' };
  const lugar = lerLugar(frase, tokens, dados.municipios ?? [], dados.palavras.apelidos);
  const valores = situarValores(tokens, valoresLidos);
  const escolha = escolhas.simulador !== undefined
    ? { tipo: 'simulador' as const, simulador: escolhas.simulador, motivo: null, busca: null }
    : escolherSimulador({ palavras, comparaPresumidoReal: negocio.comparaPresumidoReal !== null, receitaAnual: receitaAnual(valores) }, dados.limiteSimples);
  if (escolha.tipo === 'perguntar') {
    return { tipo: 'perguntar', pergunta: { texto: 'Qual simulador você quer usar?', opcoes: escolha.opcoes.map((s) => ({ rotulo: NOMES[s], escolha: { ...escolhas, simulador: s } })) } };
  }
  if (escolha.simulador === 'itens') return { tipo: 'itens', busca: escolha.busca ?? '' };
  const simulador = escolha.simulador;
  const contexto = dados.contexto?.calculadora === simulador ? dados.contexto : null;
  const recibo = montarRecibo({ frase, simulador, perguntas: dados.perguntasDe(simulador), valores, negocio, lugar, escolhas, contexto });
  if (recibo.tipo === 'perguntar') return recibo;
  const naoUsados = lugar.naoReconhecido === null ? recibo.naoUsados : [...recibo.naoUsados, `não reconheci “${lugar.naoReconhecido.texto}” como município`];
  if (recibo.linhas.length === 0) return { tipo: 'nao-entendi' };
  return { tipo: 'recibo', simulador, motivo: escolha.motivo, linhas: recibo.linhas, naoUsados };
}
