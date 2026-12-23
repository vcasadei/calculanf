/**
 * Writes the README badge files (see `scripts/lib/badges.ts`).
 *
 *   node scripts/badges.ts testes <coverage-summary.json> <check-parity output> <folder>
 *   node scripts/badges.ts versao <commit> <ISO date> <folder>
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { badgeCobertura, badgeParidade, badgeVersao, type Badge, type ResumoCobertura } from './lib/badges.ts';

const [modo, a = '', b = '', pasta = ''] = process.argv.slice(2);
const gravar = (nome: string, badge: Badge): void => {
  mkdirSync(pasta, { recursive: true });
  writeFileSync(join(pasta, nome), `${JSON.stringify(badge)}\n`);
  console.log(`${nome}: ${badge.message}`);
};
if (modo === 'testes') {
  gravar('cobertura.json', badgeCobertura(JSON.parse(readFileSync(a, 'utf8')) as ResumoCobertura));
  gravar('paridade.json', badgeParidade(readFileSync(b, 'utf8')));
} else if (modo === 'versao') {
  gravar('versao.json', badgeVersao(a, b));
} else {
  console.error('uso: node scripts/badges.ts testes <coverage-summary.json> <saida-paridade> <pasta> | versao <commit> <data> <pasta>');
  process.exit(2);
}
