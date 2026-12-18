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

function ambientePadrao(): AmbienteCarregamento {
  return { fetch: globalThis.fetch.bind(globalThis), caches: 'caches' in globalThis ? globalThis.caches : undefined };
}

async function abrirCache(ambiente: AmbienteCarregamento, nome: string): Promise<Cache | null> {
  if (ambiente.caches === undefined) return null;
  try {
    return await ambiente.caches.open(nome);
  } catch {
    return null; // Storage blocked or full: work without a cache.
  }
}

async function baixar(ambiente: AmbienteCarregamento, cache: Cache | null, url: string): Promise<{ bytes: Uint8Array; doCache: boolean }> {
  const guardada = await cache?.match(url);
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
 */
export async function carregarDados(fontes: FontesDados, ambiente: AmbienteCarregamento = ambientePadrao()): Promise<DadosCarregados> {
  const nome = PREFIXO_CACHE + fontes.versao;
  const cache = await abrirCache(ambiente, nome);
  const [banco, runtime] = await Promise.all([baixar(ambiente, cache, fontes.urlBanco), baixar(ambiente, cache, fontes.urlRuntime)]);
  await apagarVersoesAntigas(ambiente, nome);
  return { versao: fontes.versao, banco: banco.bytes, runtime: runtime.bytes, doCache: banco.doCache && runtime.doCache };
}
