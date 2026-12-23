/**
 * What the item calculator's worker answers besides the calculation: the code lists valid on
 * the operation date, each cClassTrib with its CST, reductions and legal basis (design decision
 * 5), and the codes that apply to an item's NCM or NBS. All of it comes from the official
 * database through `src/data/lookups/codigos.ts`, at parity with the open-data endpoints.
 */
import type { BancoDados } from '../data/db.ts';
import {
  listarClassificacoesCbsIbs,
  listarClassificacoesDaNbs,
  listarClassificacoesDoNcm,
  listarCstsCbsIbs,
  listarFundamentacoesLegais,
  listarNbs,
  listarNcmsVigentes,
} from '../data/lookups/codigos.ts';
import type { CodigoComDescricao } from './busca-codigos.ts';

/** A legal basis of a cClassTrib, for one set of taxes. */
export interface BaseLegal {
  conjuntoTributo: string;
  textoCurto?: string;
  referenciaNormativa?: string;
}

/** A cClassTrib as the screen shows it. */
export interface DetalheClassificacao extends CodigoComDescricao {
  cst: string;
  descricaoCst: string;
  /** Reduction percentages exactly as the database has them, when the code reduces the rate. */
  reducaoCbs?: string;
  reducaoIbsUf?: string;
  reducaoIbsMun?: string;
  basesLegais: BaseLegal[];
}

/** The lists of one date. */
export interface ListasDaData {
  ncms: CodigoComDescricao[];
  nbs: CodigoComDescricao[];
  classificacoes: DetalheClassificacao[];
}

const comoTexto = (v: number | undefined): string | undefined => (v === undefined ? undefined : String(v));

/**
 * Every list the screen searches, valid on a date.
 * @param db - The official database.
 * @param data - Date `YYYY-MM-DD` of the operation.
 * @returns NCM and NBS codes, and the cClassTrib codes with CST, reductions and legal basis.
 */
export function listasDaData(db: BancoDados, data: string): ListasDaData {
  const cstDe = new Map<string, { cst: string; descricao: string }>();
  for (const cst of listarCstsCbsIbs(db, data)) {
    for (const c of cst.classificacoesTributarias) cstDe.set(c.codigo, { cst: cst.codigo, descricao: cst.descricao });
  }
  const basesDe = new Map<string, BaseLegal[]>();
  for (const f of listarFundamentacoesLegais(db, data)) {
    const lista = basesDe.get(f.codigoClassificacaoTributaria) ?? [];
    const base: BaseLegal = { conjuntoTributo: f.conjuntoTributo };
    if (f.textoCurto !== undefined) base.textoCurto = f.textoCurto;
    if (f.referenciaNormativa !== undefined) base.referenciaNormativa = f.referenciaNormativa;
    lista.push(base);
    basesDe.set(f.codigoClassificacaoTributaria, lista);
  }
  const classificacoes = listarClassificacoesCbsIbs(db, data).map((c): DetalheClassificacao => {
    const cst = cstDe.get(c.codigo);
    const d: DetalheClassificacao = {
      codigo: c.codigo,
      descricao: c.descricao,
      cst: cst?.cst ?? '',
      descricaoCst: cst?.descricao ?? '',
      basesLegais: basesDe.get(c.codigo) ?? [],
    };
    if (c.possuiPercentualReducao) {
      const cbs = comoTexto(c.percentualReducaoCbs);
      const uf = comoTexto(c.percentualReducaoIbsUf);
      const mun = comoTexto(c.percentualReducaoIbsMun);
      if (cbs !== undefined) d.reducaoCbs = cbs;
      if (uf !== undefined) d.reducaoIbsUf = uf;
      if (mun !== undefined) d.reducaoIbsMun = mun;
    }
    return d;
  });
  return {
    ncms: listarNcmsVigentes(db, data).map((n) => ({ codigo: n.ncm, descricao: n.descricao })),
    nbs: listarNbs(db, data),
    classificacoes,
  };
}

/**
 * The cClassTrib codes the official tables link to an item's NCM or NBS, shown first in the
 * search (design decision 5). Nothing is hidden: the other codes stay in the list.
 * @param db - The official database.
 * @param data - Date `YYYY-MM-DD` of the operation.
 * @param ncm - The item's NCM, if any.
 * @param nbs - The item's NBS, if any.
 * @returns The linked codes, without repeats.
 */
export function codigosDoItem(db: BancoDados, data: string, ncm: string | null, nbs: string | null): string[] {
  const codigos = new Set<string>();
  if (ncm !== null && /^\d{8}$/.test(ncm)) for (const c of listarClassificacoesDoNcm(db, ncm, data)) codigos.add(c);
  if (nbs !== null && /^\d{9}$/.test(nbs)) for (const c of listarClassificacoesDaNbs(db, nbs, data) ?? []) codigos.add(c);
  return [...codigos];
}

/**
 * The date of an operation for the lists: the day of `dhFatoGerador`.
 * @param dhFatoGerador - The operation's date and time as typed.
 * @returns `YYYY-MM-DD`, or null when it does not start with a date.
 */
export function dataDaOperacao(dhFatoGerador: unknown): string | null {
  if (typeof dhFatoGerador !== 'string') return null;
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(dhFatoGerador);
  return m?.[1] ?? null;
}
