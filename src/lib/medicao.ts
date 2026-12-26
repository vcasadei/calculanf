/**
 * Anonymous usage events (change add-usage-analytics, design decisions 3 to 6). One allow-list:
 * every event name and, for each property, the fixed values allowed. Anything else is dropped, so
 * no typed value, CNPJ or URL fragment can ever be sent. Events go to Umami only when its script
 * loaded; with the script blocked, nothing happens and the site works the same.
 */

/** Question ids that may appear in a "Não sei" event (tested against the three simulators). */
export const PERGUNTAS_MEDIDAS = [
  'atividade', 'valor', 'receita', 'uf', 'municipio', 'regime', 'rbt12', 'receitaSimples', 'folhaSimples', 'foraDoDas', 'iss', 'compras', 'icms', 'ipi', 'clientes', 'regimeCliente',
  'cbsRef', 'ibsRef', 'perfil', 'profissao', 'atividadeMei', 'meiPossivel', 'regimeAtual', 'prolabore', 'folha', 'custos', 'issFixo',
  'profissionais', 'issFixoValor', 'dependentes', 'lucro', 'prejuizo', 'divisao', 'comprasSimplesDentro', 'comprasSimplesFora',
  'comprasSemCredito', 'anexoFornecedor', 'atividade2', 'parte2', 'ano',
] as const;

const CALCULADORAS = ['comparativo', 'pme', 'empresa'] as const;

/** The allow-list: event → property → allowed values. */
export const PERMITIDOS = {
  'simulacao': {
    calculadora: CALCULADORAS,
    perfil: ['tech', 'mei', 'saude', 'profissoes', 'comercio', 'restaurante', 'servicos', 'nenhum'],
    modo: ['formulario', 'assistente'],
    categoria: ['mei', 'simples-dentro', 'simples-fora', 'presumido', 'real', 'sobe', 'desce', 'igual', 'nenhuma'],
  },
  'nao-sei': { calculadora: CALCULADORAS, pergunta: PERGUNTAS_MEDIDAS },
  'cnpj': { usou: ['sim'] },
  'compartilhar': { calculadora: CALCULADORAS, acao: ['imprimir', 'copiar', 'whatsapp', 'email', 'salvar', 'link'] },
  'formulario': { tipo: ['contato', 'sugestao', 'parceria', 'erro'] },
  'continha': { acao: ['abrir', 'sugestao', 'pergunta', 'relatar', 'recibo', 'preencher', 'nao-entendi'], achou: ['sim', 'nao'] },
  'itens': { acao: ['calcular', 'importar', 'exportar', 'buscar'], itens: ['1', '2-5', '6+'] },
} as const satisfies Record<string, Record<string, readonly string[]>>;

/** An event name. */
export type Evento = keyof typeof PERMITIDOS;

/** Properties of an event: any string; values outside the allow-list are dropped. */
export type Propriedades = Record<string, string | undefined>;

/**
 * Share of visits that send events, 0 to 1 (owner decision 3). Lowered here when the monthly
 * projection passes 90.000 events (`scripts/check-umami.ts`); reports multiply by its inverse.
 */
export const TAXA_AMOSTRAGEM = 1;

/** Delay before a result counts as one simulation (design decision 5). */
export const ESPERA_SIMULACAO_MS = 3000;

/** The Umami tracker, when its script loaded. */
interface Umami { track: (nome: string, dados: Record<string, string>) => void }

/** What the module needs from the browser; injected by tests. */
export interface AmbienteMedicao {
  umami: () => Umami | undefined;
  sorteio: () => number;
  agendar: (f: () => void, ms: number) => unknown;
  cancelar: (id: unknown) => void;
}

const padrao: AmbienteMedicao = {
  umami: () => (globalThis as { umami?: Umami }).umami,
  sorteio: () => Math.random(),
  agendar: (f, ms) => setTimeout(f, ms),
  cancelar: (id) => { clearTimeout(id as ReturnType<typeof setTimeout>); },
};

let ambiente = padrao;
let modoAtual: 'formulario' | 'assistente' = 'formulario';

/**
 * Remembers how the visitor is answering, for the `simulacao` event.
 * @param m - Form or one question at a time.
 */
export function definirModo(m: 'formulario' | 'assistente'): void {
  modoAtual = m;
}
let naAmostra: boolean | null = null;
let pendente: unknown = null;
const enviadas = new Set<string>();

/**
 * Replaces the browser APIs (tests only) and resets the visit state.
 * @param a - The fake APIs, or nothing to restore the browser ones.
 */
export function usarAmbienteMedicao(a?: AmbienteMedicao): void {
  ambiente = a ?? padrao;
  naAmostra = null;
  pendente = null;
  modoAtual = 'formulario';
  enviadas.clear();
}

/**
 * Keeps only the allowed properties and values of an event.
 * @param evento - The event name.
 * @param props - The properties.
 * @returns The allowed properties, or null when the event name is unknown.
 */
export function filtrar(evento: string, props: Propriedades): Record<string, string> | null {
  if (!Object.hasOwn(PERMITIDOS, evento)) return null;
  const lista = PERMITIDOS[evento as Evento] as Record<string, readonly string[]>;
  const saida: Record<string, string> = {};
  for (const [k, v] of Object.entries(props)) {
    if (v !== undefined && Object.hasOwn(lista, k) && (lista[k] as readonly string[]).includes(v)) saida[k] = v;
  }
  return saida;
}

/**
 * Sends one event, if the visit is in the sample and the Umami script loaded.
 * @param evento - The event name.
 * @param props - The properties; values outside the allow-list are dropped.
 * @returns True when the event was handed to Umami.
 */
export function registrar(evento: Evento, props: Propriedades = {}): boolean {
  const dados = filtrar(evento, props);
  if (dados === null) return false;
  naAmostra ??= ambiente.sorteio() < TAXA_AMOSTRAGEM;
  const umami = ambiente.umami();
  if (!naAmostra || umami === undefined) return false;
  try {
    umami.track(evento, dados);
    return true;
  } catch {
    return false; // Analytics never breaks the page.
  }
}

/**
 * Counts one simulation 3 s after the last change of the result, at most once per distinct result
 * in a visit (design decision 5).
 * @param props - Properties of the `simulacao` event.
 */
export function registrarSimulacao(props: Propriedades): void {
  if (pendente !== null) ambiente.cancelar(pendente);
  const dados = filtrar('simulacao', { modo: modoAtual, ...props }) ?? {};
  const chave = JSON.stringify(dados);
  pendente = ambiente.agendar(() => {
    pendente = null;
    if (enviadas.has(chave)) return;
    enviadas.add(chave);
    registrar('simulacao', dados);
  }, ESPERA_SIMULACAO_MS);
}

/**
 * The calculator of a page path, for the share events.
 * @param caminho - `location.pathname`.
 * @returns The calculator id, or undefined on other pages.
 */
export function calculadoraDaPagina(caminho: string): (typeof CALCULADORAS)[number] | undefined {
  if (caminho.startsWith('/comparativo')) return 'comparativo';
  if (caminho.startsWith('/simulador-pme')) return 'pme';
  if (caminho.startsWith('/simulador-empresa')) return 'empresa';
  return undefined;
}
