/**
 * Public entry point of the tax engine: the in-browser equivalent of the official
 * `POST /api/calculadora/regime-geral`, answering with the same status, body and data headers.
 * Ports: src/main/java/br/gov/serpro/rtc/api/controller/CalculadoraTributoController.java,
 * src/main/java/br/gov/serpro/rtc/domain/service/CalculadoraService.java,
 * src/main/java/br/gov/serpro/rtc/domain/service/AvisoDadosSimuladosService.java,
 * src/main/java/br/gov/serpro/rtc/domain/service/VersaoAplicacaoService.java,
 * src/main/java/br/gov/serpro/rtc/api/exceptionhandler/ApiExceptionHandler.java
 */
import type { SqlJsStatic } from 'sql.js';
import { abrirBanco, type BancoDados } from '../data/db.ts';
import * as repo from '../data/lookups/repositorios.ts';
import { lerOperacao, LeituraJsonError, validarOperacao, type OperacaoInput } from './entrada.ts';
import { corpoProblema, ErroCalculadora, Erros, problema, problemaDeErro, type Problema } from './erros.ts';
import { JsonInvalidoError, lerJson } from './json.ts';
import { buscarValorRedutor, processarItem } from './processamento.ts';
import { rocJson, type Objeto, type ROC } from './saida.ts';

/** Version of the official application this engine reproduces (pom.xml of the pinned commit). */
export const VERSAO_APLICACAO_OFICIAL = '1.7.3';

/** An answer of the engine, shaped like the official API's HTTP response. */
export interface RespostaCalculo {
  status: number;
  /** JSON body: the ROC on success, a problem detail on error. */
  body: Record<string, unknown>;
  /** `x-calc-app-version`, `x-calc-db-version` and, when it applies, `x-warning-dados-simulados`. */
  headers: Record<string, string>;
  /** Which official data produced the answer; not part of the official response. */
  dataVersion: VersaoDados;
}

/** Identifies the official data an answer was calculated with. */
export interface VersaoDados {
  /** Commit of the Receita repository the database was built from (`version.json`). */
  upstreamCommit: string | null;
  /** Version of the official tables, read from the database, e.g. `V0074`. */
  versaoBaseDado: string | null;
  /** When the database was built, ISO 8601 (`version.json`). */
  buildDate: string | null;
}

/** The fields of the published `version.json` the engine reads. */
export interface RegistroVersao {
  upstreamCommit?: string;
  buildDate?: string;
}

/** The tax engine over one copy of the official database. */
export interface Engine {
  /**
   * Calculates CBS, IBS and Imposto Seletivo for an operation, as `POST /regime-geral` does.
   * @param entrada - The request body: JSON text, or an already parsed value.
   */
  calcularRegimeGeral(entrada: unknown): RespostaCalculo;
  /** Version of the official tables, e.g. `V0074`. */
  readonly versaoDados: string | null;
  /** Frees the database. */
  fechar(): void;
}

/** Options of {@link createEngine}. */
export interface OpcoesEngine {
  /** sql.js module, already initialized. */
  sqlJs: SqlJsStatic;
  /** Bytes of the official SQLite database (`calculadora.db`). */
  database: Uint8Array;
  /** Clock for the `timestamp` of error bodies; defaults to the current time. */
  agora?: () => Date;
  /** Value of `x-calc-app-version`; defaults to {@link VERSAO_APLICACAO_OFICIAL}. */
  versaoAplicacao?: string;
  /** Content of the data release's `version.json`, shown in {@link RespostaCalculo.dataVersion}. */
  versao?: RegistroVersao;
}

/** Spring's message when the request has no body. */
const CORPO_AUSENTE =
  'Required request body is missing: public org.springframework.http.ResponseEntity<br.gov.serpro.rtc.api.model.roc.ROCDomain> br.gov.serpro.rtc.api.controller.CalculadoraTributoController.calcularTributos(br.gov.serpro.rtc.api.model.input.OperacaoInput)';

/** AvisoDadosSimuladosService.getWarningDadosSimulados */
export function avisoDadosSimulados(op: OperacaoInput, data: string): number | null {
  if (data > '2026-12-31') return 6;
  const itens = op.itens ?? [];
  const ficticias = itens.some((i) => i.cst === '010' || i.cst === '220' || i.cst === '221');
  const impostoSeletivo = itens.some((i) => i.impostoSeletivo !== null);
  if (ficticias && data > '2025-12-31') return 5;
  if (data < '2027-01-01') return null;
  return impostoSeletivo ? 3 : 1;
}

