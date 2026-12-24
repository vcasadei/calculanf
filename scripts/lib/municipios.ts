/**
 * The municipality list Continha reads to recognize a city in a sentence (assistant-form-filling
 * design, decision 5): `[IBGE code, name, state]` of every municipality in force, from the
 * official database, written next to it as `municipios.json`.
 */
import type { Database } from 'sql.js';

/** One municipality: IBGE code, name as in the official database, state abbreviation. */
export type Municipio = [codigo: number, nome: string, uf: string];

/**
 * Lists the municipalities in force, by name, as the simulators list them.
 * @param db - The official database.
 * @returns Every municipality in force.
 */
export function listarMunicipios(db: Database): Municipio[] {
  const linhas = db.exec('select m.MUNI_CD, m.MUNI_NOME, u.UF_SIGLA from MUNICIPIO m join UF u on u.UF_CD = m.MUNI_UF_CD where m.MUNI_FIM_VIGENCIA is null order by m.MUNI_NOME, u.UF_SIGLA')[0]?.values ?? [];
  return linhas.map(([cd, nome, uf]) => [Number.parseInt(String(cd), 10), String(nome), String(uf)]);
}
