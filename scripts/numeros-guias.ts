/**
 * Recalculates the numbers of the guides from the official database and lists the guides that need
 * a new review. Usage: `node scripts/numeros-guias.ts [banco] [--gravar]`; `--gravar` updates
 * `src/guias/numeros.json`. The deploy runs it before the build.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { calcularDoBanco } from './lib/numeros-guias.ts';
import { guiasMudados, type NumerosGuias } from '../src/guias/numeros.ts';

const ARQUIVO = 'src/guias/numeros.json';
const args = process.argv.slice(2);
const banco = args.find((a) => !a.startsWith('--')) ?? process.env.CALCULANF_DB ?? 'data/calculadora.db';
const agora = await calcularDoBanco(banco);
const antes: NumerosGuias = existsSync(ARQUIVO) ? JSON.parse(readFileSync(ARQUIVO, 'utf8')) as NumerosGuias : { versoes: { comparativo: '', pme: '', tabelas: '' }, guias: {}, atividades: {} };
const mudados = guiasMudados(antes, agora);
const prefixo = process.env.GITHUB_ACTIONS === 'true' ? '::warning::' : '';
if (mudados.length === 0) console.log('Números dos guias: nenhuma mudança.');
else console.log(`${prefixo}Guias com números novos, revise o texto: ${mudados.join(', ')}`);
if (args.includes('--gravar')) writeFileSync(ARQUIVO, `${JSON.stringify(agora, null, 2)}\n`);
