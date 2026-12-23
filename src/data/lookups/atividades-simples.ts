/**
 * The kinds of revenue of the Simples Nacional and their annex, from the official table
 * `ATIVIDADE_SIMPLES_NACIONAL` (valid from 2027). Where the fator R applies, the row has the annex
 * without it and the annex when the payroll reaches the threshold.
 */
import type { BancoDados, Linha } from '../db.ts';

/** An annex of the Simples Nacional. */
export type AnexoOficial = 'I' | 'II' | 'III' | 'IV' | 'V';

/** A kind of revenue of the official table. */
export interface AtividadeSimples {
  id: number;
  descricao: string;
  /** Annex when the fator R does not reach the threshold, or when it does not apply. */
  anexo: AnexoOficial;
  /** Annex when the fator R reaches the threshold; null when the fator R does not apply. */
  anexoComFatorR: AnexoOficial | null;
}

const ANEXOS: readonly string[] = ['I', 'II', 'III', 'IV', 'V'];
const anexo = (v: Linha[string] | undefined): AnexoOficial | null => (typeof v === 'string' && ANEXOS.includes(v) ? (v as AnexoOficial) : null);

/**
 * The taxable kinds of revenue valid on a date, in the table's order. Rows without an annex
 * (non-taxable operations) are left out.
 * @param db - Official database.
 * @param data - ISO date.
 * @returns The kinds of revenue; empty before the table starts (2027).
 */
export function listarAtividadesSimples(db: BancoDados, data: string): AtividadeSimples[] {
  return db
    .selecionar(
      `SELECT ATSN_ID AS id, ATSN_DESCRICAO AS d, ATSN_ANEXO_SEM_FATOR_R AS a, ATSN_ANEXO_COM_FATOR_R AS r FROM ATIVIDADE_SIMPLES_NACIONAL
        WHERE :data BETWEEN ATSN_INICIO_VIGENCIA AND COALESCE(ATSN_FIM_VIGENCIA, :data) AND ATSN_IN_NAO_TRIBUTAVEL = 0 ORDER BY ATSN_ORDEM`,
      { data },
    )
    .flatMap((l) => {
      const a = anexo(l['a']);
      return a === null ? [] : [{ id: Number.parseInt(String(l['id']), 10), descricao: String(l['d']), anexo: a, anexoComFatorR: anexo(l['r']) }];
    });
}
