/**
 * The work of the item calculator's worker, apart from the worker itself so it can be tested
 * with the real engine: one engine call per operation (design decision 1), code search over the
 * lists of the operation date, and the details of chosen cClassTrib codes.
 */
import type { BancoDados } from '../data/db.ts';
import type { Engine, RespostaCalculo } from '../engine/index.ts';
import { buscarCodigos, type ResultadoBusca } from './busca-codigos.ts';
import { codigosDoItem, listasDaData, type DetalheClassificacao, type ListasDaData } from './consultas.ts';

/** Which list a search looks in. */
export type ListaDeCodigos = 'ncm' | 'nbs' | 'cClassTrib';

/** A search request. */
export interface PedidoBusca {
  lista: ListaDeCodigos;
  consulta: string;
  /** Date `YYYY-MM-DD` of the operation. */
  data: string;
  /** The item's NCM and NBS, to put the linked cClassTrib codes first. */
  ncm: string | null;
  nbs: string | null;
}

/** The worker's work over one engine and one open database. */
export interface Trabalho {
  /** Runs the operation, given as the request text, through the engine once. */
  calcular(requisicao: string): RespostaCalculo;
  /** Searches a list valid on the date. */
  buscar(p: PedidoBusca): ResultadoBusca<DetalheClassificacao> | ResultadoBusca<{ codigo: string; descricao: string }>;
  /** The details of the given cClassTrib codes on the date, in the order asked; unknown codes are left out. */
  detalhar(data: string, codigos: string[]): DetalheClassificacao[];
}

/**
 * Builds the worker's work.
 * @param motor - The official engine.
 * @param db - The official database, open for the lists.
 * @returns The three operations; the lists of each date are read once and kept.
 */
export function criarTrabalho(motor: Engine, db: BancoDados): Trabalho {
  const porData = new Map<string, ListasDaData>();
  const listas = (data: string): ListasDaData => {
    let l = porData.get(data);
    if (l === undefined) {
      l = listasDaData(db, data);
      porData.set(data, l);
    }
    return l;
  };
  return {
    calcular: (requisicao) => motor.calcularRegimeGeral(requisicao),
    buscar(p) {
      const l = listas(p.data);
      if (p.lista === 'ncm') return buscarCodigos(l.ncms, p.consulta);
      if (p.lista === 'nbs') return buscarCodigos(l.nbs, p.consulta);
      return buscarCodigos(l.classificacoes, p.consulta, codigosDoItem(db, p.data, p.ncm, p.nbs));
    },
    detalhar(data, codigos) {
      const porCodigo = new Map(listas(data).classificacoes.map((c) => [c.codigo, c]));
      return codigos.flatMap((c) => {
        const d = porCodigo.get(c);
        return d === undefined ? [] : [d];
      });
    },
  };
}
