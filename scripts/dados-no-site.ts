/**
 * Copies the local official database and the sql.js runtime into `dist/dados/local/` and writes
 * `dist/dados/atual.json` and Continha's `municipios.json`, as the CI `pages` job does with the release, so the built site can be
 * tested end to end. Usage: `node scripts/dados-no-site.ts` after `npm run build`.
 */
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const banco = process.env.CALCULANF_DB ?? 'data/calculadora.db';
const info = join(banco, '..', 'version.json');
if (!existsSync(banco)) throw new Error(`Banco não encontrado em ${banco}: rode npm run data:build`);
const pasta = join('dist', 'dados', 'local');
mkdirSync(pasta, { recursive: true });
copyFileSync(banco, join(pasta, 'calculadora.db'));
copyFileSync('node_modules/sql.js/dist/sql-wasm.wasm', join(pasta, 'sql-wasm.wasm'));
if (existsSync(info)) copyFileSync(info, join(pasta, 'version.json'));
else writeFileSync(join(pasta, 'version.json'), '{}\n');
// Continha's municipality list (assistant-form-filling design, decision 5).
execFileSync(process.execPath, ['scripts/municipios-json.ts', banco, join(pasta, 'municipios.json')], { stdio: 'inherit' });
writeFileSync(join('dist', 'dados', 'atual.json'), `${JSON.stringify({
  versao: 'local', banco: '/dados/local/calculadora.db', runtime: '/dados/local/sql-wasm.wasm', info: '/dados/local/version.json', municipios: '/dados/local/municipios.json',
})}\n`);
console.log(`dados copiados para ${pasta}`);
