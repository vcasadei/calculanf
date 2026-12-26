/**
 * Builds a second copy of the site in `dist-anuncios/` with ads on and a fake publisher, only for
 * the e2e tests (`e2e/anuncios*.spec.ts`). Never published. Run after `npm run build` and
 * `scripts/dados-no-site.ts`: the official data is copied from `dist/`.
 */
import { execFileSync } from 'node:child_process';
import { cpSync } from 'node:fs';

const PASTA = 'dist-anuncios';
const env = { ...process.env, PUBLIC_ANUNCIOS_TESTE: 'sim' };
execFileSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', PASTA], { stdio: 'inherit', env });
execFileSync(process.execPath, ['scripts/csp-estilos.ts', PASTA], { stdio: 'inherit' });
cpSync('dist/dados', `${PASTA}/dados`, { recursive: true });
