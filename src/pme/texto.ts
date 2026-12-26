/**
 * Plain-Portuguese texts of the small business result: warnings, exclusions, the split
 * explanation and the summary shared by print, copy, WhatsApp, e-mail and save.
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import { AVISO_EDUCATIVO, moeda, percentual, type Versoes } from '../comparativo/texto.ts';
import type { Divisao, MotivoLinha } from './divisao.ts';
import { NOMES_OPCOES, type AvisoOpcao } from './opcoes.ts';
import type { Exclusao, Recomendacao, ResultadoSimulacao } from './simular.ts';

const DOZE = Big(12);

/** The text of each warning an option can add. */
export const AVISOS_PME: Record<AvisoOpcao, string> = {
  'lucro-acima-do-isento': 'Parte do lucro passa do limite isento sem contabilidade completa. Com escrituração contábil, todo o lucro contábil pode sair isento: pergunte ao contador.',
  'retencao-dividendos': 'O lucro distribuído passa de R$ 50 mil no mês: a empresa retém 10% de imposto de renda na fonte (Lei 15.270/2025), que você pode compensar na declaração.',
  'irpfm-possivel': 'Sua renda passa de R$ 600 mil por ano: pode haver o imposto mínimo anual sobre altas rendas (IRPFM). Este simulador não calcula esse imposto.',
  'prejuizo': 'Com esses valores, a empresa fecha o mês no prejuízo: não sobra lucro para distribuir.',
  'credito-compras': 'Nesta opção, a empresa recupera como crédito a CBS e o IBS das compras de empresas que emitem nota.',
  'prazo-por-fora': 'Atenção ao prazo: para pagar CBS e IBS por fora no 1º semestre de 2027, a escolha terminou em 30/10/2026. Quem não escolheu fica com tudo dentro do DAS até junho. A próxima escolha é em março de 2027 e vale a partir de julho (LC 123/2006, art. 13, § 10; Resolução CGSN nº 194/2026).',
  'valor-repetido': 'Algum valor ainda não foi publicado para este ano: repetimos o último conhecido. Ele pode mudar.',
  'aliquota-referencia': 'As alíquotas de CBS e IBS a partir de 2029 ainda não foram fixadas: usamos as de referência, que você pode editar.',
};

/**
 * Why an option is out, in plain words.
 * @param x - The exclusion.
 * @returns The sentence.
 */
export function textoExclusao(x: Exclusao): string {
  const limite = x.limite === null ? '' : ` (${moeda(x.limite)} por ano)`;
  switch (x.motivo) {
    case 'mei-atividade': return 'MEI: só vale para as ocupações da lista do MEI, sem sócio e com até um empregado.';
    case 'mei-limite': return `MEI: o faturamento passa do limite do MEI${limite}.`;
    case 'simples-limite': return `Simples Nacional: o faturamento de 12 meses passa do limite do Simples${limite}.`;
    case 'fora-antes-de-2027': return 'Simples com IBS/CBS por fora: só existe a partir de 2027.';
    case 'acima-do-simulador': return `Faturamento acima do limite do Simples${limite}: use o simulador de empresas, que trata do Lucro Presumido e do Lucro Real nesse porte.`;
  }
}

/** The name of each row of "Ver outras divisões". */
export const MOTIVOS_LINHA: Record<MotivoLinha, string> = {
  'salario-minimo': 'Um salário mínimo',
  'fator-r': 'Pró-labore que leva o fator R a 28%',
  'margem': 'Fator R a 29%, com folga',
  'atual': 'O seu pró-labore atual',
  'teto-inss': 'No teto do INSS (só para comparar)',
};

/**
 * Why the best split is the best, in one sentence (spec owner-income: Split explained).
 * @param d - The best split of an option.
 * @returns The sentence.
 */
export function explicarDivisao(d: Divisao): string {
  const p = moeda(d.melhor.prolabore);
  switch (d.explicacao) {
    case 'sem-prolabore': return 'No MEI não há pró-labore: o que sobra depois do valor fixo mensal é seu.';
    case 'fator-r': return `Com ${p} de pró-labore, a folha chega a ${d.melhor.fatorR === null ? '28%' : percentual(d.melhor.fatorR)} do faturamento e o Simples usa o Anexo III, mais barato que o V. Abaixo disso, o imposto da empresa sobe mais do que o INSS e o IR economizados.`;
    case 'salario-minimo': return `O mínimo que a lei permite é um salário mínimo (${p}). Acima disso, cada real de pró-labore paga INSS e imposto de renda, enquanto o lucro distribuído é isento.`;
    case 'atual': return `O seu pró-labore atual (${p}) já é a divisão mais barata entre as testadas.`;
  }
}

