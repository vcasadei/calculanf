/**
 * The approved legal data of the comparison (docs/dados-comparativo.md), bundled with the site and
 * validated when the page loads. Changing any JSON file requires a new version in `versao.json`
 * (checked by `dados.test.ts`) and a line in `CHANGELOG.md`.
 */
import { validarDados, type DadosComparativo } from '../dados.ts';
import icms from './icms.json' with { type: 'json' };
import legado from './legado.json' with { type: 'json' };
import simples from './simples.json' with { type: 'json' };
import transicao from './transicao.json' with { type: 'json' };
import versao from './versao.json' with { type: 'json' };

/** Files whose content the version covers, in the order of the hash. */
export const ARQUIVOS_DADOS = ['transicao.json', 'legado.json', 'icms.json', 'simples.json'] as const;

/**
 * The validated data.
 * @returns The comparison data of the current version.
 * @throws {DadosInvalidosError} When a file does not have the expected shape (caught by the tests before deploy).
 */
export function dadosOficiais(): DadosComparativo {
  return validarDados({ versao: versao.versao, transicao, legado, icms, simples: simples.simples });
}
