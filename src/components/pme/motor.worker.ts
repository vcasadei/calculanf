/**
 * Web Worker of the small business simulator: starts the official engine (shared with the
 * comparison, `../preparar-motor.ts`) and runs each simulation off the page's main thread.
 */
import { dadosOficiais } from '../../comparativo/dados/index.ts';
import { criarCalculoNovo, MotorRecusouError } from '../../comparativo/novo.ts';
import { BancoCorrompidoError, FalhaDownloadDadosError } from '../../data/loader.ts';
import { serializar } from '../../lib/serializar.ts';
import type { Opcao, Respostas } from '../../lib/simulador.ts';
import { dadosPmeOficiais } from '../../pme/dados/index.ts';
import { criarContexto, type Contexto } from '../../pme/opcoes.ts';
import { converterRespostasPme, perguntasPme } from '../../pme/perguntas.ts';
import { simular } from '../../pme/simular.ts';
import { prepararMotor } from '../preparar-motor.ts';

/** What the page asks. */
export type Pedido = { tipo: 'preparar' } | { tipo: 'calcular'; id: number; respostas: Respostas };

/** What the worker answers. */
export type Resposta =
  | { tipo: 'pronto'; municipios: [string, Opcao[]][]; versaoBanco: string | null }
  | { tipo: 'falha'; mensagem: string }
  | { tipo: 'resultado'; id: number; resultado: unknown; suposicoes: string[] }
  | { tipo: 'vazio'; id: number }
  | { tipo: 'problema'; id: number; mensagem: string };

const dados = dadosOficiais();
let ctx: Contexto | null = null;
let municipios = new Map<string, Opcao[]>();

const responder = (r: Resposta): void => { (self as unknown as { postMessage: (m: Resposta) => void }).postMessage(r); };

async function preparar(): Promise<void> {
  const pronto = await prepararMotor();
  municipios = pronto.municipios;
  ctx = criarContexto(dados, dadosPmeOficiais(), criarCalculoNovo(pronto.motor));
  responder({ tipo: 'pronto', municipios: [...municipios], versaoBanco: pronto.motor.versaoDados });
}

function calcular(id: number, respostas: Respostas): void {
  if (ctx === null) return;
  const perguntas = perguntasPme((uf) => municipios.get(uf) ?? [], dados);
  const { entrada, suposicoes } = converterRespostasPme(perguntas, respostas, dados);
  if (entrada === null) { responder({ tipo: 'vazio', id }); return; }
  try {
    responder({ tipo: 'resultado', id, resultado: serializar(simular(ctx, entrada)), suposicoes });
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
      responder({ tipo: 'falha', mensagem: erro instanceof FalhaDownloadDadosError || erro instanceof BancoCorrompidoError ? erro.message : 'Não foi possível preparar o simulador. Tente de novo.' });
    });
  } else calcular(p.id, p.respostas);
});