/** The highlighted answer to "how much pró-labore leaves me the most money?". */
export interface DestaqueProlabore {
  /** The option the split belongs to (the cheapest one). */
  opcao: string;
  /** Null for the MEI, which has no pró-labore. */
  prolabore: BigDecimal | null;
  /** What the owner keeps per month: net pró-labore + distributed profit − tax on it. */
  ficaMes: BigDecimal;
  ficaAno: BigDecimal;
  /** Against the visitor's current pró-labore in the same option, when it differs. */
  atual: { prolabore: BigDecimal; ficaMes: BigDecimal; perdeMes: BigDecimal; perdeAno: BigDecimal } | null;
}

/**
 * The pró-labore that leaves the owner the most money, in the cheapest option. With the same
 * price, costs and payroll in every split, keeping the most is the same as paying the least tax.
 * @param rec - The recommendation of the year.
 * @returns The highlight.
 */
export function destaqueProlabore(rec: Recomendacao): DestaqueProlabore {
  const d = rec.melhor.divisao;
  const m = d.melhor;
  const atual = d.atual;
  return {
    opcao: rec.melhor.nome,
    prolabore: rec.melhor.opcao === 'mei' ? null : m.prolabore,
    ficaMes: m.rendaLiquida,
    ficaAno: m.rendaLiquida.multiply(DOZE),
    atual: atual === null || atual.diferencaAnual.signum() <= 0 ? null : {
      prolabore: atual.avaliacao.prolabore,
      ficaMes: atual.avaliacao.rendaLiquida,
      perdeMes: m.rendaLiquida.subtract(atual.avaliacao.rendaLiquida),
      perdeAno: m.rendaLiquida.subtract(atual.avaliacao.rendaLiquida).multiply(DOZE),
    },
  };
}

/**
 * The highlight in one sentence, for the summary.
 * @param d - The highlight.
 * @returns The sentence.
 */
export function fraseDestaque(d: DestaqueProlabore): string {
  const fica = `você fica com ${moeda(d.ficaMes)} por mês (${moeda(d.ficaAno)} por ano)`;
  const base = d.prolabore === null ? `No MEI não há pró-labore: ${fica}.` : `Pró-labore que deixa mais dinheiro com você: ${moeda(d.prolabore)} por mês, no ${d.opcao}. Assim ${fica}.`;
  return d.atual === null ? base : `${base} Com o seu pró-labore atual (${moeda(d.atual.prolabore)}), você fica com ${moeda(d.atual.perdeMes)} a menos por mês (${moeda(d.atual.perdeAno)} por ano).`;
}

/**
 * The plain-text summary shared by copy, WhatsApp, e-mail and save.
 * @param r - The simulation.
 * @param suposicoes - Assumptions from "Não sei" answers.
 * @param versoes - Data and database versions.
 * @param link - Link to the result.
 * @returns The text.
 */
export function resumoTextoPme(r: ResultadoSimulacao, suposicoes: readonly string[], versoes: Versoes, link: string): string {
  const p = r.principal;
  const linhas = ['CalculaNF: simulador de pequenas empresas', AVISO_EDUCATIVO, ''];
  if (p.recomendacao === null) linhas.push('Nenhuma opção deste simulador vale para o seu faturamento.');
  else {
    linhas.push(p.recomendacao.frase, fraseDestaque(destaqueProlabore(p.recomendacao)), '', `Em ${String(p.ano)}, por mês (impostos da empresa e do sócio, na melhor divisão):`);
    for (const o of p.ranking) linhas.push(`- ${o.nome}: ${moeda(o.total)} (pró-labore de ${moeda(o.divisao.melhor.prolabore)}; ${moeda(o.total.multiply(DOZE))} por ano)`);
  }
  if (p.ranking.some((o) => o.divisao.melhor.avisos.includes('prazo-por-fora'))) linhas.push('', AVISOS_PME['prazo-por-fora']);
  if (p.excluidas.length > 0) linhas.push('', 'Fora da comparação:', ...p.excluidas.map((x) => `- ${textoExclusao(x)}`));
  linhas.push('', 'A opção mais barata ano a ano:');
  for (const a of r.transicao) {
    const nome = a.melhor === null ? 'nenhuma' : NOMES_OPCOES[a.melhor];
    linhas.push(`${String(a.ano)}: ${nome}${a.mudou ? ' (muda)' : ''}`);
  }
  if (suposicoes.length > 0) linhas.push('', 'Suposições:', ...suposicoes.map((s) => `- ${s}`));
  linhas.push('', `Dados: ${versoes.dados}; banco oficial: ${versoes.banco ?? 'não informado'}.`, link);
  return linhas.join('\n');
}
