/**
 * Web Worker of the item calculator (design decision 1): downloads the official database
 * (cached by version), starts the engine and runs each operation in one engine call; it also
 * searches the official code lists, which stay here so the page never holds them.
 */
import { BancoCorrompidoError, FalhaDownloadDadosError } from '../../data/loader.ts';
import type { RespostaCalculo } from '../../engine/index.ts';
import type { ResultadoBusca } from '../../itens/busca-codigos.ts';
import type { DetalheClassificacao } from '../../itens/consultas.ts';
import { criarTrabalho, type PedidoBusca, type Trabalho } from '../../itens/trabalho.ts';
import type { Opcao } from '../../lib/simulador.ts';
import { prepararMotor } from '../preparar-motor.ts';

/** What the page asks. */
export type Pedido =
  | { tipo: 'preparar' }
  | { tipo: 'calcularItens'; id: number; requisicao: string }
  | ({ tipo: 'buscarCodigos'; id: number } & PedidoBusca)
  | { tipo: 'detalhar'; id: number; data: string; codigos: string[] };

/** What the worker answers. */
export type Resposta =
  | { tipo: 'pronto'; municipios: [string, Opcao[]][]; versaoBanco: string | null }
  | { tipo: 'falha'; mensagem: string }
  | { tipo: 'calculo'; id: number; resposta: RespostaCalculo }
  | { tipo: 'busca'; id: number; resultado: ResultadoBusca<DetalheClassificacao> | ResultadoBusca<{ codigo: string; descricao: string }> }
  | { tipo: 'detalhes'; id: number; detalhes: DetalheClassificacao[] };

let trabalho: Trabalho | null = null;

const responder = (r: Resposta): void => { (self as unknown as { postMessage: (m: Resposta) => void }).postMessage(r); };

async function preparar(): Promise<void> {
  const pronto = await prepararMotor(true);
  if (pronto.banco === null) throw new Error('banco não aberto');
  trabalho = criarTrabalho(pronto.motor, pronto.banco);
  responder({ tipo: 'pronto', municipios: [...pronto.municipios], versaoBanco: pronto.motor.versaoDados });
}

self.addEventListener('message', (e: MessageEvent<Pedido>) => {
  const p = e.data;
  if (p.tipo === 'preparar') {
    preparar().catch((erro: unknown) => {
      responder({ tipo: 'falha', mensagem: erro instanceof FalhaDownloadDadosError || erro instanceof BancoCorrompidoError ? erro.message : 'Não foi possível preparar a calculadora. Tente de novo.' });
    });
    return;
  }
  if (trabalho === null) return;
  if (p.tipo === 'calcularItens') responder({ tipo: 'calculo', id: p.id, resposta: trabalho.calcular(p.requisicao) });
  else if (p.tipo === 'buscarCodigos') responder({ tipo: 'busca', id: p.id, resultado: trabalho.buscar(p) });
  else responder({ tipo: 'detalhes', id: p.id, detalhes: trabalho.detalhar(p.data, p.codigos) });
});
