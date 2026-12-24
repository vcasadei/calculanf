/**
 * The printed "Nota da simulação" (docs/brand/guia.md, "Saídas" and "Impressão"): the header boxes
 * of a result printed or saved as PDF, in the shape of an invoice, from the page and what the
 * visitor filled in.
 */
import type { ContextoPagina, ValorDaPagina } from './contexto-pagina.ts';

/** The printed calculators, by path prefix. */
const NOMES: readonly (readonly [string, string])[] = [
  ['/simulador-pme', 'Simulador PME: MEI, Simples ou Lucro Presumido'],
  ['/simulador-empresa', 'Simulador de empresas: Lucro Presumido ou Lucro Real'],
  ['/comparativo', 'Antes e depois: quanto muda o imposto'],
  ['/calculadora-itens', 'Calculadora de itens da nota'],
];

/** What the header of the printed note shows. */
export interface CabecalhoNota {
  /** The calculator's name. */
  simulador: string;
  /** The print date, dd/mm/aaaa. */
  data: string;
  /** What the visitor filled in, as the page shows it. */
  dados: ValorDaPagina[];
}

/**
 * The header of the printed note, or null on a page that is not a calculator.
 * @param caminho - The page's path.
 * @param contexto - What the visitor filled in, if anything.
 * @param agora - The moment of printing.
 * @returns The header, or null.
 */
export function cabecalhoNota(caminho: string, contexto: ContextoPagina | null, agora: Date): CabecalhoNota | null {
  const nome = NOMES.find(([prefixo]) => caminho.startsWith(prefixo))?.[1];
  if (nome === undefined) return null;
  const dd = String(agora.getDate()).padStart(2, '0');
  const mm = String(agora.getMonth() + 1).padStart(2, '0');
  return { simulador: nome, data: `${dd}/${mm}/${String(agora.getFullYear())}`, dados: Object.values(contexto?.respostas ?? {}) };
}

/**
 * The line printed in the bottom margin of every page: origin, print date, data source and
 * version, and the educational notice (docs/brand/guia.md, "Impressão").
 * @param data - The print date, dd/mm/aaaa.
 * @param versaoBanco - The official database version, or null while unknown.
 * @returns The line.
 */
export function linhaRodape(data: string, versaoBanco: string | null): string {
  const versao = versaoBanco === null ? '' : `, dados ${versaoBanco}`;
  return `Impresso de calculanf.com.br em ${data}. Fonte: calculadora oficial RTC da Receita Federal${versao}. Simulação educativa, sem valor fiscal: confirme com um contador.`;
}

/**
 * The print-only style that writes the footer line in each page's bottom margin, with the page
 * number, as a CSS string literal safely quoted.
 * @param linha - The footer line.
 * @returns The CSS.
 */
export function estiloRodape(linha: string): string {
  const texto = linha.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `@media print { @page { @bottom-left { content: "${texto}"; font: 7pt 'Public Sans', sans-serif; color: #54486A; vertical-align: top; padding-top: 4mm; border-top: 0.8px dashed #2A1E3B; } @bottom-right { content: counter(page) " / " counter(pages); white-space: nowrap; width: 14mm; font: 7pt 'IBM Plex Mono', monospace; color: #54486A; vertical-align: top; padding-top: 4mm; border-top: 0.8px dashed #2A1E3B; } } }`;
}

/**
 * Opens the closed sections of the result before printing, so the note carries every calculation
 * step and legal basis (result-sharing spec, "Print/PDF layout"). The operation's and items'
 * optional fields stay closed: they are inputs, not steps.
 * @param raiz - Where to look, usually the document.
 * @returns The sections it opened, to close again after printing.
 */
export function abrirPassos(raiz: ParentNode): HTMLDetailsElement[] {
  const fechados = [...raiz.querySelectorAll<HTMLDetailsElement>('main details:not([open]):not(.itens__avancados)')];
  for (const d of fechados) d.open = true;
  return fechados;
}
