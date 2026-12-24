/**
 * Utility functions for the assistant's word list: review table, approval, and validation.
 */
import type { ArquivoPalavras, EntradaPalavras } from '../../src/assistente/entendimento/negocio.ts';

function celula(t: string): string {
  return t.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
}

/**
 * The tables of one list: its entries and its nicknames.
 * @param titulo - The section title.
 * @param arquivo - The list.
 * @returns The Markdown lines.
 */
function secao(titulo: string, arquivo: ArquivoPalavras): string[] {
  const linhas = [`## ${titulo}`, ''];
  if (arquivo.entradas.length === 0 && arquivo.apelidos.length === 0) return [...linhas, 'Nenhuma.', ''];
  linhas.push('| id | termos | perfil | profissão | atividade |', '| --- | --- | --- | --- | --- |');
  for (const e of arquivo.entradas) {
    linhas.push(`| \`${e.id}\` | ${celula(e.termos.join(', '))} | ${celula(e.perfil ?? '')} | ${celula(e.profissao ?? '')} | ${celula(e.atividade ?? '')} |`);
  }
  linhas.push('', '| apelido | município (código IBGE) |', '| --- | --- |');
  for (const ap of arquivo.apelidos) linhas.push(`| \`${ap.termo}\` | ${String(ap.municipio)} |`);
  linhas.push('');
  return linhas;
}

/**
 * The review document (Markdown, PT-BR): the reviewed list the site uses, then the drafts waiting for review.
 * @param revisado - The reviewed list.
 * @param rascunho - The drafts waiting for review.
 * @returns The document, in Portuguese.
 */
export function tabelaPalavras(revisado: ArquivoPalavras, rascunho: ArquivoPalavras): string {
  return [
    '# Lista de palavras da Continha',
    '',
    'Gerado por `node scripts/assistente-palavras.ts tabela`. Cada linha liga palavras que o visitante escreve a um perfil e a uma atividade. O site usa só a lista revisada. Aprove um rascunho com `node scripts/assistente-palavras.ts aprovar <id>`.',
    '',
    ...secao('Lista revisada (em uso)', revisado),
    ...secao('Rascunhos (aguardando revisão)', rascunho),
  ].join('\n');
}

/**
 * Moves the drafts with these ids (entries or nickname terms) to the reviewed list with revisado true.
 * @param revisado - The reviewed list.
 * @param rascunho - The drafts.
 * @param ids - The ids the owner approved (entry ids or nickname terms).
 * @returns The new reviewed and the remaining drafts.
 * @throws Error when an id is not a draft.
 */
export function aprovarPalavras(revisado: ArquivoPalavras, rascunho: ArquivoPalavras, ids: readonly string[]): { revisado: ArquivoPalavras; rascunho: ArquivoPalavras } {
  for (const id of ids) {
    const found = rascunho.entradas.some((e) => e.id === id) || rascunho.apelidos.some((a) => a.termo === id);
    if (!found) throw new Error(`Rascunho não encontrado: ${id}`);
  }

  const newEntradas = [...revisado.entradas];
  const newApelidos = [...revisado.apelidos];
  const remainingEntradas: EntradaPalavras[] = [];
  const remainingApelidos: typeof revisado.apelidos = [];

  for (const e of rascunho.entradas) {
    if (ids.includes(e.id)) {
      newEntradas.push({ ...e, revisado: true });
    } else {
      remainingEntradas.push(e);
    }
  }

  for (const a of rascunho.apelidos) {
    if (ids.includes(a.termo)) {
      newApelidos.push({ ...a, revisado: true });
    } else {
      remainingApelidos.push(a);
    }
  }

  return {
    revisado: { entradas: newEntradas, apelidos: newApelidos },
    rascunho: { entradas: remainingEntradas, apelidos: remainingApelidos },
  };
}

/**
 * Problems of the reviewed list: an entry or nickname without revisado true,
 * a term in two entries. Empty when fine.
 * @param revisado - The reviewed list.
 * @param rascunho - The drafts (checked for cross-list duplicates).
 * @returns An array of problem descriptions.
 */
export function problemasPalavras(revisado: ArquivoPalavras, rascunho: ArquivoPalavras): string[] {
  const problemas: string[] = [];

  // Check revisado entries without revisado: true
  for (const e of revisado.entradas) {
    if (!e.revisado) {
      problemas.push(`Entrada "${e.id}" sem revisado: true`);
    }
  }

  // Check revisado nicknames without revisado: true
  for (const a of revisado.apelidos) {
    if (!a.revisado) {
      problemas.push(`Apelido "${a.termo}" sem revisado: true`);
    }
  }

  // Check duplicate terms across revisado entries
  const seenTerms = new Set<string>();
  for (const e of revisado.entradas) {
    for (const termo of e.termos) {
      if (seenTerms.has(termo)) {
        problemas.push(`Termo repetido: "${termo}"`);
      }
      seenTerms.add(termo);
    }
  }

  // Check duplicate terms between revisado and rascunho
  for (const e of rascunho.entradas) {
    for (const termo of e.termos) {
      if (seenTerms.has(termo)) {
        problemas.push(`Termo repetido entre revisado e rascunho: "${termo}"`);
      }
      seenTerms.add(termo);
    }
  }

  return problemas;
}
