/**
 * Web Worker of the comparison: downloads the official database (cached by version), starts the
 * official engine and runs each comparison off the page's main thread, so typing never waits for
 * the calculation (task 10.4: one comparison takes about 100 ms or more).
 */
import initSqlJs from 'sql.js';
import { comparar } from '../../comparativo/comparar.ts';
import { dadosOficiais } from '../../comparativo/dados/index.ts';
import { criarCalculoNovo, MotorRecusouError } from '../../comparativo/novo.ts';
import { converterRespostas, perguntasComparativo } from '../../comparativo/perguntas.ts';
import { carregarDados, FalhaDownloadDadosError } from '../../data/loader.ts';
import { createEngine, type Engine } from '../../engine/index.ts';
import { serializar } from '../../lib/serializar.ts';
import type { Opcao, Respostas } from '../../lib/simulador.ts';

/** What the page asks. */
export type Pedido = { tipo: 'preparar' } | { tipo: 'calcular'; id: number; respostas: Respostas };

/** What the worker answers. */
export type Resposta =
  | { tipo: 'pronto'; municipios: [string, Opcao[]][]; versaoBanco: string | null }
  | { tipo: 'falha'; mensagem: string }
  | { tipo: 'resultado'; id: number; resultado: unknown; suposicoes: string[] }
  | { tipo: 'vazio'; id: number }
  | { tipo: 'problema'; id: number; mensagem: string };

interface Atual {
  versao: string;
  banco: string;
  runtime: string;
  info: string;
}

const dados = dadosOficiais();
let motor: Engine | null = null;
let municipios = new Map<string, Opcao[]>();

const responder = (r: Resposta): void => { (self as unknown as { postMessage: (m: Resposta) => void }).postMessage(r); };

async function preparar(): Promise<void> {
  const atual = (await (await fetch('/dados/atual.json')).json()) as Atual;
  const arquivos = await carregarDados({ versao: atual.versao, urlBanco: atual.banco, urlRuntime: atual.runtime });
  const runtime = arquivos.runtime.buffer.slice(arquivos.runtime.byteOffset, arquivos.runtime.byteOffset + arquivos.runtime.byteLength) as ArrayBuffer;
  const sqlJs = await initSqlJs({ wasmBinary: runtime });
  const versao = (await fetch(atual.info).then((r) => r.json()).catch(() => ({}))) as { upstreamCommit?: string; buildDate?: string };
  // sql.js changes the array it receives, so each database gets its own copy.
  const db = new sqlJs.Database(Uint8Array.from(arquivos.banco));
  const linhas = db.exec('select u.UF_SIGLA, m.MUNI_CD, m.MUNI_NOME from MUNICIPIO m join UF u on u.UF_CD = m.MUNI_UF_CD where m.MUNI_FIM_VIGENCIA is null order by m.MUNI_NOME')[0]?.values ?? [];
  db.close();
  municipios = new Map();
  for (const [uf, cd, nome] of linhas) {
    const lista = municipios.get(String(uf)) ?? [];
    lista.push({ valor: String(cd), rotulo: String(nome) });
    municipios.set(String(uf), lista);
  }
  motor = createEngine({ sqlJs, database: Uint8Array.from(arquivos.banco), versao });
  responder({ tipo: 'pronto', municipios: [...municipios], versaoBanco: motor.versaoDados });
}

function calcular(id: number, respostas: Respostas): void {
  if (motor === null) return;
  const perguntas = perguntasComparativo((uf) => municipios.get(uf) ?? [], dados);
  const { entrada, suposicoes } = converterRespostas(perguntas, respostas, dados);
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
      responder({ tipo: 'falha', mensagem: erro instanceof FalhaDownloadDadosError ? erro.message : 'Não foi possível preparar a calculadora. Tente de novo.' });
    });
  } else calcular(p.id, p.respostas);
});
