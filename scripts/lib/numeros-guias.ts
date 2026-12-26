import { readFileSync } from 'node:fs';
import initSqlJs from 'sql.js';
import { dadosOficiais } from '../../src/comparativo/dados/index.ts';
import { abrirBanco } from '../../src/data/db.ts';
import { createEngine } from '../../src/engine/index.ts';
import { calcularNumeros, type NumerosGuias } from '../../src/guias/numeros.ts';
import versaoPme from '../../src/pme/dados/versao.json' with { type: 'json' };

/**
 * The numbers of the guides from a database file.
 * @param arquivo - The official database.
 * @returns The content of `numeros.json`.
 */
export async function calcularDoBanco(arquivo: string): Promise<NumerosGuias> {
  const bytes = readFileSync(arquivo);
  const sqlJs = await initSqlJs();
  // sql.js changes the array it receives, so each one gets its own copy.
  const motor = createEngine({ sqlJs, database: Uint8Array.from(bytes) });
  const banco = abrirBanco(sqlJs, Uint8Array.from(bytes));
  try {
    return calcularNumeros({ comparativo: dadosOficiais(), versaoPme: versaoPme.versao, motor, banco });
  } finally {
    banco.fechar();
    motor.fechar();
  }
}
