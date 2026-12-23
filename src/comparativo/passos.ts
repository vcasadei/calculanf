/**
 * The plain-language steps of a result, each amount with its legal basis (change
 * add-legacy-vs-new-comparison, task 7.2). The page shows them under "Como chegamos a esses números".
 */
import { Big } from 'bigdecimal.js';
import type { ResultadoComparacao, Tributacao } from './comparar.ts';
import type { Fonte } from './dados.ts';
import { moeda, percentual } from './texto.ts';
import type { AnoTransicao } from './transicao.ts';

const UM = Big(1);
/** The official table that maps each kind of revenue to its annex (spec simples-nacional-calculation, Annex from the official table). */
const FONTE_TABELA_ATIVIDADES: Fonte = { norma: 'Banco oficial da calculadora da Receita', artigo: 'tabela ATIVIDADE_SIMPLES_NACIONAL', url: 'https://calculanf.com.br/como-calculamos' };

/** One step: a sentence and the law behind it. */
export interface Passo {
  texto: string;
  /** Legal basis; null only for steps that carry no amount. */
  fonte: Fonte | null;
  /** The official engine's own step-by-step text, when the amount came from it. */
  detalhe?: string;
}

/**
 * The steps of one year: today's taxes (legacy estimate or DAS), what the Simples pays apart, the
 * transition share of ICMS and ISS, and CBS and IBS from the official engine.
 * @param t - The year's taxes.
 * @param transicao - The year's schedule (for the shares and the rates' sources).
 * @returns The steps, in the order they add up.
 */
export function passosDoAno(t: Tributacao, transicao: AnoTransicao): Passo[] {
  const passos: Passo[] = [];
  for (const p of t.legado?.parcelas ?? []) {
    if (p.aliquota.signum() === 0) continue;
    const credito = p.credito.signum() > 0 ? `, menos ${moeda(p.credito)} de crédito das compras` : '';
    passos.push({ texto: `${p.tributo}: ${percentual(p.aliquota, 2)} sobre ${moeda(p.base)} = ${moeda(p.debito)}${credito}. Fica ${moeda(p.valor)}.`, fonte: p.fonte });
  }
  const das = t.das;
  if (das !== null) {
    passos.push({
      texto: `DAS: faixa ${String(das.aliquota.faixa)} do Anexo ${das.anexo}, alíquota efetiva de ${percentual(das.aliquota.efetiva, 2)} sobre ${moeda(t.valorOperacao)} = ${moeda(das.das)}. Desse valor, ${moeda(t.impostosAntigos)} são impostos sobre o consumo.`,
      fonte: das.fontes[0] ?? null,
    });
    if (das.cppForaDoDas !== null) {
      const c = das.cppForaDoDas;
      const valor = c.valor === null ? 'a folha não foi informada' : `${moeda(c.valor)} por mês`;
      passos.push({ texto: `Anexo IV: o INSS da empresa (CPP) é pago fora do DAS, ${percentual(c.aliquota, 0)} da folha: ${valor}. Não é imposto sobre o consumo e não muda com a reforma.`, fonte: c.fonte });
    }
    if (das.acimaDoSublimite !== null) {
      passos.push({
        texto: `O faturamento de 12 meses passa de ${moeda(das.acimaDoSublimite.sublimite)} (sublimite): o ICMS e o ISS saem do DAS e são pagos pelas regras normais do estado e do município. Esses valores não entraram no cálculo, então os impostos de hoje aparecem menores do que são.`,
        fonte: das.acimaDoSublimite.fonte,
      });
    }
  }
  if (t.legado !== null && !transicao.sistemaAtual) {
    const ano = String(transicao.ano);
    if (!transicao.pisCofins) passos.push({ texto: `Em ${ano}, o PIS e a Cofins já não existem: a CBS ficou no lugar deles.`, fonte: transicao.fundamentos[1] ?? null });
    const fator = transicao.fatorIcmsIss;
    if (fator.signum() === 0) passos.push({ texto: `Em ${ano}, o ICMS e o ISS já não existem: o IBS ficou no lugar deles.`, fonte: transicao.fundamentos[0] ?? null });
    else if (fator.compareTo(UM) < 0) passos.push({ texto: `Em ${ano}, o ICMS e o ISS são cobrados a ${percentual(fator, 0)} da alíquota de hoje.`, fonte: transicao.fundamentos[0] ?? null });
  }
  const novo = t.novo;
  if (novo !== null) {
    const al = transicao.aliquotas;
    const teste = t.novoInformativo ? ' É um teste: compensado com PIS/Cofins, não soma ao imposto.' : '';
    const linhas: [string, typeof novo.cbs, typeof novo.aliquotas.cbs, Fonte | undefined, string][] = [
      ['CBS', novo.cbs, novo.aliquotas.cbs, al?.cbs.fonte, novo.memoria.cbs],
      ['IBS estadual', novo.ibsUf, novo.aliquotas.ibsUf, al?.ibsEstadual.fonte, novo.memoria.ibsUF],
      ['IBS municipal', novo.ibsMun, novo.aliquotas.ibsMun, al?.ibsMunicipal.fonte, novo.memoria.ibsMun],
    ];
    for (const [nome, valor, pontos, fonte, memoria] of linhas) {
      passos.push({
        texto: `${nome}: ${percentual(pontos.movePointLeft(2), 2)} sobre ${moeda(novo.base)} = ${moeda(valor)}, calculado pelo motor oficial da Receita.${nome === 'CBS' ? teste : ''}`,
        fonte: fonte ?? transicao.fundamentos[1] ?? null,
        detalhe: memoria,
      });
    }
  }
  return passos;
}

/**
 * How the Simples annex and the 12-month revenue were found.
 * @param r - The comparison result.
 * @returns The steps; empty outside the Simples.
 */
export function passosDoSimples(r: ResultadoComparacao): Passo[] {
  const s = r.simples;
  const das = r.hoje.das;
  if (s == null || das === null) return [];
  const passos: Passo[] = [];
  const origem = s.tipoReceita === null ? ' (suposto: a empresa não informou o tipo de receita)' : `, pela tabela oficial da Receita para "${s.tipoReceita}"`;
  passos.push({ texto: `Anexo ${das.anexo} do Simples${origem}.`, fonte: s.tipoReceita === null ? null : FONTE_TABELA_ATIVIDADES });
  if (s.fatorR !== null) {
    const f = s.fatorR;
    const conclusao = f.anexo === 'III'
      ? `a partir de ${percentual(f.limiar, 0)}: Anexo III.`
      : `abaixo de ${percentual(f.limiar, 0)}: Anexo V. Com ${moeda(f.faltaMensal)} a mais de folha por mês, seria o Anexo III.`;
    passos.push({ texto: `Fator R: folha de 12 meses ÷ faturamento de 12 meses = ${percentual(f.fator, 2)}, ${conclusao}`, fonte: f.fonte });
  }
  if (s.proporcional) {
    passos.push({
      texto: 'Empresa com menos de 12 meses: o faturamento de 12 meses é a média dos meses de atividade vezes 12.',
      fonte: { norma: 'LC 123/2006', artigo: 'art. 18, § 2º', url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm' },
    });
  }
  return passos;
}
