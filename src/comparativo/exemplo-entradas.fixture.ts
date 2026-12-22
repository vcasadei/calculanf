/** Default inputs for the tests of `src/comparativo`, overridden case by case. */
import { Big } from 'bigdecimal.js';
import type { EntradaLegado } from './legado.ts';

/**
 * A legacy-estimate input: Lucro Presumido in São Paulo in 2025, nothing sold, with overrides.
 * @param m - Fields to override.
 * @returns The input.
 */
export function exemploLegado(m: Partial<EntradaLegado> = {}): EntradaLegado {
  return {
    data: '2025-07-01', regime: 'presumido', uf: 'SP', mercadorias: Big(0), servicos: Big(0), compras: Big(0),
    aliquotaIss: null, aliquotaIcms: null, aliquotaIpi: null, fatorIcmsIss: Big(1), pisCofins: true, ipi: true, ...m,
  };
}
