/**
 * Last job of the refresh workflow: tells the repository owner, through a GitHub issue assigned
 * to them, when a run needs a decision, and closes the issues a successful publication resolves.
 * The decisions and texts live in `scripts/lib/notify-owner.ts`.
 *
 * Environment: GH_TOKEN, GITHUB_REPOSITORY, GITHUB_REPOSITORY_OWNER, UPSTREAM_COMMIT,
 * REFERENCES_RESULT, PARITY_RESULT, RELEASE_RESULT (job results), RUN_URL and, optionally,
 * PARITY_REPORT (path to the output of scripts/check-parity.ts).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { decidir, LABEL, lerDiferencas, portadosAlterados, type IssueAberta, type PortedFile, type ResultadoRefresh } from './lib/notify-owner.ts';

const UPSTREAM = 'ReceitaFederal/calculadora-rtc-regime-regular';

function env(nome: string): string {
  const valor = process.env[nome];
  if (valor === undefined || valor === '') throw new Error(`Variável ${nome} ausente.`);
  return valor;
}

function gh(args: string[]): string {
  return execFileSync('gh', args, { encoding: 'utf8' }).trim();
}

const commit = env('UPSTREAM_COMMIT');
const repo = env('GITHUB_REPOSITORY');
const ok = (nome: string) => process.env[nome] === 'success';

const tags = gh(['release', 'list', '--repo', repo, '--limit', '100', '--json', 'tagName,createdAt', '-q', '.[] | .tagName'])
  .split('\n')
  .filter((t) => t.startsWith('data-') && t !== `data-${commit}`);
const ultimoPublicado = tags[0]?.slice('data-'.length) ?? null;

let alterados: string[] = [];
if (ultimoPublicado !== null) {
  alterados = gh(['api', '--paginate', `repos/${UPSTREAM}/compare/${ultimoPublicado}...${commit}`, '-q', '.files[].filename'])
    .split('\n')
    .filter((s) => s.length > 0);
}
const portados = JSON.parse(readFileSync('scripts/ported-files.json', 'utf8')) as PortedFile[];
const relatorio = process.env['PARITY_REPORT'];

const resultado: ResultadoRefresh = {
  commit,
  ultimoPublicado,
  falhou: !ok('REFERENCES_RESULT') ? 'referencias' : !ok('PARITY_RESULT') ? 'paridade' : !ok('RELEASE_RESULT') ? 'publicacao' : null,
  publicado: ok('RELEASE_RESULT'),
  diferencas: relatorio !== undefined && existsSync(relatorio) ? lerDiferencas(readFileSync(relatorio, 'utf8')) : [],
  portadosAlterados: portadosAlterados(alterados, portados),
  urlExecucao: env('RUN_URL'),
};

const abertas = JSON.parse(
  gh(['issue', 'list', '--repo', repo, '--label', LABEL, '--state', 'open', '--limit', '100', '--json', 'number,title']),
) as IssueAberta[];

const acoes = decidir(resultado, abertas);
if (acoes.length === 0) console.log('Nada a avisar.');
for (const acao of acoes) {
  if (acao.tipo === 'abrir') {
    gh(['label', 'create', LABEL, '--repo', repo, '--color', 'D93F0B', '--description', 'Atualização dos dados da Receita que precisa de decisão', '--force']);
    const url = gh(['issue', 'create', '--repo', repo, '--title', acao.titulo, '--body', acao.corpo, '--label', LABEL, '--assignee', env('GITHUB_REPOSITORY_OWNER')]);
    console.log(`Issue aberta: ${url}`);
  } else {
    gh(['issue', 'close', String(acao.numero), '--repo', repo, '--comment', acao.comentario]);
    console.log(`Issue #${String(acao.numero)} fechada.`);
  }
}
