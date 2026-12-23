/**
 * Starts the official engine inside a Web Worker: downloads the official database (cached by
 * version, `src/data/loader.ts`), reads the municipalities and builds the engine. Shared by the
 * workers of the comparison and of the small business simulator.
 */
import initSqlJs from 'sql.js';
import { abrirBanco, type BancoDados } from '../data/db.ts';
import { carregarDados } from '../data/loader.ts';
import { createEngine, type Engine } from '../engine/index.ts';
import type { Opcao } from '../lib/simulador.ts';

interface Atual {
  versao: string;
  banco: string;
  runtime: string;
  info: string;
}

/** The engine and the municipalities of each state. */
export interface MotorPronto {
  motor: Engine;
  municipios: Map<string, Opcao[]>;
  /** The database open for lookups, when asked for. */
  banco: BancoDados | null;
}

/**
 * Downloads the data published with the site and starts the engine.
 * @param comBanco - Also keep a read-only copy of the database open for code lookups.
 * @returns The engine and the municipalities by state.
 * @throws {FalhaDownloadDadosError} When the database cannot be downloaded.
 */
export async function prepararMotor(comBanco = false): Promise<MotorPronto> {
  const atual = (await (await fetch('/dados/atual.json')).json()) as Atual;
  const versao = (await fetch(atual.info).then((r) => r.json()).catch(() => ({}))) as { upstreamCommit?: string; buildDate?: string; sha256?: string };
  const arquivos = await carregarDados({ versao: atual.versao, urlBanco: atual.banco, urlRuntime: atual.runtime, sha256Banco: versao.sha256 });
  const runtime = arquivos.runtime.buffer.slice(arquivos.runtime.byteOffset, arquivos.runtime.byteOffset + arquivos.runtime.byteLength) as ArrayBuffer;
  const sqlJs = await initSqlJs({ wasmBinary: runtime });
  // sql.js changes the array it receives, so each database gets its own copy.
  const db = new sqlJs.Database(Uint8Array.from(arquivos.banco));
  const linhas = db.exec('select u.UF_SIGLA, m.MUNI_CD, m.MUNI_NOME from MUNICIPIO m join UF u on u.UF_CD = m.MUNI_UF_CD where m.MUNI_FIM_VIGENCIA is null order by m.MUNI_NOME')[0]?.values ?? [];
  db.close();
  const municipios = new Map<string, Opcao[]>();
  for (const [uf, cd, nome] of linhas) {
    const lista = municipios.get(String(uf)) ?? [];
    lista.push({ valor: String(cd), rotulo: String(nome) });
    municipios.set(String(uf), lista);
  }
  const banco = comBanco ? abrirBanco(sqlJs, Uint8Array.from(arquivos.banco)) : null;
  return { motor: createEngine({ sqlJs, database: Uint8Array.from(arquivos.banco), versao }), municipios, banco };
}
