/**
 * Import and export of the operation in the official API's formats, and the share link. A file
 * is read inside the browser; the link carries the request after `#`, which no server receives.
 */
import { JsonInvalidoError, lerJson } from '../engine/json.ts';
import { LeituraJsonError, lerOperacao, validarOperacao } from '../engine/entrada.ts';
import { paraTexto, type ObjetoJson } from './estado.ts';

/** Largest file the import accepts, in bytes. */
export const TAMANHO_MAXIMO_ARQUIVO = 1_000_000;

/** Longest fragment a share link may have; above it the screen offers the file instead. */
export const TAMANHO_MAXIMO_LINK = 4000;

/** Result of reading an imported request. */
export type Importacao = { ok: true; operacao: ObjetoJson } | { ok: false; mensagem: string };

/**
 * Reads an imported request the way the API reads a request body, so an invalid file gets the
 * same message the API would give, naming the field.
 * @param texto - Content of the file.
 * @returns The request kept as typed, or the official message.
 */
export function importarRequisicao(texto: string): Importacao {
  if (texto.length > TAMANHO_MAXIMO_ARQUIVO) return { ok: false, mensagem: 'Arquivo grande demais para uma requisição (limite de 1 MB).' };
  if (texto.trim() === '') return { ok: false, mensagem: 'O arquivo está vazio.' };
  let arvore;
  try {
    arvore = lerJson(texto);
    const violacoes = validarOperacao(lerOperacao(arvore));
    if (violacoes.length > 0) {
      return { ok: false, mensagem: `Um ou mais campos são inválidos - ${violacoes.map((v) => `[${v.campo}: ${v.mensagem}] `).join('')}`.trim() };
    }
  } catch (e) {
    if (e instanceof JsonInvalidoError) return { ok: false, mensagem: `JSON parse error: ${e.message}` };
    if (e instanceof LeituraJsonError) return { ok: false, mensagem: e.message };
    throw e;
  }
  return { ok: true, operacao: arvore as ObjetoJson };
}

/**
 * Name of an exported file.
 * @param tipo - The request or the official response.
 * @param agora - When it is exported.
 * @returns `calculanf-requisicao-YYYY-MM-DD.json` or `calculanf-resposta-YYYY-MM-DD.json`.
 */
export function nomeArquivo(tipo: 'requisicao' | 'resposta', agora: Date): string {
  const d = `${String(agora.getFullYear())}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;
  return `calculanf-${tipo}-${d}.json`;
}

/**
 * Content of the exported request: the official request format, numbers exactly as typed.
 * @param op - The operation.
 * @returns Indented JSON.
 */
export function exportarRequisicao(op: ObjetoJson): string {
  return `${paraTexto(op, '  ')}\n`;
}

/**
 * Content of the exported response: the ROC exactly as the engine returned it.
 * @param roc - The body of the engine's answer.
 * @returns Indented JSON.
 */
export function exportarResposta(roc: unknown): string {
  return `${JSON.stringify(roc, null, 2)}\n`;
}

const PREFIXO_LINK = 'op=';

/** Fragment prefix Continha uses to open the calculator with a product search (assistant-form-filling design, decision 8). */
const PREFIXO_BUSCA = 'busca=';

/**
 * The product search Continha asked for in the fragment (`#busca=notebook`).
 * @param fragmento - `location.hash`.
 * @returns The search text (at most 80 characters), or null when the fragment is not a search.
 */
export function lerBusca(fragmento: string): string | null {
  const f = fragmento.replace(/^#/, '');
  if (!f.startsWith(PREFIXO_BUSCA)) return null;
  let texto: string;
  try {
    texto = decodeURIComponent(f.slice(PREFIXO_BUSCA.length)).trim();
  } catch {
    return null;
  }
  return texto === '' ? null : texto.slice(0, 80);
}

function paraBase64Url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function deBase64Url(texto: string): Uint8Array {
  const b = atob(texto.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

async function transformar(bytes: Uint8Array, fluxo: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const saida = new Blob([bytes as BlobPart]).stream().pipeThrough(fluxo);
  return new Uint8Array(await new Response(saida).arrayBuffer());
}

/**
 * The fragment of a share link: the request compressed (deflate) in base64url.
 * @param op - The operation.
 * @returns `op=…`, or null when it would pass {@link TAMANHO_MAXIMO_LINK}.
 */
export async function fragmentoDoLink(op: ObjetoJson): Promise<string | null> {
  const comprimido = await transformar(new TextEncoder().encode(paraTexto(op)), new CompressionStream('deflate-raw'));
  const fragmento = PREFIXO_LINK + paraBase64Url(comprimido);
  return fragmento.length > TAMANHO_MAXIMO_LINK ? null : fragmento;
}

/**
 * Reads a share link's fragment back into the operation, through the same reading as an import.
 * @param fragmento - The part after `#`, with or without the `#`.
 * @returns The import result, or null when the fragment is not a link of this page.
 */
export async function lerFragmento(fragmento: string): Promise<Importacao | null> {
  const f = fragmento.replace(/^#/, '');
  if (!f.startsWith(PREFIXO_LINK)) return null;
  try {
    const bytes = await transformar(deBase64Url(f.slice(PREFIXO_LINK.length)), new DecompressionStream('deflate-raw'));
    return importarRequisicao(new TextDecoder().decode(bytes));
  } catch {
    return { ok: false, mensagem: 'O link está incompleto ou foi alterado. Peça um link novo a quem enviou.' };
  }
}
