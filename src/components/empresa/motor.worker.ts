/**
 * Web Worker of the company simulator: starts the official engine (shared, `../preparar-motor.ts`)
 * and runs each simulation off the page's main thread. With "Não sei" on the supplier split it
 * also runs the case where no purchase gives credit (design Q1).
 */
import { Big } from 'bigdecimal.js';
import { dadosOficiais } from '../../comparativo/dados/index.ts';
import { criarCalculoNovo, MotorRecusouError } from '../../comparativo/novo.ts';
import { FalhaDownloadDadosError } from '../../data/loader.ts';
import { converterRespostasEmpresa, perguntasEmpresa } from '../../empresa/perguntas.ts';
import { simularEmpresa, type ContextoEmpresa } from '../../empresa/simular.ts';
import { serializar } from '../../lib/serializar.ts';
import type { Opcao, Respostas } from '../../lib/simulador.ts';
import { dadosPmeOficiais } from '../../pme/dados/index.ts';
import { prepararMotor } from '../preparar-motor.ts';

/** What the page asks. */
export type Pedido = { tipo: 'preparar' } | { tipo: 'calcular'; id: number; respostas: Respostas };

/** What the worker answers. */
export type Resposta =
  | { tipo: 'pronto'; municipios: [string, Opcao[]][]; versaoBanco: string | null }
  | { tipo: 'falha'; mensagem: string }
  | { tipo: 'resultado'; id: number; resultado: unknown; semCredito: unknown; suposicoes: string[] }
  | { tipo: 'vazio'; id: number }
  | { tipo: 'problema'; id: number; mensagem: string };

const dados = dadosOficiais();
let ctx: ContextoEmpresa | null = null;
let municipios = new Map<string, Opcao[]>();

const responder = (r: Resposta): void => { (self as unknown as { postMessage: (m: Resposta) => void }).postMessage(r); };

async function preparar(): Promise<void> {
  const pronto = await prepararMotor();
  municipios = pronto.municipios;
  ctx = { comparativo: dados, pme: dadosPmeOficiais(), calcularNovo: criarCalculoNovo(pronto.motor) };
  responder({ tipo: 'pronto', municipios: [...municipios], versaoBanco: pronto.motor.versaoDados });
}

function calcular(id: number, respostas: Respostas): void {
  if (ctx === null) return;
  const perguntas = perguntasEmpresa((uf) => municipios.get(uf) ?? [], dados);
  const { entrada, ano, semDivisao, suposicoes } = converterRespostasEmpresa(perguntas, respostas, dados);
  if (entrada === null) { responder({ tipo: 'vazio', id }); return; }
  try {
    const resultado = simularEmpresa(ctx, entrada, ano);
    const total = entrada.compras.regular;
    const semCredito = semDivisao
      ? simularEmpresa(ctx, { ...entrada, compras: { regular: Big(0), simplesFora: Big(0), simplesDentro: Big(0), semCredito: total } }, ano)
      : null;
    responder({ tipo: 'resultado', id, resultado: serializar(resultado), semCredito: serializar(semCredito), suposicoes });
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
      responder({ tipo: 'falha', mensagem: erro instanceof FalhaDownloadDadosError ? erro.message : 'Não foi possível preparar o simulador. Tente de novo.' });
    });
  } else calcular(p.id, p.respostas);
});