/** CalculadoraService.calcularTributos */
function calcularTributos(db: BancoDados, op: OperacaoInput): ROC {
  if (op.uf === null) {
    const m = repo.buscarSiglaUfDoMunicipio(db, op.municipio as number);
    if (!m.encontrado) throw Erros.municipioNaoEncontrado(op.municipio);
    op.uf = m.siglaUf;
  }
  if (!repo.existeUf(db, op.uf)) throw Erros.ufNaoEncontrada(op.uf);
  const validacao = repo.validarMunicipio(db, op.municipio as number, op.uf);
  if (validacao === 1) throw Erros.municipioNaoEncontrado(op.municipio);
  if (validacao === 2) throw Erros.municipioNaoPertencente(op.municipio, op.uf);
  const data = op.dhFatoGerador ?? op.dataHoraEmissao;
  if (data === null) throw Erros.dataFatoGeradorNaoInformada();
  let tipoDfe: repo.TipoDfe | null = null;
  if (op.tpDoc !== null) {
    tipoDfe = repo.buscarTipoDfePorTipo(db, op.tpDoc, data);
    if (tipoDfe === null) throw Erros.tipoDfeNaoEncontrado(op.tpDoc, data);
    if (!tipoDfe.possuiTratamento) throw Erros.tipoDfeNaoTratado(tipoDfe.tipo, tipoDfe.sigla);
  }
  const objetos: Objeto[] = (op.itens ?? []).map((item) => ({
    nObj: item.numero,
    tribCalc: processarItem(db, op, item, data, tipoDfe),
    calculoSimulado: item.aliquotasNominais !== null,
  }));
  // Stable sort by item number, nulls first, as ObjetoDomain.compareTo.
  objetos.sort((a, b) => (a.nObj === b.nObj ? 0 : a.nObj === null ? -1 : b.nObj === null ? 1 : a.nObj - b.nObj));
  const g = op.gCompraGov;
  const oper = g === null ? null : { gCompraGov: { tpEnteGov: g.tpEnteGov, pRedutor: buscarValorRedutor(db, g.tpEnteGov, data), tpOperGov: g.tpOperGov } };
  return { oper, objetos };
}

/** Problem body for an exception that is not one of upstream's own (Exception handler, 500). */
function problemaInesperado(e: unknown): Problema {
  if (e instanceof repo.ResultadoNaoUnicoError) return problema('IncorrectResultSizeDataAccessException', 500, e.message);
  return problema('Exception', 500, e instanceof Error ? e.message : String(e));
}

/**
 * Opens the engine over the official database.
 * @param opcoes - sql.js, the database bytes and optional clock and version.
 * @returns The engine.
 */
export function createEngine(opcoes: OpcoesEngine): Engine {
  const db = abrirBanco(opcoes.sqlJs, opcoes.database);
  const agora = opcoes.agora ?? (() => new Date());
  const versaoDados = repo.buscarUltimaVersaoBaseDados(db);
  const versaoAplicacao = opcoes.versaoAplicacao ?? VERSAO_APLICACAO_OFICIAL;
  const dataVersion: VersaoDados = {
    upstreamCommit: opcoes.versao?.upstreamCommit ?? null,
    versaoBaseDado: versaoDados,
    buildDate: opcoes.versao?.buildDate ?? null,
  };
  const erro = (p: Problema): RespostaCalculo => ({ status: p.status, body: corpoProblema(p, agora()), headers: {}, dataVersion: { ...dataVersion } });

  return {
    versaoDados,
    fechar: () => {
      db.fechar();
    },
    calcularRegimeGeral(entrada) {
      let op: OperacaoInput;
      try {
        const texto = typeof entrada === 'string' ? entrada : JSON.stringify(entrada) as string | undefined;
        if (texto === undefined || texto.trim() === '') return erro(problema('HttpMessageNotReadableException', 400, CORPO_AUSENTE));
        op = lerOperacao(lerJson(texto));
      } catch (e) {
        if (e instanceof LeituraJsonError) return erro(problema('HttpMessageNotReadableException', 400, e.message));
        if (e instanceof JsonInvalidoError) return erro(problema('HttpMessageNotReadableException', 400, `JSON parse error: ${e.message}`));
        return erro(problemaInesperado(e));
      }
      const violacoes = validarOperacao(op);
      if (violacoes.length > 0) {
        const detalhe = `Um ou mais campos são inválidos - ${violacoes.map((v) => `[${v.campo}: ${v.mensagem}] `).join('')}`;
        return erro(problema('MethodArgumentNotValidException', 400, detalhe, 'Campos inválidos.'));
      }
      try {
        const roc = calcularTributos(db, op);
        const data = (op.dhFatoGerador ?? op.dataHoraEmissao) as string;
        const headers: Record<string, string> = { 'x-calc-app-version': versaoAplicacao };
        if (versaoDados !== null) headers['x-calc-db-version'] = versaoDados;
        const aviso = avisoDadosSimulados(op, data);
        if (aviso !== null) headers['x-warning-dados-simulados'] = String(aviso);
        return { status: 200, body: rocJson(roc), headers, dataVersion: { ...dataVersion } };
      } catch (e) {
        return erro(e instanceof ErroCalculadora ? problemaDeErro(e) : problemaInesperado(e));
      }
    },
  };
}
