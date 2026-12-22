/**
 * The approved legal data of the small business simulator (docs/dados-pme.md), bundled with the
 * site. Changing a JSON file requires a new version in `versao.json` (checked by `dados.test.ts`)
 * and a line in `CHANGELOG.md`.
 */
import { validarDadosPme, type DadosPme } from '../dados.ts';
import diretos from './diretos.json' with { type: 'json' };
import pessoa from './pessoa.json' with { type: 'json' };
import versao from './versao.json' with { type: 'json' };

/** Files whose content the version covers, in the order of the hash. */
export const ARQUIVOS_DADOS_PME = ['diretos.json', 'pessoa.json'] as const;

/**
 * The validated data.
 * @returns The simulator's data of the current version.
 * @throws {DadosInvalidosError} When a file does not have the expected shape (caught by the tests before deploy).
 */
export function dadosPmeOficiais(): DadosPme {
  return validarDadosPme({ versao: versao.versao, diretos, pessoa });
}
