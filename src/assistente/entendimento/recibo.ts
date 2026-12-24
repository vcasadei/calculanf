/**
 * From what the sentence said to the chosen simulator's answers: the "Entendi" receipt
 * (assistant-form-filling spec, "The 'Entendi' receipt", "Never guessing"; design decision 7).
 * The labels, the options and the validation are the simulator's own.
 */
import { Big, RoundingMode, type BigDecimal } from 'bigdecimal.js';
import { moeda } from '../../comparativo/texto.ts';
import { opcoesDe, perguntasVisiveis, validar, type Pergunta, type Respostas } from '../../lib/simulador.ts';
import type { ContextoPagina } from '../../lib/contexto-pagina.ts';
import type { Medida, Periodo, ValorSituado } from './contexto.ts';
import type { Simulador } from './escolha.ts';
import type { Lugar } from './lugares.ts';
import type { Negocio } from './negocio.ts';

/** One line of the receipt. */
export interface LinhaRecibo {
  /** The simulator's question id. */
  id: string;
  /** The question's label, as the simulator shows it. */
  rotulo: string;
  /** The answer as the simulator stores it. */
  valor: string;
  /** The answer as the page shows it. */
  texto: string;
  /** The words of the sentence it came from. */
  origem: string;
  /** The arithmetic of a conversion ("300 mil por mês × 12"), or null. */
  conta: string | null;
  /** The answer already on the page that this line changes, as the page shows it, or null. */
  antes: string | null;
  /** The simulator's own message when it rejects the value; the line is then not filled. */
  erro: string | null;
}

/** A question Continha must ask before the receipt; each option says how to read the sentence again. */
export interface PerguntaRecibo {
  texto: string;
  opcoes: { rotulo: string; escolha: Escolhas }[];
}

/** The visitor's answers to earlier questions, by the start of the amount's span in the sentence. */
export interface Escolhas {
  periodos?: Readonly<Record<number, Periodo>>;
  medidas?: Readonly<Record<number, Medida>>;
  descartar?: readonly number[];
  municipio?: number;
  simulador?: Simulador;
}

/** The receipt: its lines and what was understood but not used; or a question first. */
export type Recibo =
  | { tipo: 'recibo'; linhas: LinhaRecibo[]; naoUsados: string[] }
  | { tipo: 'perguntar'; pergunta: PerguntaRecibo };

/** Everything the receipt needs. */
export interface EntradaRecibo {
  frase: string;
  simulador: Simulador;
  perguntas: readonly Pergunta[];
  valores: readonly ValorSituado[];
  negocio: Negocio;
  lugar: Lugar;
  escolhas: Escolhas;
  /** The page context when Continha is on this same simulator, for the "antes → depois" marks. */
  contexto: ContextoPagina | null;
}

const DOZE = Big(12);
const CEM = Big(100);
const MEDIDAS_SEM_PERIODO: readonly Medida[] = ['margem', 'prejuizo'];
const NOME_MEDIDA: Record<Medida, string> = {
  receita: 'faturamento', prolabore: 'pró-labore', folha: 'salários', compras: 'compras', custos: 'outros gastos', lucro: 'lucro', margem: 'margem', prejuizo: 'prejuízo',
};

/** The amount as the money questions take it: "20.000,00". */
const paraCampo = (v: BigDecimal): string => moeda(v).replace(/^R\$\s*/, '');
const reais = (v: BigDecimal): string => moeda(v);
const dividir12 = (v: BigDecimal): BigDecimal => v.divide(DOZE, 2, RoundingMode.HALF_EVEN);

/** Per field: monthly or yearly amount, by simulator. */
const CAMPOS: Record<Exclude<Simulador, 'itens'>, Partial<Record<Medida, { id: string; periodo: 'mes' | 'ano' }>>> = {
  pme: { receita: { id: 'receita', periodo: 'mes' }, prolabore: { id: 'prolabore', periodo: 'mes' }, folha: { id: 'folha', periodo: 'mes' }, custos: { id: 'custos', periodo: 'mes' }, compras: { id: 'compras', periodo: 'mes' } },
  empresa: { receita: { id: 'receita', periodo: 'ano' }, prolabore: { id: 'prolabore', periodo: 'ano' }, folha: { id: 'folha', periodo: 'ano' }, compras: { id: 'compras', periodo: 'ano' }, lucro: { id: 'lucro', periodo: 'ano' }, prejuizo: { id: 'prejuizo', periodo: 'ano' } },
  comparativo: { receita: { id: 'valor', periodo: 'mes' }, compras: { id: 'compras', periodo: 'mes' } },
};

