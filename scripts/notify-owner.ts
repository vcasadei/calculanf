import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { findChangedPortedFiles } from './lib/notify-owner.ts';

/** Upstream commit of the latest published release. */
interface DataVersion {
  upstreamCommit: string;
}

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const UPSTREAM_COMMIT = process.env.UPSTREAM_COMMIT;
const PUBLISHED = process.env.PUBLISHED === 'true';
const PARITY_PASSED = process.env.PARITY_PASSED === 'true';

if (!GITHUB_TOKEN || !UPSTREAM_COMMIT) {
  console.error('GITHUB_TOKEN e UPSTREAM_COMMIT são obrigatórios.');
  process.exit(2);
}

const REPO = process.env.GITHUB_REPOSITORY ?? 'vcasadei/calculanf';
const LABEL = 'atualizacao-receita';

// Narrowed values (already checked above).
const commit = UPSTREAM_COMMIT;

// ── Helpers ──────────────────────────────────────────────────────────

function gh(args: string[]): string {
  return execFileSync('gh', args, {
    env: { ...process.env, GITHUB_TOKEN },
    encoding: 'utf8',
  }).trim();
}

/**
 * Lists the upstream Java files changed between two commits.
 * @param fromCommit - The older commit (exclusive).
 * @param toCommit - The newer commit (inclusive).
 * @returns Paths relative to the upstream repo root.
 */
function changedFiles(fromCommit: string, toCommit: string): string[] {
  const output = gh([
    'api',
    `repos/${REPO}/commits/${toCommit}`,
    '--jq',
    '.parents[].sha',
  ]);
  // If the commit has no parents (first commit), fall back to listing all files.
  const parent = output.split('\n').find((s) => s.length > 0) ?? fromCommit;
  const raw = gh([
    'api',
    `repos/${REPO}/compare/${parent}...${toCommit}`,
    '--jq',
    '.files[].filename',
  ]);
  return raw.split('\n').filter((s) => s.length > 0);
}

/**
 * Gets the upstream commit of the latest published data release.
 * @returns The commit string, or `null` if no release exists.
 */
function lastPublishedCommitFromVersion(): string | null {
  try {
    const output = gh([
      'release',
      'view',
      '--limit',
      '1',
      '--json',
      'assets',
      '-q',
      '.assets[] | select(.name == "version.json") | .browser_download_url',
    ]);
    if (!output) return null;
    const version = JSON.parse(execFileSync('curl', ['-s', output], { encoding: 'utf8' })) as DataVersion;
    return version.upstreamCommit;
  } catch {
    return null;
  }
}

// ── Issue management ─────────────────────────────────────────────────

/**
 * Lists open issues with the label, one per line: `<number> <title>`.
 */
function openIssuesWithLabel(): { number: number; title: string }[] {
  try {
    const jq = `.[] | "\\(.number) \\(.title)"`;
    const raw = gh(['issue', 'list', '--label', LABEL, '--state', 'open', '--json', 'number,title', '-q', jq]);
    if (!raw) return [];
    return raw
      .split('\n')
      .filter((s) => s.length > 0)
      .map((line) => {
        const space = line.indexOf(' ');
        return { number: Number.parseInt(line.slice(0, space), 10), title: line.slice(space + 1) };
      });
  } catch {
    return [];
  }
}

/**
 * Checks whether an open issue for the given commit already exists.
 */
function existingOpenIssue(commitStr: string): number | null {
  const issues = openIssuesWithLabel();
  const tag = `data-${commitStr}`;
  const found = issues.find((i) => i.title.includes(tag));
  return found?.number ?? null;
}

/**
 * Opens a new issue (or returns the existing one if deduplication finds it).
 */
function openIssue(title: string, body: string): number {
  const existing = existingOpenIssue(commit);
  if (existing !== null) {
    console.log(`Issue #${String(existing)} already open for this commit – skipping.`);
    return existing;
  }
  const number = Number(gh([
    'issue',
    'create',
    '--title',
    title,
    '--label',
    LABEL,
    '--assignee',
    process.env.GITHUB_ACTOR ?? '',
    '--body',
    body,
  ]));
  console.log(`Issue #${String(number)} opened.`);
  return number;
}

/**
 * Comments on an issue and closes it (used on successful publication).
 */
function closeIssue(number: number, comment: string): void {
  gh(['issue', 'comment', 'create', String(number), '--body', comment]);
  gh(['issue', 'close', String(number)]);
  console.log(`Issue #${String(number)} closed.`);
}

// ── Main ─────────────────────────────────────────────────────────────

const tag = `data-${commit}`;
const lastCommit = lastPublishedCommitFromVersion();

// Scenario: parity failed
if (!PARITY_PASSED) {
  const changed = changedFiles(lastCommit ?? commit, commit);
  const changedPorted = findChangedPortedFiles(changed, lastCommit);

  // Gather failing fixtures from the references artifact
  let failingFixtures = '';
  try {
    const refDir = 'release-artifacts/references/regime-geral';
    if (statSync(refDir, { throwIfNoEntry: false })?.isDirectory()) {
      const failures: string[] = [];
      const walk = (dir: string): void => {
        for (const name of readdirSync(dir)) {
          const full = join(dir, name);
          if (statSync(full).isDirectory()) walk(full);
          else if (name.endsWith('.json')) {
            const ref = JSON.parse(readFileSync(full, 'utf8')) as { status?: number; request?: string };
            if (ref.status !== undefined && ref.status >= 500) {
              failures.push(`${ref.request ?? full} (HTTP ${String(ref.status)})`);
            }
          }
        }
      };
      walk(refDir);
      if (failures.length > 0) {
        failingFixtures = `\n\n### Fixtures com erro interno (5xx)\n\n\`\`\`\n${failures.join('\n')}\n\`\`\``;
      }
    }
  } catch {
    // Artifact not available – skip fixture details.
  }

  const body = [
    `Paridade falhou para o commit upstream **${commit}** (${tag}).`,
    '',
    'O site continua servindo os dados da última publicação bem-sucedida.',
    '',
    '### O que verificar',
    '',
    '1. Confira se os arquivos Java portados mudaram no upstream.',
    '2. Se sim, porte as mudanças e rode os testes de paridade localmente.',
    '3. Se não, investigue a causa da falha.',
    failingFixtures,
    changedPorted.length > 0
      ? `\n\n### Arquivos Java portados alterados no upstream\n\n\`\`\`\n${changedPorted.join('\n')}\n\`\`\``
      : '',
  ].join('\n');

  openIssue(`Paridade falhou – ${tag}`, body);
  process.exit(0);
}

// Scenario: parity passed
if (PUBLISHED) {
  // Close any open issues for this commit
  const issues = openIssuesWithLabel();
  for (const issue of issues) {
    if (issue.title.includes(tag)) {
      closeIssue(issue.number, `Dados para ${tag} publicados com sucesso. Paridade: OK.`);
    }
  }
  console.log('Publicação bem-sucedida – issues fechadas.');
  process.exit(0);
}

// Scenario: commit already published (should be caught by check-existing, but just in case)
console.log(`Commit ${commit} já foi publicado ou foi pulado. Nada a fazer.`);
