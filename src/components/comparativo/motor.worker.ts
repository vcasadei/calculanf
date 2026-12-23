/**
 * Web Worker of the comparison: downloads the official database (cached by version), starts the
 * official engine and runs each comparison off the page's main thread, so typing never waits for
 * the calculation (task 10.4: one comparison takes about 100 ms or more).
 */
import { comparar } from '../../comparativo/comparar.ts';
import { dadosOficiais } from '../../comparativo/dados/index.ts';
import { criarCalculoNovo, MotorRecusouError } from '../../comparativo/novo.ts';
import { converterRespostas, perguntasComparativo } from '../../comparativo/perguntas.ts';
import { BancoCorrompidoError, FalhaDownloadDadosError } from '../../data/loader.ts';
import { listarAtividadesSimples, type AtividadeSimples } from '../../data/lookups/atividades-simples.ts';
import type { Engine } from '../../engine/index.ts';
import { serializar } from '../../lib/serializar.ts';
import type { Opcao, Respostas } from '../../lib/simulador.ts';
import { prepararMotor } from '../preparar-motor.ts';

/** What the page asks. */
export type Pedido = { tipo: 'preparar' } | { tipo: 'calcular'; id: number; respostas: Respostas };

/** What the worker answers. */
export type Resposta =
  | { tipo: 'pronto'; municipios: [string, Opcao[]][]; atividadesSimples: AtividadeSimples[]; versaoBanco: string | null }
  | { tipo: 'falha'; mensagem: string }
  | { tipo: 'resultado'; id: number; resultado: unknown; suposicoes: string[] }
  | { tipo: 'vazio'; id: number }
  | { tipo: 'problema'; id: number; mensagem: string };

const dados = dadosOficiais();
let motor: Engine | null = null;
let municipios = new Map<string, Opcao[]>();
let atividadesSimples: AtividadeSimples[] = [];

const responder = (r: Resposta): void => { (self as unknown as { postMessage: (m: Resposta) => void }).postMessage(r); };

async function preparar(): Promise<void> {
  const pronto = await prepararMotor(true);
  motor = pronto.motor;
  municipios = pronto.municipios;
  // The official table of kinds of revenue starts in 2027; the same annexes apply to 2026.
  if (pronto.banco !== null) atividadesSimples = listarAtividadesSimples(pronto.banco, '2027-01-01');
  responder({ tipo: 'pronto', municipios: [...municipios], atividadesSimples, versaoBanco: motor.versaoDados });
}

function calcular(id: number, respostas: Respostas): void {
  if (motor === null) return;
  const perguntas = perguntasComparativo((uf) => municipios.get(uf) ?? [], dados, atividadesSimples);
  const { entrada, suposicoes } = converterRespostas(perguntas, respostas, dados, atividadesSimples);
  if (entrada === null) { responder({ tipo: 'vazio', id }); return; }
  try {
    responder({ tipo: 'resultado', id, resultado: serializar(comparar(dados, criarCalculoNovo(motor), entrada)), suposicoes });
  } catch (e) {
    responder({
      tipo: 'problema', id,
      mensagem: e instanceof MotorRecusouError ? `O motor oficial recusou o cálculo: ${e.message}` : 'Não conseguimos calcular com essas respostas. Confira os valores.',
    });
  }
}

self.addEventListener('message', (e: MessageEvent<Pedido>) => {
  const p = e.data;
  if (p.tipo === 'preparar') {
    preparar().catch((erro: unknown) => {
      responder({ tipo: 'falha', mensagem: erro instanceof FalhaDownloadDadosError || erro instanceof BancoCorrompidoError ? erro.message : 'Não foi possível preparar a calculadora. Tente de novo.' });
    });
  } else calcular(p.id, p.respostas);
});