interface Pendente { id: string; valor: string; origem: string; conta: string | null }

/**
 * The amounts' measure and period after the visitor's choices, and the first question still
 * needed about them.
 */
function prepararValores(v: readonly ValorSituado[], e: Escolhas, frase: string): { valores: ValorSituado[]; pergunta: PerguntaRecibo | null } {
  const descartar = new Set(e.descartar ?? []);
  const todos = v.map((x) => ({ ...x, medida: e.medidas?.[x.inicio] ?? x.medida, periodo: e.periodos?.[x.inicio] ?? x.periodo }));
  // The sentence's measures count the discarded amounts too: discarding "20 mil por mês" in a
  // conflict leaves "500 mil por ano" still a revenue.
  const medidas = new Set(todos.flatMap((x) => (x.medida === null ? [] : [x.medida])));
  const lista = todos.filter((x) => !descartar.has(x.inicio));
  const [unica] = [...medidas];
  for (const x of lista) {
    const trecho = frase.slice(x.inicio, x.fim);
    if (x.medida === null && x.tipo === 'dinheiro') {
      // An amount with no trigger continues the sentence's only measure when that measure was said
      // before it ("faturo 20 mil por mês, uns 500 mil por ano", scenario 21); otherwise it is asked
      // ("ganho 22k, prolabore 8k": "22k" is not the pró-labore said after it).
      if (medidas.size === 1 && unica !== undefined && todos.some((y) => y.medida === unica && y.inicio < x.inicio)) { x.medida = unica; continue; }
      return {
        valores: lista,
        pergunta: {
          texto: `O que é “${trecho}”?`,
          opcoes: [
            ...(['receita', 'prolabore', 'folha', 'compras'] as const).map((m) => ({ rotulo: NOME_MEDIDA[m], escolha: { ...e, medidas: { ...e.medidas, [x.inicio]: m } } })),
            { rotulo: 'não é nada disso', escolha: { ...e, descartar: [...(e.descartar ?? []), x.inicio] } },
          ],
        },
      };
    }
  }
  for (const x of lista) {
    if (x.tipo !== 'dinheiro' || x.medida === null || MEDIDAS_SEM_PERIODO.includes(x.medida) || x.periodo !== null) continue;
    const trecho = frase.slice(x.inicio, x.fim);
    return {
      valores: lista,
      pergunta: {
        texto: `“${trecho}” é por mês ou por ano?`,
        opcoes: [
          { rotulo: 'por mês', escolha: { ...e, periodos: { ...e.periodos, [x.inicio]: 'mes' } } },
          { rotulo: 'por ano', escolha: { ...e, periodos: { ...e.periodos, [x.inicio]: 'ano' } } },
        ],
      },
    };
  }
  return { valores: lista, pergunta: null };
}

/** The amount in the period a field asks for, with the arithmetic when it changed. */
function noPeriodo(x: ValorSituado, alvo: 'mes' | 'ano', trecho: string): { valor: BigDecimal; conta: string | null } {
  const anual = x.periodo === 'ano' || x.periodo === 'doze-meses';
  if (alvo === 'ano' && !anual) return { valor: x.valor.multiply(DOZE), conta: `${trecho} × 12` };
  if (alvo === 'mes' && anual) return { valor: dividir12(x.valor), conta: `${trecho} ÷ 12` };
  return { valor: x.valor, conta: null };
}

