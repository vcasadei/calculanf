/**
 * What Continha needs in the browser to understand a sentence and fill a form: the reviewed word
 * list, the official data, the municipality list downloaded on demand, and where "Preencher" goes
 * (design decisions 5, 8 and 12). Loaded with `import()` only when the visitor sends a sentence.
 */
import { valorEm } from '../../comparativo/dados.ts';
import { dadosOficiais } from '../../comparativo/dados/index.ts';
import { perguntasComparativo } from '../../comparativo/perguntas.ts';
import { perguntasEmpresa } from '../../empresa/perguntas.ts';
import type { ContextoPagina } from '../../lib/contexto-pagina.ts';
import { codificarRespostas, faltando, type Opcao, type Pergunta, type Respostas } from '../../lib/simulador.ts';
import { perguntasPme } from '../../pme/perguntas.ts';
import palavras from '../palavras.json' with { type: 'json' };
import { entender, type DadosEntender, type Entendimento } from './entender.ts';
import type { Simulador } from './escolha.ts';
import type { Municipio } from './lugares.ts';
import type { Escolhas } from './recibo.ts';

/** The page of each simulator. */
export const ROTAS: Readonly<Record<Exclude<Simulador, 'itens'>, string>> = {
  pme: '/simulador-pme',
  empresa: '/simulador-empresa',
  comparativo: '/comparativo',
};

/** The item calculator's page. */
export const ROTA_ITENS = '/calculadora-itens';

/**
 * The simulator a page shows.
 * @param caminho - The page's path.
 * @returns The simulator, or null on any other page.
 */
export function simuladorDaPagina(caminho: string): Exclude<Simulador, 'itens'> | null {
  const limpo = caminho.replace(/\/+$/, '');
  const achado = (Object.entries(ROTAS) as [Exclude<Simulador, 'itens'>, string][]).find(([, rota]) => rota === limpo);
  return achado === undefined ? null : achado[0];
}

/**
 * Each simulator's questions, with the municipality options from the downloaded list.
 * @param municipios - The municipality list, or null while not downloaded.
 * @returns A function giving one simulator's questions.
 */
export function perguntasDosSimuladores(municipios: readonly Municipio[] | null): (s: Exclude<Simulador, 'itens'>) => readonly Pergunta[] {
  const dados = dadosOficiais();
  const porUf = (uf: string): Opcao[] => (municipios ?? []).filter((m) => m[2] === uf).map((m) => ({ valor: String(m[0]), rotulo: m[1] }));
  const cache = new Map<Exclude<Simulador, 'itens'>, readonly Pergunta[]>();
  return (s) => {
    const pronto = cache.get(s);
    if (pronto !== undefined) return pronto;
    const novo = s === 'pme' ? perguntasPme(porUf, dados) : s === 'empresa' ? perguntasEmpresa(porUf, dados) : perguntasComparativo(porUf, dados);
    cache.set(s, novo);
    return novo;
  };
}

/**
 * Everything `entender` needs in the browser.
 * @param municipios - The municipality list, or null while not downloaded.
 * @param contexto - The page context.
 * @param hoje - Today, YYYY-MM-DD, for the Simples limit in force.
 * @returns The data.
 */
export function dadosDoNavegador(municipios: readonly Municipio[] | null, contexto: ContextoPagina | null, hoje: string): DadosEntender {
  const limite = valorEm(dadosOficiais().simples.limite, hoje);
  if (limite === null) throw new Error(`Sem limite do Simples em ${hoje}`);
  return {
    palavras,
    municipios,
    perguntasDe: perguntasDosSimuladores(municipios),
    limiteSimples: limite.valor,
    contexto,
  };
}

let municipiosBaixados: Promise<Municipio[]> | null = null;

/**
 * Downloads `municipios.json` once (its path is in `atual.json`); a failed download can be retried.
 * @param buscar - The fetch function (the page's `fetch`).
 * @returns The municipality list.
 */
export function baixarMunicipios(buscar: typeof fetch = fetch): Promise<Municipio[]> {
  municipiosBaixados ??= (async () => {
    const atual = (await (await buscar('/dados/atual.json')).json()) as { municipios?: string };
    if (atual.municipios === undefined) throw new Error('atual.json sem municipios');
    const r = await buscar(atual.municipios);
    if (!r.ok) throw new Error(`municipios.json: ${String(r.status)}`);
    return (await r.json()) as Municipio[];
  })().catch((e: unknown) => {
    municipiosBaixados = null;
    throw e;
  });
  return municipiosBaixados;
}

/**
 * Where "Preencher" opens a simulator on another page: filled in through the fragment, in assistant
 * mode when some question is still missing (spec "Missing answers").
 * @param s - The simulator.
 * @param respostas - The confirmed answers.
 * @param perguntas - Its questions.
 * @returns The URL.
 */
export function urlPreenchida(s: Exclude<Simulador, 'itens'>, respostas: Respostas, perguntas: readonly Pergunta[]): string {
  const modo = faltando(perguntas, respostas).length > 0 ? '?modo=assistente' : '';
  return `${ROTAS[s]}${modo}#${codificarRespostas(respostas)}`;
}

/**
 * The item calculator with a product search.
 * @param busca - The product.
 * @returns The URL.
 */
export function urlItens(busca: string): string {
  return busca === '' ? ROTA_ITENS : `${ROTA_ITENS}#busca=${encodeURIComponent(busca)}`;
}

/** What Continha shows for a sentence: everything but the download request, which is handled here. */
export type Resposta = Exclude<Entendimento, { tipo: 'carregar-municipios' }>;

let municipiosProntos: readonly Municipio[] | null = null;

/**
 * Understands a sentence in the browser, downloading the municipality list the first time a
 * sentence may name a place. When the download fails, places are left out and the rest still works.
 * @param frase - The sentence.
 * @param escolhas - The visitor's answers to earlier questions about it.
 * @param contexto - The page context.
 * @param hoje - Today, YYYY-MM-DD.
 * @param buscar - The fetch function.
 * @returns What Continha shows.
 */
export async function entenderFrase(frase: string, escolhas: Escolhas, contexto: ContextoPagina | null, hoje: string, buscar: typeof fetch = fetch): Promise<Resposta> {
  const primeira = entender(frase, dadosDoNavegador(municipiosProntos, contexto, hoje), escolhas);
  if (primeira.tipo !== 'carregar-municipios') return primeira;
  municipiosProntos = await baixarMunicipios(buscar).catch(() => null);
  const segunda = entender(frase, dadosDoNavegador(municipiosProntos ?? [], contexto, hoje), escolhas);
  // With a list (even an empty one) entender never asks for it again.
  return segunda.tipo === 'carregar-municipios' ? { tipo: 'nao-entendi' } : segunda;
}

/**
 * The questions of a simulator with the municipalities downloaded so far, for the receipt's
 * selects and for "Preencher".
 * @param s - The simulator.
 * @returns Its questions.
 */
export function perguntasDe(s: Exclude<Simulador, 'itens'>): readonly Pergunta[] {
  return perguntasDosSimuladores(municipiosProntos)(s);
}
