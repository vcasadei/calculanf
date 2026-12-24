import { existsSync, readFileSync } from 'node:fs';
import initSqlJs from 'sql.js';
import { describe, expect, it } from 'vitest';
import { listarMunicipios } from './municipios.ts';

const banco = process.env.CALCULANF_DB ?? 'data/calculadora.db';

describe.skipIf(!existsSync(banco))('municipality list for Continha', () => {
  it('lists every municipality in force with its IBGE code and state', async () => {
    const SQL = await initSqlJs();
    const lista = listarMunicipios(new SQL.Database(readFileSync(banco)));
    // The official database lists 5.572: the 5.570 municipalities plus Brasília and Fernando de Noronha.
    expect(lista.length).toBe(5572);
    expect(lista).toContainEqual([3106200, 'Belo Horizonte', 'MG']);
    expect(lista.every(([cd, nome, uf]) => /^\d{7}$/.test(String(cd)) && nome !== '' && /^[A-Z]{2}$/.test(uf))).toBe(true);
  });
});