/** The answers the amounts give in this simulator. */
function camposDosValores(s: Exclude<Simulador, 'itens'>, valores: readonly ValorSituado[], frase: string, naoUsados: string[]): Pendente[] {
  const saida: Pendente[] = [];
  const mapa = CAMPOS[s];
  const receitaAnual = valores.find((x) => x.medida === 'receita' && x.tipo === 'dinheiro');
  for (const x of valores) {
    const trecho = frase.slice(x.inicio, x.fim);
    if (x.medida === null) continue;
    if (x.medida === 'margem') {
      if (s !== 'empresa' || receitaAnual === undefined) { naoUsados.push(`“${trecho}”: a margem só entra no simulador de empresas, junto com o faturamento`); continue; }
      const { valor: anual } = noPeriodo(receitaAnual, 'ano', frase.slice(receitaAnual.inicio, receitaAnual.fim));
      const lucro = anual.multiply(x.valor).divide(CEM, 2, RoundingMode.HALF_EVEN);
      saida.push({ id: 'lucro', valor: paraCampo(lucro), origem: trecho, conta: `${trecho} de ${reais(anual)}` });
      continue;
    }
    const campo = mapa[x.medida];
    if (campo === undefined) { naoUsados.push(`“${trecho}” (${NOME_MEDIDA[x.medida]}): não usado neste simulador`); continue; }
    const { valor, conta } = x.medida === 'prejuizo' ? { valor: x.valor, conta: null } : noPeriodo(x, campo.periodo, trecho);
    saida.push({ id: campo.id, valor: paraCampo(valor), origem: trecho, conta });
    // A yearly revenue is also the last 12 months of the PME and of the comparison's Simples.
    if (x.medida === 'receita' && (s === 'pme' || s === 'comparativo') && (x.periodo === 'ano' || x.periodo === 'doze-meses')) {
      saida.push({ id: 'rbt12', valor: paraCampo(x.valor), origem: trecho, conta: null });
    }
  }
  return saida;
}

/** The answers the business, the regime, the clients and the place give in this simulator. */
function camposDoNegocio(s: Exclude<Simulador, 'itens'>, n: Negocio, l: Lugar, e: Escolhas, frase: string): Pendente[] {
  const saida: Pendente[] = [];
  const de = (t: { inicio: number; fim: number }): string => frase.slice(t.inicio, t.fim);
  const entrada = n.entrada;
  if (entrada !== null && n.origem !== null) {
    const origem = de(n.origem);
    if (s === 'pme') {
      if (n.regimeAtual?.valor === 'mei') {
        saida.push({ id: 'perfil', valor: 'mei', origem: de(n.regimeAtual.origem), conta: null });
        if (entrada.atividade === 'mercadorias-geral' || entrada.atividade === 'servicos-geral') saida.push({ id: 'atividadeMei', valor: entrada.atividade, origem, conta: null });
      } else if (entrada.perfil !== undefined) {
        saida.push({ id: 'perfil', valor: entrada.perfil, origem, conta: null });
        if (entrada.profissao !== undefined) saida.push({ id: 'profissao', valor: entrada.profissao, origem, conta: null });
      }
    } else if (entrada.atividade !== undefined) {
      saida.push({ id: 'atividade', valor: entrada.atividade, origem, conta: null });
    }
  } else if (s === 'pme' && n.regimeAtual?.valor === 'mei') {
    saida.push({ id: 'perfil', valor: 'mei', origem: de(n.regimeAtual.origem), conta: null });
  }
  const idRegime = s === 'comparativo' ? 'regime' : 'regimeAtual';
  if (n.regimeAtual !== null) saida.push({ id: idRegime, valor: n.regimeAtual.valor, origem: de(n.regimeAtual.origem), conta: null });
  if (n.empresaNova !== null) {
    if (s === 'pme') saida.push({ id: 'regimeAtual', valor: 'nova', origem: de(n.empresaNova), conta: null });
    if (s === 'comparativo') saida.push({ id: 'empresaNova', valor: 'sim', origem: de(n.empresaNova), conta: null });
  }
  if (n.clientes !== null) {
    const valor = n.clientes.valor;
    saida.push({ id: 'clientes', valor, origem: de(n.clientes.origem), conta: null });
  }
  if (l.uf !== null) saida.push({ id: 'uf', valor: l.uf.sigla, origem: de(l.uf.origem), conta: null });
  const municipio = e.municipio !== undefined && l.homonimo !== null ? l.homonimo.opcoes.find(([cd]) => cd === e.municipio) : undefined;
  if (municipio !== undefined && l.homonimo !== null) {
    saida.push({ id: 'uf', valor: municipio[2], origem: de(l.homonimo.origem), conta: null });
    saida.push({ id: 'municipio', valor: String(municipio[0]), origem: de(l.homonimo.origem), conta: null });
  } else if (l.municipio !== null) {
    if (l.uf === null) saida.push({ id: 'uf', valor: l.municipio.uf, origem: de(l.municipio.origem), conta: null });
    saida.push({ id: 'municipio', valor: String(l.municipio.codigo), origem: de(l.municipio.origem), conta: null });
  }
  return saida;
}

