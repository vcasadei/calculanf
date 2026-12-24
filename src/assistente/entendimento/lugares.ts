import type { Token } from './texto.ts';
import type { Apelido, Trecho } from './negocio.ts';
import { normalizar } from './texto.ts';

/** One municipality as in `municipios.json`: IBGE code, name, state. */
export type Municipio = readonly [codigo: number, nome: string, uf: string];

/** The 27 Brazilian states: abbreviation and full name. */
export const ESTADOS: readonly { sigla: string; nome: string }[] = [
  { sigla: 'AC', nome: 'Acre' },
  { sigla: 'AL', nome: 'Alagoas' },
  { sigla: 'AP', nome: 'Amapá' },
  { sigla: 'AM', nome: 'Amazonas' },
  { sigla: 'BA', nome: 'Bahia' },
  { sigla: 'CE', nome: 'Ceará' },
  { sigla: 'DF', nome: 'Distrito Federal' },
  { sigla: 'ES', nome: 'Espírito Santo' },
  { sigla: 'GO', nome: 'Goiás' },
  { sigla: 'MA', nome: 'Maranhão' },
  { sigla: 'MT', nome: 'Mato Grosso' },
  { sigla: 'MS', nome: 'Mato Grosso do Sul' },
  { sigla: 'MG', nome: 'Minas Gerais' },
  { sigla: 'PA', nome: 'Pará' },
  { sigla: 'PB', nome: 'Paraíba' },
  { sigla: 'PR', nome: 'Paraná' },
  { sigla: 'PE', nome: 'Pernambuco' },
  { sigla: 'PI', nome: 'Piauí' },
  { sigla: 'RJ', nome: 'Rio de Janeiro' },
  { sigla: 'RN', nome: 'Rio Grande do Norte' },
  { sigla: 'RS', nome: 'Rio Grande do Sul' },
  { sigla: 'RO', nome: 'Rondônia' },
  { sigla: 'RR', nome: 'Roraima' },
  { sigla: 'SC', nome: 'Santa Catarina' },
  { sigla: 'SP', nome: 'São Paulo' },
  { sigla: 'SE', nome: 'Sergipe' },
  { sigla: 'TO', nome: 'Tocantins' },
];

/** What the sentence says about the place. */
export interface Lugar {
  uf: { sigla: string; origem: Trecho } | null;
  municipio: { codigo: number; nome: string; uf: string; origem: Trecho } | null;
  /** A city name present in more than one state, with no state in the sentence. */
  homonimo: { nome: string; origem: Trecho; opcoes: Municipio[] } | null;
  /** A capitalized name after a place cue that is no known city or state. */
  naoReconhecido: { texto: string; origem: Trecho } | null;
}

/**
 * Place cues: single-token and multi-token triggers.
 * The name starts at the token right after the cue ends.
 */
const CUE_TOKENS = ['em', 'de', 'no', 'na'];
const CUE_PHRASES = ['moro em', 'fica em', 'sediada em', 'sediado em', 'cidade de'];

/**
 * Finds all cue positions in the token list.
 * @param tokens - The token list.
 * @returns An array of { start, end } where start is the first cue token index
 *          and end is the index of the first token after the cue.
 */
function getCuePositions(tokens: readonly Token[]): { start: number; end: number }[] {
  const positions: { start: number; end: number }[] = [];

  // Check multi-token cues first (longer cues win)
  for (const phrase of CUE_PHRASES) {
    const words = normalizar(phrase).split(/\s+/);
    for (let i = 0; i + words.length <= tokens.length; i++) {
      if (words.every((w, j) => tokens[i + j]?.texto === w)) {
        positions.push({ start: i, end: i + words.length });
      }
    }
  }

  // Check single-token cues
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens.at(i);
    if (t && CUE_TOKENS.includes(t.texto)) {
      positions.push({ start: i, end: i + 1 });
    }
  }

  return positions;
}

/**
 * Checks if a sentence may name a place, so the caller downloads the municipality list.
 * @param frase - The original sentence.
 * @param tokens - The token list from tokenizar.
 * @returns True if the sentence may contain a place reference.
 */
