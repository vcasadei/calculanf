/**
 * Optional "Preencher com meu CNPJ" (spec `cnpj-prefill`, design decision 10): check digits,
 * the lookup in BrasilAPI only when the visitor clicks, and a parser that keeps only company
 * facts, so partners, address, phone and e-mail never reach the page.
 */
import type { Respostas } from '../lib/simulador.ts';

/** BrasilAPI's CNPJ endpoint (sends `access-control-allow-origin: *`). */
export const URL_BRASILAPI = 'https://brasilapi.com.br/api/cnpj/v1/';
/** The lookup is cancelled after this many milliseconds. */
export const TEMPO_LIMITE_MS = 8000;

/**
 * A CNPJ without punctuation, in capitals (the alphanumeric CNPJ accepts letters).
 * @param texto - What the visitor typed.
 * @returns Only the letters and digits, uppercased.
 */
export function normalizarCnpj(texto: string): string {
  return texto.toUpperCase().replace(/[^0-9A-Z]/g, '');
}

function digito(base: string, pesos: readonly number[]): number {
  let soma = 0;
  for (let i = 0; i < base.length; i++) soma += ((base.codePointAt(i) ?? 48) - 48) * (pesos[i] ?? 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

const PESOS_1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

/**
 * Checks the format and the two check digits, numeric or alphanumeric (IN RFB 2.119/2022,
 * Anexo XV, included by IN RFB 2.229/2024): each character counts as its code minus 48.
 * @param texto - The CNPJ, with or without punctuation.
 * @returns True when the CNPJ is well formed.
 */
export function cnpjValido(texto: string): boolean {
  const c = normalizarCnpj(texto);
  if (!/^[0-9A-Z]{12}\d{2}$/.test(c) || /^(.)\1{13}$/.test(c)) return false;
  const d1 = digito(c.slice(0, 12), PESOS_1);
  const d2 = digito(c.slice(0, 12) + String(d1), PESOS_2);
  return c.endsWith(`${String(d1)}${String(d2)}`);
}

/** The company facts the simulator shows and can fill (nothing personal). */
export interface DadosCnpj {
  simples: boolean | null;
  dataOpcaoSimples: string | null;
  mei: boolean | null;
  dataOpcaoMei: string | null;
  cnae: { codigo: number; descricao: string };
  cnaesSecundarios: { codigo: number; descricao: string }[];
  naturezaJuridica: string;
  porte: string | null;
  municipio: string;
  uf: string;
  codigoMunicipioIbge: number | null;
  /** Declared taxation of past years (empty for Simples companies, which file no ECF). */
  regimeTributario: { ano: number; forma: string }[];
}

type Bruto = Record<string, unknown>;
const ehTexto = (v: unknown): v is string => typeof v === 'string';
const ehNumero = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const boolOuNulo = (v: unknown): v is boolean | null => v === null || typeof v === 'boolean';
const textoOuNulo = (v: unknown): v is string | null => v === null || ehTexto(v);

/**
 * What in a response does not match the fields the site uses (the contract the weekly check watches).
 * @param json - The parsed response.
 * @returns The problems, empty when the format is the expected one.
 */
export function problemasDeFormato(json: unknown): string[] {
  if (typeof json !== 'object' || json === null || Array.isArray(json)) return ['a resposta não é um objeto'];
  const o = json as Bruto;
  const p: string[] = [];
  const exigir = (campo: string, ok: (v: unknown) => boolean, tipo: string): void => {
    if (!ok(o[campo])) p.push(`${campo}: esperado ${tipo}`);
  };
  exigir('opcao_pelo_simples', boolOuNulo, 'boolean ou null');
  exigir('opcao_pelo_mei', boolOuNulo, 'boolean ou null');
  exigir('data_opcao_pelo_simples', textoOuNulo, 'texto ou null');
  exigir('data_opcao_pelo_mei', textoOuNulo, 'texto ou null');
  exigir('cnae_fiscal', ehNumero, 'número');
  exigir('cnae_fiscal_descricao', ehTexto, 'texto');
  exigir('natureza_juridica', ehTexto, 'texto');
  exigir('porte', textoOuNulo, 'texto ou null');
  exigir('municipio', ehTexto, 'texto');
  exigir('uf', ehTexto, 'texto');
  exigir('codigo_municipio_ibge', (v) => v === null || ehNumero(v), 'número ou null');
  exigir('cnaes_secundarios', (v) => v === null || (Array.isArray(v) && v.every((x) => typeof x === 'object' && x !== null && ehNumero((x as Bruto).codigo) && ehTexto((x as Bruto).descricao))), 'lista de {codigo, descricao}');
  exigir('regime_tributario', (v) => v === null || v === undefined || (Array.isArray(v) && v.every((x) => typeof x === 'object' && x !== null && ehNumero((x as Bruto).ano) && ehTexto((x as Bruto).forma_de_tributacao))), 'lista de {ano, forma_de_tributacao}');
  return p;
}

/**
 * Reads a BrasilAPI response into the company facts, discarding everything else: partners (qsa),
 * company name, address, phone and e-mail are never copied.
 * @param json - The parsed response.
 * @returns The facts, or null when the format is not the expected one.
 */
export function lerResposta(json: unknown): DadosCnpj | null {
  if (problemasDeFormato(json).length > 0) return null;
  const o = json as Bruto;
  const lista = (v: unknown): Bruto[] => (Array.isArray(v) ? (v as Bruto[]) : []);
  return {
    simples: o.opcao_pelo_simples as boolean | null,
    dataOpcaoSimples: o.data_opcao_pelo_simples as string | null,
    mei: o.opcao_pelo_mei as boolean | null,
    dataOpcaoMei: o.data_opcao_pelo_mei as string | null,
    cnae: { codigo: o.cnae_fiscal as number, descricao: o.cnae_fiscal_descricao as string },
    cnaesSecundarios: lista(o.cnaes_secundarios).filter((x) => x.codigo !== 0).map((x) => ({ codigo: x.codigo as number, descricao: x.descricao as string })),
    naturezaJuridica: o.natureza_juridica as string,
    porte: o.porte as string | null,
    municipio: o.municipio as string,
    uf: o.uf as string,
    codigoMunicipioIbge: o.codigo_municipio_ibge as number | null,
    regimeTributario: lista(o.regime_tributario).map((x) => ({ ano: x.ano as number, forma: x.forma_de_tributacao as string })),
  };
}

/** The outcome of a lookup. */
export type ResultadoConsulta =
  | { tipo: 'ok'; dados: DadosCnpj }
  | { tipo: 'invalido' | 'nao-encontrado' | 'limite' | 'indisponivel' | 'formato' | 'offline' };

/** The message of each failure (spec: Lookup failures never block the simulator). */
export const MENSAGENS_CNPJ: Record<Exclude<ResultadoConsulta['tipo'], 'ok'>, string> = {
  'invalido': 'CNPJ inválido, confira os números',
  'nao-encontrado': 'Não encontramos nenhuma empresa com esse CNPJ. Confira o número.',
  'limite': 'Muitas consultas foram feitas agora. Tente de novo em alguns minutos.',
  'indisponivel': 'Não conseguimos consultar o CNPJ agora. Preencha manualmente ou tente de novo mais tarde',
  'formato': 'Não conseguimos consultar o CNPJ agora. Preencha manualmente ou tente de novo mais tarde',
  'offline': 'Parece que você está sem internet. O simulador continua funcionando: preencha manualmente.',
};

/** What the lookup needs from the browser, injected so tests can replace it. */
export interface Ambiente {
  fetch: (url: string, init: { signal: AbortSignal }) => Promise<{ status: number; json: () => Promise<unknown> }>;
  online: () => boolean;
  tempoLimiteMs?: number;
}

/**
 * Looks the CNPJ up once, after checking it. Never throws: every failure is a plain outcome.
 * @param texto - The CNPJ typed by the visitor.
 * @param amb - fetch, connectivity and the time limit.
 * @returns The company facts or the reason it failed.
 */
export async function consultarCnpj(texto: string, amb: Ambiente): Promise<ResultadoConsulta> {
  if (!cnpjValido(texto)) return { tipo: 'invalido' };
  if (!amb.online()) return { tipo: 'offline' };
  const controle = new AbortController();
  const relogio = setTimeout(() => { controle.abort(); }, amb.tempoLimiteMs ?? TEMPO_LIMITE_MS);
  try {
    const r = await amb.fetch(URL_BRASILAPI + normalizarCnpj(texto), { signal: controle.signal });
    if (r.status === 404) return { tipo: 'nao-encontrado' };
    if (r.status === 400) return { tipo: 'invalido' };
    if (r.status === 429) return { tipo: 'limite' };
    if (r.status !== 200) return { tipo: 'indisponivel' };
    const dados = lerResposta(await r.json());
    return dados === null ? { tipo: 'formato' } : { tipo: 'ok', dados };
  } catch {
    return { tipo: amb.online() ? 'indisponivel' : 'offline' };
  } finally {
    clearTimeout(relogio);
  }
}

/**
 * The answers the facts can fill, after the visitor confirms: state, municipality and how the
 * company pays taxes today (left empty for Lucro Real, which this simulator does not cover). The Simples annex is not filled: no official table maps a CNAE to an
 * annex (it follows the kind of revenue), so it comes from the profile.
 * @param d - The company facts.
 * @returns The answers to merge.
 */
export function respostasDoCnpj(d: DadosCnpj): Respostas {
  const r: Respostas = { uf: d.uf };
  if (d.codigoMunicipioIbge !== null) r.municipio = String(d.codigoMunicipioIbge);
  const ultimo = [...d.regimeTributario].sort((a, b) => b.ano - a.ano)[0];
  if (d.mei === true) r.regimeAtual = 'mei';
  else if (d.simples === true) r.regimeAtual = 'simples';
  else if (ultimo !== undefined && ultimo.forma.toUpperCase().includes('PRESUMIDO')) r.regimeAtual = 'presumido';
  return r;
}
