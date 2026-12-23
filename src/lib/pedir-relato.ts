/**
 * Opens the error report already filled in, from anywhere on the page. Nothing is sent: the
 * visitor reads, completes and sends the form themselves.
 */

/** Name of the event the report form listens to. */
export const EVENTO_RELATO = 'calculanf:relatar';

/** Text that goes into the report form. */
export interface PreRelato {
  problema: string;
  esperado?: string;
}

/**
 * Asks the report form to open with this text.
 * @param pre - What goes into "O que deu errado?" and, optionally, "O que você esperava?".
 * @param alvo - Where to dispatch; defaults to `document`.
 */
export function pedirRelato(pre: PreRelato, alvo: EventTarget = document): void {
  alvo.dispatchEvent(new CustomEvent<PreRelato>(EVENTO_RELATO, { detail: pre }));
}

/** What Continha said, for a report about it. */
export type FalaContinha = { tipo: 'resposta'; pergunta: string; id: string; versao: string } | { tipo: 'nao-sei'; pergunta: string; versao: string };

/**
 * Writes the report text about one of Continha's answers: the question, which entry answered and
 * the base version, so the owner can find it, then a line for the visitor to complete.
 * @param f - The question and what Continha did with it.
 * @returns The text for "O que deu errado?".
 */
export function textoRelatoContinha(f: FalaContinha): string {
  return f.tipo === 'resposta'
    ? `A Continha respondeu algo errado.\nPergunta: "${f.pergunta}"\nResposta usada: ${f.id} (base ${f.versao})\nO que está errado: `
    : `A Continha não soube responder.\nPergunta: "${f.pergunta}" (base ${f.versao})\nO que eu queria saber: `;
}
