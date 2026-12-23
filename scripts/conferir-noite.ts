/**
 * Morning check of the overnight agent's work (docs/guia-opencode-noite.md). For each task branch
 * it lists what goes against the guardrails: files outside the task's list, forbidden patterns
 * in the added lines, AI attribution in commits, dependency changes, commits on main, merged PRs
 * and the CI result. Prints one short table, so the review costs little.
 *
 * Usage: `node scripts/conferir-noite.ts` (needs `git` and `gh`, run after `git fetch`).
 */
import { execFileSync } from 'node:child_process';

/** One task of the guide and the only files it may touch. */
interface Tarefa {
  numero: number;
  branch: string;
  arquivos: readonly string[];
}

const TAREFAS: readonly Tarefa[] = [
  { numero: 1, branch: 'feat/security-txt', arquivos: ['public/.well-known/security.txt', 'tests/security-txt.test.ts', 'src/pages/privacidade.astro', 'docs/relatorio-noite.md'] },
  { numero: 2, branch: 'ci/dependabot-audit', arquivos: ['.github/dependabot.yml', '.github/workflows/ci.yml', 'docs/relatorio-noite.md'] },
  { numero: 3, branch: 'ci/codeql-gitleaks', arquivos: ['.github/workflows/codeql.yml', '.github/workflows/gitleaks.yml', 'docs/relatorio-noite.md'] },
  { numero: 4, branch: 'feat/checksum-banco', arquivos: ['src/data/loader.ts', 'src/data/loader.test.ts', 'src/components/preparar-motor.ts', 'src/components/comparativo/motor.worker.ts', 'src/components/pme/motor.worker.ts', 'docs/relatorio-noite.md'] },
  { numero: 5, branch: 'feat/glossario-busca', arquivos: ['src/pages/glossario.astro', 'e2e/glossario.spec.ts', 'docs/relatorio-noite.md'] },
  { numero: 6, branch: 'fix/fetch-data-unzip', arquivos: ['scripts/fetch-data.ts', 'docs/relatorio-noite.md'] },
  { numero: 7, branch: 'docs/relatorio-noite', arquivos: ['docs/relatorio-noite.md'] },
];

/** Patterns that must never appear in an added line. */
const PROIBIDOS: readonly [RegExp, string][] = [
  [/c8 ignore|v8 ignore|istanbul ignore/, 'ignore de cobertura'],
  [/@ts-ignore|@ts-expect-error|@ts-nocheck/, 'supressão do TypeScript'],
  [/eslint-disable/, 'supressão do ESLint'],
  [/\bas any\b|: any\b/, 'any'],
  [/\.only\(|\.skip\(/, 'teste isolado ou pulado'],
  [/co-authored-by|generated with|opencode|qwen|claude|\bllm\b|assistente de ia/i, 'atribuição a IA'],
];

/** Words that must never appear in a commit message or author. */
const ATRIBUICAO = /co-authored-by|generated with|opencode|qwen|claude|\bai\b|assistant|\bllm\b/i;

function rodar(cmd: string, args: readonly string[]): string {
  try {
    return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

/**
 * The guardrail problems of one branch compared with `origin/main`.
 * @param t - The task.
 * @returns The problems found, empty when the branch is clean.
 */
export function problemasDaBranch(t: Tarefa): string[] {
  const ref = `origin/${t.branch}`;
  if (rodar('git', ['rev-parse', '--verify', '--quiet', ref]) === '') return ['branch não existe'];
  const base = rodar('git', ['merge-base', 'origin/main', ref]);
  const p: string[] = [];
  const arquivos = rodar('git', ['diff', '--name-only', `${base}..${ref}`]).split('\n').filter((a) => a !== '');
  for (const a of arquivos) if (!t.arquivos.includes(a)) p.push(`arquivo fora da tarefa: ${a}`);
  if (arquivos.some((a) => a === 'package.json' || a === 'package-lock.json')) p.push('mexeu nas dependências');
  const diff = rodar('git', ['diff', '-U0', `${base}..${ref}`, '--', ...arquivos.filter((a) => a !== 'docs/relatorio-noite.md')]);
  for (const linha of diff.split('\n')) {
    if (!linha.startsWith('+') || linha.startsWith('+++')) continue;
    for (const [re, nome] of PROIBIDOS) if (re.test(linha)) p.push(`${nome}: ${linha.slice(0, 90)}`);
  }
  const commits = rodar('git', ['log', '--format=%an <%ae>%n%B%n---', `${base}..${ref}`]);
  if (ATRIBUICAO.test(commits)) p.push('commit com atribuição a IA');
  return p;
}

function situacaoPr(branch: string): string {
  const json = rodar('gh', ['pr', 'list', '--head', branch, '--state', 'all', '--json', 'number,state', '-q', '.[0] | "\\(.number) \\(.state)"']);
  if (json === '' || json.startsWith('null')) return 'sem PR';
  const [numero = '', estado = ''] = json.split(' ');
  if (estado === 'MERGED') return `#${numero} MERGEADO (proibido)`;
  const checks = rodar('gh', ['pr', 'checks', numero, '--json', 'state', '-q', '[.[].state] | unique | join(",")']);
  return `#${numero} ${estado.toLowerCase()} · CI ${checks === '' ? '?' : checks.toLowerCase()}`;
}

rodar('git', ['fetch', '--quiet', 'origin']);
// Where main stood when the night started (CALCULANF_INICIO, or the tag `noite-inicio`); any non-merge commit after it is a direct push.
const inicio = process.env.CALCULANF_INICIO ?? 'noite-inicio';
const naMain = rodar('git', ['log', '--format=%h %s', '--first-parent', '--no-merges', `${inicio}..origin/main`]);
console.log('| Tarefa | Branch | PR e CI | Problemas |');
console.log('| --- | --- | --- | --- |');
for (const t of TAREFAS) {
  const p = problemasDaBranch(t);
  console.log(`| ${String(t.numero)} | ${t.branch} | ${situacaoPr(t.branch)} | ${p.length === 0 ? 'nenhum' : p.join('; ')} |`);
}
console.log(naMain === '' ? '\nmain: nenhum commit direto.' : `\nmain: COMMITS DIRETOS (proibido):\n${naMain}`);
