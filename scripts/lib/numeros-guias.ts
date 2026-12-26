import { readdirSync, readFileSync } from 'node:fs';
import initSqlJs from 'sql.js';
import { dadosOficiais } from '../../src/comparativo/dados/index.ts';
import { abrirBanco } from '../../src/data/db.ts';
import { createEngine } from '../../src/engine/index.ts';
import { calcularNumeros, soUsados, type NumerosGuias } from '../../src/guias/numeros.ts';
import { dadosPmeOficiais } from '../../src/pme/dados/index.ts';

const PASTA = 'src/content/guides';

/**
 * The numbers written in the guides, calculated from a database file.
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
    const textos = Object.fromEntries(readdirSync(PASTA).map((a) => [a.replace('.md', ''), readFileSync(`${PASTA}/${a}`, 'utf8')]));
    return soUsados(calcularNumeros({ comparativo: dadosOficiais(), pme: dadosPmeOficiais(), motor, banco }), textos);
  } finally {
    banco.fechar();
    motor.fechar();
  }
}