/**
 * Builds the receipt, or the first question it needs.
 * @param e - The sentence's facts, the simulator, its questions and the earlier choices.
 * @returns The receipt or the question.
 */
export function montarRecibo(e: EntradaRecibo): Recibo {
  if (e.simulador === 'itens') return { tipo: 'recibo', linhas: [], naoUsados: [] };
  const { valores, pergunta } = prepararValores(e.valores, e.escolhas, e.frase);
  if (pergunta !== null) return { tipo: 'perguntar', pergunta };
  if (e.lugar.homonimo !== null && e.escolhas.municipio === undefined) {
    const h = e.lugar.homonimo;
    return {
      tipo: 'perguntar',
      pergunta: { texto: `Qual ${h.opcoes[0]?.[1] ?? h.nome}?`, opcoes: h.opcoes.map(([cd, nome, uf]) => ({ rotulo: `${nome} (${uf})`, escolha: { ...e.escolhas, municipio: cd } })) },
    };
  }
  const naoUsados: string[] = [];
  const pendentes = [...camposDoNegocio(e.simulador, e.negocio, e.lugar, e.escolhas, e.frase), ...camposDosValores(e.simulador, valores, e.frase, naoUsados)];
  // Two different values for one field are asked about, never averaged (spec, "Never guessing").
  const porId = new Map<string, Pendente>();
  for (const p of pendentes) {
    const antes = porId.get(p.id);
    if (antes === undefined) { porId.set(p.id, p); continue; }
    if (antes.valor === p.valor) continue;
    const conflitantes = valores.filter((x) => x.medida !== null && [antes.origem, p.origem].includes(e.frase.slice(x.inicio, x.fim)));
    const [a, b] = conflitantes;
    if (a === undefined || b === undefined) continue;
    const porAno = (x: ValorSituado): string => {
      const trecho = e.frase.slice(x.inicio, x.fim);
      return x.periodo === null || MEDIDAS_SEM_PERIODO.includes(x.medida ?? 'receita') ? trecho : `${trecho} (${reais(noPeriodo(x, 'ano', trecho).valor)} por ano)`;
    };
    return {
      tipo: 'perguntar',
      pergunta: {
        texto: `A frase dá dois valores diferentes para “${e.perguntas.find((q) => q.id === p.id)?.rotulo ?? p.id}”. Qual está certo?`,
        opcoes: [
          { rotulo: porAno(a), escolha: { ...e.escolhas, descartar: [...(e.escolhas.descartar ?? []), b.inicio] } },
          { rotulo: porAno(b), escolha: { ...e.escolhas, descartar: [...(e.escolhas.descartar ?? []), a.inicio] } },
        ],
      },
    };
  }
  const respostas: Respostas = Object.fromEntries([...porId.values()].map((p) => [p.id, p.valor]));
  const juntas: Respostas = respostas;
  const visiveis = new Set(perguntasVisiveis(e.perguntas, juntas).map((q) => q.id));
  const linhas: LinhaRecibo[] = [];
  for (const q of e.perguntas) {
    const p = porId.get(q.id);
    if (p === undefined) continue;
    if (!visiveis.has(q.id)) continue;
    const opcao = q.tipo === 'escolha' ? opcoesDe(q, juntas).find((o) => o.valor === p.valor) : undefined;
    if (q.tipo === 'escolha' && opcao === undefined) { naoUsados.push(`“${p.origem}”: o simulador não tem essa opção em “${q.rotulo}”`); continue; }
    const texto = opcao?.rotulo ?? (q.tipo === 'dinheiro' ? `R$ ${p.valor}` : `${p.valor}%`);
    const antes = e.contexto?.respostas[q.id]?.texto ?? null;
    linhas.push({ id: q.id, rotulo: q.rotulo, valor: p.valor, texto, origem: p.origem, conta: p.conta, antes: antes === texto ? null : antes, erro: validar(q, p.valor, juntas) });
  }
  return { tipo: 'recibo', linhas, naoUsados };
}
