/**
 * The site's tools, as planned in docs/roadmap.md. They feed the home tiles and the
 * "em breve" pages; a tool becomes `disponivel` when its OpenSpec change ships.
 */

/** One tool of the site. */
export interface Ferramenta {
  /** Page path. */
  href: string;
  /** Title of the tile and the page. */
  titulo: string;
  /** One line in plain Portuguese: what it answers. */
  pergunta: string;
  /** What it will show, from the roadmap. */
  descricao: string;
  /** Tile color (a pastel or the lime). */
  cor: string;
  /** False while the OpenSpec change is not implemented. */
  disponivel: boolean;
}

/** The four calculators, in the roadmap's order of priority. */
export const FERRAMENTAS: readonly Ferramenta[] = [
  {
    href: '/comparativo',
    titulo: 'Antes e depois',
    pergunta: 'Quanto muda o meu imposto?',
    descricao: 'O sistema atual (PIS, Cofins, ICMS, ISS e IPI) lado a lado com o novo (CBS, IBS e IS), ano a ano na transição de 2026 a 2033.',
    cor: 'var(--color-pastel-rosa)',
    disponivel: false,
  },
  {
    href: '/simulador-pme',
    titulo: 'Simulador PME',
    pergunta: 'Simples ou regime regular?',
    descricao: 'Para MEI, PJ de tecnologia, saúde, comércio e serviços: compara o Simples Nacional com o regime regular, com o IR e o INSS do sócio, e mostra a opção de menor carga.',
    cor: 'var(--color-lima)',
    disponivel: false,
  },
  {
    href: '/simulador-empresa',
    titulo: 'Simulador empresa',
    pergunta: 'Lucro Presumido ou Real?',
    descricao: 'CBS e IBS no Lucro Presumido e no Lucro Real, com os créditos das compras.',
    cor: 'var(--color-pastel-azul)',
    disponivel: false,
  },
  {
    href: '/calculadora-itens',
    titulo: 'Itens da nota',
    pergunta: 'Quanto vai em cada item?',
    descricao: 'O cálculo item a item de uma nota, pelo código do produto ou do serviço, com as mesmas regras da calculadora oficial da Receita.',
    cor: 'var(--color-pastel-verde)',
    disponivel: false,
  },
];