export function temCandidatoDeLugar(frase: string, tokens: readonly Token[]): boolean {
  // Check for uppercase 2-letter state abbreviation anywhere in the sentence
  for (const token of tokens) {
    if (token.texto.length === 2) {
      const original = frase.slice(token.inicio, token.fim);
      if (original === original.toUpperCase() && ESTADOS.some((e) => e.sigla === original)) {
        return true;
      }
    }
  }

  // Check for a non-number, non-punctuation token after a cue
  const cues = getCuePositions(tokens);
  for (const cue of cues) {
    for (let i = cue.end; i < tokens.length; i++) {
      const t = tokens.at(i);
      if (t === undefined) break;
      const texto = t.texto;
      // Stop at punctuation
      if (texto === '.' || texto === ',' || texto === ';' || texto === '?' || texto === '!') break;
      // A word token after a cue is a candidate
      if (texto.length > 0 && !/^\d/.test(texto)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * The comparison key of a place name: normalized, without spaces, hyphens and apostrophes
 * ("Sant'Ana do Livramento" and "Santana do Livramento" give the same key).
 * @param nome - The name.
 * @returns The key.
 */
function chave(nome: string): string {
  return normalizar(nome).replace(/[\s'’-]/g, '');
}

const indices = new WeakMap<readonly Municipio[], Map<string, Municipio[]>>();

/**
 * The municipalities by name key, built once per list.
 * @param municipios - The municipality list.
 * @returns The index.
 */
function indice(municipios: readonly Municipio[]): Map<string, Municipio[]> {
  const pronto = indices.get(municipios);
  if (pronto !== undefined) return pronto;
  const novo = new Map<string, Municipio[]>();
  for (const m of municipios) {
    const k = chave(m[1]);
    novo.set(k, [...(novo.get(k) ?? []), m]);
  }
  indices.set(municipios, novo);
  return novo;
}

const MAX_TOKENS = 6;
const NAO_E_LUGAR = new Set(['presumido', 'real', 'simples', 'lucro', 'mei', 'janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']);
/** Words that make the "de" after them a place ("sou de", "moradora de"). */
const DE_LUGAR = new Set(['sou', 'somos', 'moro', 'morador', 'moradora', 'moradores', 'natural', 'aqui', 'venho', 'vim', 'cidade', 'interior', 'regiao', 'sediada', 'sediado']);
const PISTAS_DE_NOME_NOVO = new Set(['em', 'moro em', 'fica em']);

/**
 * The longest run of tokens starting at `inicio` whose key is in a set of names.
 * @param tokens - The token list.
 * @param inicio - The index of the first token.
 * @param achar - Looks a key up; returns the match or undefined.
 * @returns The match and the number of tokens, or null.
 */
function maisLongoEm<T>(tokens: readonly Token[], inicio: number, achar: (k: string) => T | undefined): { valor: T; count: number } | null {
  const resto = tokens.length - inicio;
  for (let n = resto < MAX_TOKENS ? resto : MAX_TOKENS; n >= 1; n--) {
    const valor = achar(chave(tokens.slice(inicio, inicio + n).map((t) => t.texto).join('')));
    if (valor !== undefined) return { valor, count: n };
  }
  return null;
}

/**
 * Reads the state and the city from the sentence.
 * @param frase - The original sentence.
 * @param tokens - The token list from tokenizar.
 * @param municipios - The municipality list.
 * @param apelidos - The city nickname list.
 * @returns The extracted place information.
 */
export function lerLugar(frase: string, tokens: readonly Token[], municipios: readonly Municipio[], apelidos: readonly Apelido[]): Lugar {
  const result: Lugar = { uf: null, municipio: null, homonimo: null, naoReconhecido: null };
  const trecho = (i: number, n: number): Trecho => ({ inicio: (tokens[i] as Token).inicio, fim: (tokens[i + n - 1] as Token).fim });
  const reconhecidos = new Set<number>();
  const marcar = (i: number, n: number): void => { for (let k = i; k < i + n; k++) reconhecidos.add(k); };
  const cues = getCuePositions(tokens);
  const estados = new Map(ESTADOS.map((e) => [chave(e.nome), e]));
  const porApelido = new Map(apelidos.map((ap) => [chave(ap.termo), ap.municipio]));
  const porCodigo = (codigo: number): Municipio | undefined => municipios.find((m) => m[0] === codigo);
  const idx = indice(municipios);

  // Rule 2: an uppercase state abbreviation anywhere.
  tokens.forEach((t, i) => {
    const original = frase.slice(t.inicio, t.fim);
    if (result.uf === null && original.length === 2 && original === original.toUpperCase() && ESTADOS.some((e) => e.sigla === original)) {
      result.uf = { sigla: original, origem: trecho(i, 1) };
      marcar(i, 1);
    }
  });

  // Rule 2 too: a lowercase abbreviation said as a state ("estado de sp", "interior de mg").
  tokens.forEach((t, i) => {
    const sigla = t.texto.toUpperCase();
    const antes = [tokens[i - 2]?.texto, tokens[i - 1]?.texto];
    if (result.uf === null && ESTADOS.some((e) => e.sigla === sigla) && ['estado', 'interior'].includes(antes[0] ?? '') && ['de', 'do'].includes(antes[1] ?? '')) {
      result.uf = { sigla, origem: trecho(i, 1) };
      marcar(i, 1);
    }
  });

  // Rule 4 (anywhere): a token that is a whole nickname.
  tokens.forEach((t, i) => {
    const codigo = porApelido.get(chave(t.texto));
    const m = codigo === undefined ? undefined : porCodigo(codigo);
    if (result.municipio === null && m !== undefined) {
      result.municipio = { codigo: m[0], nome: m[1], uf: m[2], origem: trecho(i, 1) };
      result.uf = { sigla: m[2], origem: trecho(i, 1) };
      marcar(i, 1);
    }
  });

  // Rules 3 and 5: a state or a city name right after a cue.
  for (const cue of cues) {
    if (cue.end >= tokens.length || reconhecidos.has(cue.end)) continue;
    const estado = maisLongoEm(tokens, cue.end, (k) => estados.get(k));
    const cidade = maisLongoEm(tokens, cue.end, (k) => idx.get(k));
    if (estado !== null && (cidade === null || estado.count >= cidade.count)) {
      result.uf ??= { sigla: estado.valor.sigla, origem: trecho(cue.end, estado.count) };
      marcar(cue.end, estado.count);
      continue;
    }
    if (cidade === null || result.municipio !== null || result.homonimo !== null) continue;
    // After a bare "de", one lowercase word is a thing, not a place ("vendas de pimenta" is no
    // Pimenta, MG): it needs a capital letter, a name of two words or more, or a place word before
    // the "de" ("sou de curitiba", "morador de curitiba").
    const inicioNome = tokens[cue.end]?.inicio ?? 0;
    const minuscula = frase.charAt(inicioNome) === frase.charAt(inicioNome).toLowerCase();
    const antesDoDe = tokens[cue.start - 1]?.texto ?? '';
    if (tokens[cue.start]?.texto === 'de' && cue.end - cue.start === 1 && cidade.count === 1 && minuscula && !DE_LUGAR.has(antesDoDe)) continue;
    const origem = trecho(cue.end, cidade.count);
    marcar(cue.end, cidade.count);
    const opcoes = cidade.valor;
    const doEstado = result.uf === null ? [] : opcoes.filter((m) => m[2] === result.uf?.sigla);
    const unico = opcoes.length === 1 ? opcoes[0] : doEstado.length === 1 ? doEstado[0] : undefined;
    if (unico !== undefined) {
      result.municipio = { codigo: unico[0], nome: unico[1], uf: unico[2], origem };
      result.uf ??= { sigla: unico[2], origem };
    } else {
      result.homonimo = { nome: frase.slice(origem.inicio, origem.fim), origem, opcoes };
    }
  }

  // Rule 6: a capitalized word after "em", "moro em" or "fica em" that nothing recognized.
  for (const cue of cues) {
    const pista = tokens.slice(cue.start, cue.end).map((t) => t.texto).join(' ');
    const t = tokens[cue.end];
    if (!PISTAS_DE_NOME_NOVO.has(pista) || t === undefined || reconhecidos.has(cue.end) || NAO_E_LUGAR.has(t.texto)) continue;
    const original = frase.slice(t.inicio, t.fim);
    if (/^\p{Lu}/u.test(original)) {
      result.naoReconhecido = { texto: original, origem: trecho(cue.end, 1) };
      break;
    }
  }
  return result;
}
