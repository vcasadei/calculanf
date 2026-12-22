/**
 * Decides whether a refresh run needs the repository owner, and writes the GitHub issue that
 * tells them (GitHub e-mails the assignee). Pure functions: `scripts/notify-owner.ts` gathers
 * the facts with the GitHub CLI and applies the actions decided here.
 */

/** Label of the issues the refresh opens. */
export const LABEL = 'atualizacao-receita';

/** One TypeScript source and the upstream files it ports (`scripts/ported-files.json`). */
export interface PortedFile {
  source: string;
  ports: string[];
}

/** An open issue with the label. */
export interface IssueAberta {
  number: number;
  title: string;
}

/** What happened in a refresh run. */
export interface ResultadoRefresh {
  /** Upstream commit the run processed. */
  commit: string;
  /** Upstream commit of the previous data release, or null when there is none. */
  ultimoPublicado: string | null;
  /** Job that failed first, or null when every job passed. */
  falhou: 'referencias' | 'paridade' | 'publicacao' | null;
  /** Whether a release was created for `commit`. */
  publicado: boolean;
  /** Parity differences, as printed by `scripts/check-parity.ts`. */
  diferencas: Diferenca[];
  /** Ported upstream files changed between `ultimoPublicado` and `commit`. */
  portadosAlterados: string[];
  /** Link to the workflow run. */
  urlExecucao: string;
}

/** One fixture whose answer differs from the official API. */
export interface Diferenca {
  fixture: string;
  detalhe: string;
}

/** What the notification step must do. */
export type Acao =
  | { tipo: 'abrir'; titulo: string; corpo: string }
  | { tipo: 'fechar'; numero: number; comentario: string };

/** Short form of a commit used in titles and tags. */
export function curto(commit: string): string {
  return commit.slice(0, 12);
}

/**
 * Glob matching for the patterns of `ported-files.json`: `*` matches within one folder,
 * `**` across folders.
 */
export function globMatch(pattern: string, path: string): boolean {
  const regex = pattern
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*/g, '§§')
    .replace(/\*/g, '[^/]*')
    .replace(/§§/g, '.*');
  return new RegExp(`^${regex}$`).test(path);
}

/** The changed upstream files that the engine ports. */
export function portadosAlterados(alterados: string[], portados: PortedFile[]): string[] {
  const padroes = portados.flatMap((f) => f.ports);
  return alterados.filter((arquivo) => padroes.some((p) => globMatch(p, arquivo)));
}

/** Reads the output of `scripts/check-parity.ts`: a `FALHA <fixture>` line followed by an indented detail. */
export function lerDiferencas(saida: string): Diferenca[] {
  const linhas = saida.split(/\r?\n/);
  const diferencas: Diferenca[] = [];
  linhas.forEach((linha, i) => {
    if (linha.startsWith('FALHA ')) diferencas.push({ fixture: linha.slice(6).trim(), detalhe: (linhas[i + 1] ?? '').trim() });
  });
  return diferencas;
}

const MAX_DIFERENCAS = 30;

/** Title of the issue for a run that needs a decision; it carries the short commit for deduplication. */
export function tituloIssue(r: ResultadoRefresh): string {
  const motivo = r.falhou === null ? 'dados publicados, código portado mudou' : `falha em ${r.falhou}`;
  return `Atualização da Receita ${curto(r.commit)}: ${motivo}`;
}

/** Body of the issue: what happened, what was and was not published, and what to decide. */
export function corpoIssue(r: ResultadoRefresh): string {
  const partes: string[] = [];
  const anterior = r.ultimoPublicado === null ? 'nenhuma' : `\`data-${r.ultimoPublicado}\``;
  if (r.falhou === null) {
    partes.push(
      `A Receita publicou o commit \`${r.commit}\` e a paridade passou: a release \`data-${r.commit}\` foi publicada e o site já pode usar os dados novos.`,
      '',
      'Mas arquivos Java que o motor do CalculaNF porta mudaram desde a publicação anterior. As respostas continuam iguais nas fixtures, e a mudança pode afetar casos que elas não cobrem.',
    );
  } else {
    const etapa = { referencias: 'a geração do banco e das respostas oficiais', paridade: 'a paridade', publicacao: 'a publicação da release' }[r.falhou];
    partes.push(
      `A Receita publicou o commit \`${r.commit}\` e ${etapa} falhou. **Nada foi publicado.**`,
      '',
      `O site continua com os dados da última release publicada (${anterior}).`,
    );
  }
  if (r.diferencas.length > 0) {
    partes.push('', `### Respostas diferentes da API oficial (${String(r.diferencas.length)})`, '', '| Fixture | Diferença |', '| --- | --- |');
    for (const d of r.diferencas.slice(0, MAX_DIFERENCAS)) partes.push(`| \`${d.fixture}\` | \`${d.detalhe.replaceAll('|', '\\|')}\` |`);
    if (r.diferencas.length > MAX_DIFERENCAS) partes.push('', `E mais ${String(r.diferencas.length - MAX_DIFERENCAS)}: veja o artefato \`parity-*\` da execução.`);
  }
  if (r.portadosAlterados.length > 0) {
    partes.push('', `### Arquivos Java portados que mudaram desde ${anterior}`, '', ...r.portadosAlterados.map((a) => `- \`${a}\``));
  }
  partes.push('', '### O que decidir', '');
  if (r.falhou === null) partes.push('- Compare as mudanças desses arquivos com o porte em `src/engine/` e `src/data/` e decida se o porte precisa ser atualizado.');
  else if (r.falhou === 'paridade') partes.push('- Atualize o porte para reproduzir as respostas novas, ou confirme que a mudança da Receita é um erro a ser ignorado.');
  else partes.push('- Veja o log da execução: pode ser uma falha passageira (rode o workflow de novo) ou uma mudança no repositório da Receita.');
  partes.push('- Enquanto isso, o site segue com os dados anteriores.', '', `Execução: ${r.urlExecucao}`);
  return partes.join('\n');
}

/**
 * The actions for a run, given the open issues with the label:
 * - a run that failed, or published while ported code changed, opens one issue, unless an open
 *   issue for the same commit exists (one e-mail per commit);
 * - a run that published closes, with a comment, every other open issue with the label.
 * A run that needs no decision and published nothing does nothing.
 */
export function decidir(r: ResultadoRefresh, abertas: IssueAberta[]): Acao[] {
  const acoes: Acao[] = [];
  const precisaDecidir = r.falhou !== null || (r.publicado && r.portadosAlterados.length > 0);
  const doCommit = abertas.filter((i) => i.title.includes(curto(r.commit)));
  if (precisaDecidir && doCommit.length === 0) acoes.push({ tipo: 'abrir', titulo: tituloIssue(r), corpo: corpoIssue(r) });
  if (r.publicado) {
    for (const issue of abertas) {
      if (precisaDecidir && doCommit.includes(issue)) continue;
      acoes.push({ tipo: 'fechar', numero: issue.number, comentario: `Resolvido: a release \`data-${r.commit}\` foi publicada com paridade total. ${r.urlExecucao}` });
    }
  }
  return acoes;
}
