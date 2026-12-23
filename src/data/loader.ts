/**
 * Downloads the official database and the SQLite runtime (sql.js WebAssembly) for one data
 * version, keeps them in the browser Cache Storage under that version, and reuses them on
 * later visits. When a new version is loaded, the caches of older versions are deleted.
 */

/** Prefix of the Cache Storage names used for data; the version follows it. */
export const PREFIXO_CACHE = 'calculanf-dados-';

/** Where to download one data version from. */
export interface FontesDados {
  /** Data version, e.g. the upstream commit or the release tag; names the cache. */
  versao: string;
  /** URL of `calculadora.db`. */
  urlBanco: string;
  /** URL of the sql.js `sql-wasm.wasm` runtime. */
  urlRuntime: string;
  /** SHA-256 (hex) of `calculadora.db`, from the published `version.json`; when given, the download is checked. */
  sha256Banco?: string | undefined;
}

/** The downloaded files. */
export interface DadosCarregados {
  versao: string;
  /** The SQLite database bytes, for `createEngine({ database })`. */
  banco: Uint8Array;
  /** The WebAssembly runtime, for `initSqlJs({ wasmBinary })`. */
  runtime: Uint8Array;
  /** True when both files came from the cache, with no network request. */
  doCache: boolean;
}

/** Browser APIs the loader uses; injected by tests. */
export interface AmbienteCarregamento {
  fetch: typeof fetch;
  /** Cache Storage; when absent (private mode, old browsers) files are downloaded every time. */
  caches?: CacheStorage | undefined;
  /** SHA-256 in hex of some bytes; defaults to `crypto.subtle`. */
  sha256?: ((bytes: Uint8Array) => Promise<string>) | undefined;
}

/**
 * Raised when a file cannot be downloaded. The message is meant for the visitor; calling
 * {@link carregarDados} again is the retry action.
 */
export class FalhaDownloadDadosError extends Error {
  /** Always true: the failure is about the network or the server, and a retry may succeed. */
  readonly podeTentarNovamente = true;
  /** The URL that failed. */
  readonly url: string;
  constructor(url: string, causa: string) {
    super('Não foi possível baixar os dados oficiais da calculadora. Verifique sua conexão e tente de novo.');
    this.name = 'FalhaDownloadDadosError';
    this.url = url;
    this.cause = causa;
  }
}

/** Raised when the official database does not match its published checksum, even after a fresh download. */
export class BancoCorrompidoError extends Error {
  /** True: a later retry may get an intact file. */
  readonly podeTentarNovamente = true;
  constructor() {
    super('Os dados oficiais baixados estão corrompidos. Tente de novo em alguns minutos.');
    this.name = 'BancoCorrompidoError';
  }
}

async function sha256Padrao(bytes: Uint8Array): Promise<string> {
  // A copy, so only the bytes of this view are hashed (not the whole underlying buffer).
  const resumo = await crypto.subtle.digest('SHA-256', bytes.slice());
  return [...new Uint8Array(resumo)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function ambientePadrao(): AmbienteCarregamento {
  return { fetch: globalThis.fetch.bind(globalThis), caches: 'caches' in globalThis ? globalThis.caches : undefined, sha256: sha256Padrao };
}

async function abrirCache(ambiente: AmbienteCarregamento, nome: string): Promise<Cache | null> {
  if (ambiente.caches === undefined) return null;
  try {
    return await ambiente.caches.open(nome);
  } catch {
    return null; // Storage blocked or full: work without a cache.
  }
}

async function baixar(ambiente: AmbienteCarregamento, cache: Cache | null, url: string, ignorarCache = false): Promise<{ bytes: Uint8Array; doCache: boolean }> {
  const guardada = ignorarCache ? undefined : await cache?.match(url);
  if (guardada !== undefined) return { bytes: new Uint8Array(await guardada.arrayBuffer()), doCache: true };

  let resposta: Response;
  try {
    resposta = await ambiente.fetch(url);
  } catch (e) {
    throw new FalhaDownloadDadosError(url, e instanceof Error ? e.message : String(e));
  }
  if (!resposta.ok) throw new FalhaDownloadDadosError(url, `HTTP ${String(resposta.status)}`);
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await resposta.arrayBuffer());
  } catch (e) {
    throw new FalhaDownloadDadosError(url, e instanceof Error ? e.message : String(e));
  }
  try {
    await cache?.put(url, new Response(bytes.slice()));
  } catch {
    // Quota exceeded: the file is still used for this visit.
  }
  return { bytes, doCache: false };
}

async function apagarVersoesAntigas(ambiente: AmbienteCarregamento, atual: string): Promise<void> {
  if (ambiente.caches === undefined) return;
  const caches = ambiente.caches;
  try {
    const nomes = await caches.keys();
    await Promise.all(nomes.filter((n) => n.startsWith(PREFIXO_CACHE) && n !== atual).map((n) => caches.delete(n)));
  } catch {
    // Cleaning is best effort.
  }
}

/**
 * Loads the database and the runtime of a data version, from the cache when present.
 * @param fontes - Version and URLs.
 * @param ambiente - Browser APIs; defaults to the global `fetch` and `caches`.
 * @returns The bytes of both files.
 * @throws FalhaDownloadDadosError when a file cannot be downloaded; call again to retry.
 * @throws BancoCorrompidoError when the database does not match sha256Banco after one fresh download.
 */
export async function carregarDados(fontes: FontesDados, ambiente: AmbienteCarregamento = ambientePadrao()): Promise<DadosCarregados> {
  const nome = PREFIXO_CACHE + fontes.versao;
  const cache = await abrirCache(ambiente, nome);
  // Both downloads run together; if the database fails first, the runtime error is not left unhandled.
  const pedidoRuntime = baixar(ambiente, cache, fontes.urlRuntime);
  pedidoRuntime.catch(() => undefined);
  let banco = await baixar(ambiente, cache, fontes.urlBanco);
  if (fontes.sha256Banco !== undefined) {
    const calcular = ambiente.sha256 ?? sha256Padrao;
    const esperado = fontes.sha256Banco.toLowerCase();
    if ((await calcular(banco.bytes)) !== esperado) {
      // Corrupted copy (cache or network): drop it and download once more, skipping the cache.
      await cache?.delete(fontes.urlBanco);
      banco = await baixar(ambiente, cache, fontes.urlBanco, true);
      if ((await calcular(banco.bytes)) !== esperado) {
        await cache?.delete(fontes.urlBanco);
        throw new BancoCorrompidoError();
      }
    }
  }
  const runtime = await pedidoRuntime;
  await apagarVersoesAntigas(ambiente, nome);
  return { versao: fontes.versao, banco: banco.bytes, runtime: runtime.bytes, doCache: banco.doCache && runtime.doCache };
}
