/**
 * Review of the assistant's drafts (assistant-mascot design, decision 6): the owner's review table
 * and the promotion of the entries the owner approved into the shipped base.
 */
import type { Entrada } from '../../src/assistente/busca.ts';

/** The shipped base file. */
export interface ArquivoBase {
  versao: string;
  entradas: Entrada[];
}

function celula(t: string): string {
  return t.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
}

/**
 * The review table of the drafts, in Markdown, one row per entry, grouped by source.
 * @param rascunhos - The drafts waiting for review.
 * @returns The table document, in Portuguese.
 */
export function tabelaRevisao(rascunhos: readonly Entrada[]): string {
  const linhas = [
    '# Base da Continha: rascunhos para revisão',
    '',
    'Gerado por `node scripts/assistente-base.ts tabela`. Cada resposta só aparece no site depois de aprovada pelo dono.',
    'A conferência automática já garantiu que o trecho existe na fonte e que a resposta não traz número, percentual, ano ou mês fora do trecho.',
    '',
    'Para aprovar: `node scripts/assistente-base.ts aprovar <id> [<id>...]`.',
    '',
  ];
  const fontes = [...new Set(rascunhos.map((e) => e.fonte.titulo))];
  for (const f of fontes) {
    const doGrupo = rascunhos.filter((e) => e.fonte.titulo === f);
    const exemplo = doGrupo[0];
    linhas.push(`## ${f}`, '', `Fonte: ${exemplo?.fonte.url ?? ''}${exemplo?.fonte.data === undefined ? '' : ` (publicada em ${exemplo.fonte.data})`}, consultada em ${exemplo?.fonte.consultado ?? ''}.`, '');
    linhas.push('| id | Pergunta | Resposta | Trecho da fonte | Variações |', '| --- | --- | --- | --- | --- |');
    for (const e of doGrupo) linhas.push(`| \`${e.id}\` | ${celula(e.perguntas[0] ?? '')} | ${celula(e.resposta)} | ${celula(e.trecho)} | ${String(e.perguntas.length)} |`);
    linhas.push('');
  }
  return linhas.join('\n');
}

/**
 * Moves approved drafts into the base, marked reviewed.
 * @param base - The shipped base.
 * @param rascunhos - The drafts.
 * @param ids - The ids the owner approved.
 * @returns The new base and the drafts left.
 * @throws Error when an id is not a draft.
 */
export function aprovar(base: ArquivoBase, rascunhos: readonly Entrada[], ids: readonly string[]): { base: ArquivoBase; rascunhos: Entrada[] } {
  for (const id of ids) if (!rascunhos.some((e) => e.id === id)) throw new Error(`Rascunho não encontrado: ${id}`);
  const aprovados = rascunhos.filter((e) => ids.includes(e.id)).map((e) => ({ ...e, revisado: true }));
  return { base: { ...base, entradas: [...base.entradas, ...aprovados] }, rascunhos: rascunhos.filter((e) => !ids.includes(e.id)) };
}
