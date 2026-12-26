/**
 * The numbers of the guides (change add-monetization, tasks 5.4 and 5.5), calculated by the official
 * engine and the reviewed legal data. A guide writes `{{nome}}` where the number goes; the values
 * live in `numeros.json`, written by `scripts/numeros-guias.ts`.
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import { criarCalculoNovo, type Atividade } from '../comparativo/novo.ts';
import type { DadosComparativo } from '../comparativo/dados.ts';
import { moeda, percentual } from '../comparativo/texto.ts';
import { anoDaTransicao, ULTIMO_ANO } from '../comparativo/transicao.ts';
import type { BancoDados } from '../data/db.ts';
import type { Engine } from '../engine/index.ts';
import { listasDaData } from '../itens/consultas.ts';
import type { DadosPme } from '../pme/dados.ts';
import { criarContexto } from '../pme/opcoes.ts';
import { calcularExemplos, type Numeros } from './exemplos.ts';

export type { Numeros } from './exemplos.ts';

/** How the official tables treat an activity, with a worked example. */
export interface TratamentoAtividade {
  codigo: string;
  descricao: string;
  /** Rate reduction, or "Nenhuma". */
  reducao: string;
  /** Legal references of the classification in the official tables. */
  baseLegal: string[];
  exemplo: { ano: number; valor: string; cbs: string; ibs: string; total: string; aliquota: string };
}

/** The content of `numeros.json`. */
export interface NumerosGuias {
  versoes: { comparativo: string; pme: string; tabelas: string };
  guias: Record<string, Numeros>;
  atividades: Record<string, TratamentoAtividade>;
}

/** What the calculation needs. */
export interface FontesNumeros {
  comparativo: DadosComparativo;
  pme: DadosPme;
  motor: Engine;
  banco: BancoDados;
}

/** Activities with a guide, by official classification. */
export const ATIVIDADES_GUIAS: Readonly<Record<string, Atividade>> = {
  restaurante: { id: 'restaurante', rotulo: 'Bares e restaurantes', tipo: 'servicos', cClassTrib: '200047', nbs: '103011000' },
  'salao-de-beleza': { id: 'salao-de-beleza', rotulo: 'Salão de beleza e barbearia', tipo: 'servicos', cClassTrib: '000001', nbs: '126021000' },
};

const ZERO = Big(0);
const CEM = Big(100);
const VALOR_EXEMPLO = Big(1000);
const SAO_PAULO = { uf: 'SP', municipio: 3550308 };

/** The treatment of one activity, or null when the tables lack the classification, its legal basis or the calculation. */
function tratar(f: FontesNumeros, a: Atividade): TratamentoAtividade | null {
  const ano = anoDaTransicao(f.comparativo, ULTIMO_ANO);
  const c = listasDaData(f.banco, `${String(ano.anoRegras)}-07-01`).classificacoes.find((x) => x.codigo === a.cClassTrib);
  const baseLegal = [...new Set((c?.basesLegais ?? []).map((b) => b.textoCurto ?? b.referenciaNormativa ?? '').filter((t) => t !== ''))];
  if (c === undefined || baseLegal.length === 0) return null;
  const r = criarCalculoNovo(f.motor)({ ano, ...SAO_PAULO, atividade: a, valor: VALOR_EXEMPLO, componentes: { icms: ZERO, iss: ZERO, pis: ZERO, cofins: ZERO } });
  const pontos = (v: string | undefined): BigDecimal => Big(v ?? '0');
  const reducoes = new Set([c.reducaoCbs, c.reducaoIbsUf, c.reducaoIbsMun].map((v) => percentual(pontos(v).divide(CEM), 2)));
  return {
    codigo: c.codigo, descricao: c.descricao, baseLegal,
    reducao: [...reducoes].every((x) => x === '0%') ? 'Nenhuma' : [...reducoes].join(' / '),
    exemplo: {
      ano: ano.ano, valor: moeda(VALOR_EXEMPLO), cbs: moeda(r.cbs), ibs: moeda(r.ibsUf.add(r.ibsMun)), total: moeda(r.total),
      aliquota: percentual(r.total.divide(VALOR_EXEMPLO), 2),
    },
  };
}

/**
 * Calculates every number of the guides.
 * @param f - The data and the engine.
 * @returns The content of `numeros.json`; activities without everything a guide needs are absent.
 */
export function calcularNumeros(f: FontesNumeros): NumerosGuias {
  const atividades: Record<string, TratamentoAtividade> = {};
  for (const [id, a] of Object.entries(ATIVIDADES_GUIAS)) {
    const t = tratar(f, a);
    if (t !== null) atividades[id] = t;
  }
  return {
    versoes: { comparativo: f.comparativo.versao, pme: f.pme.versao, tabelas: f.motor.versaoDados ?? '' },
    guias: calcularExemplos(criarContexto(f.comparativo, f.pme, criarCalculoNovo(f.motor)), ATIVIDADES_GUIAS),
    atividades,
  };
}

/**
 * The guides whose numbers changed: their text needs a new review.
 * @param antes - The numbers in the repository.
 * @param agora - The numbers just calculated.
 * @returns The ids of the guides and activities, sorted.
 */
export function guiasMudados(antes: NumerosGuias, agora: NumerosGuias): string[] {
  const mudou = (a: Record<string, unknown>, b: Record<string, unknown>): string[] =>
    [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
  return [...new Set([...mudou(antes.guias, agora.guias), ...mudou(antes.atividades, agora.atividades)])].sort();
}

const MARCA = /\{\{\s*([\w-]+)\s*\}\}/g;

/**
 * Keeps only the numbers a guide writes, so a change in the others does not ask for its review.
 * @param n - The calculated numbers.
 * @param textos - The guides, by file name.
 * @returns The same numbers, without the unused ones.
 */
export function soUsados(n: NumerosGuias, textos: Readonly<Record<string, string>>): NumerosGuias {
  const guias = Object.fromEntries(Object.entries(n.guias).map(([id, numeros]) => {
    const usados = new Set([...(textos[id] ?? '').matchAll(MARCA)].map((m) => m[1]));
    return [id, Object.fromEntries(Object.entries(numeros).filter(([nome]) => usados.has(nome)))];
  }));
  return { ...n, guias };
}

/**
 * Puts the numbers in a guide's HTML.
 * @param html - The guide, with `{{nome}}` marks.
 * @param numeros - The guide's numbers.
 * @returns The HTML with the numbers.
 * @throws {Error} When a mark has no number, so the build fails.
 */
export function preencherNumeros(html: string, numeros: Numeros): string {
  return html.replace(MARCA, (_t, nome: string) => {
    const v = Object.hasOwn(numeros, nome) ? numeros[nome] : undefined;
    if (v === undefined) throw new Error(`número desconhecido no guia: ${nome}`);
    return v;
  });
}
