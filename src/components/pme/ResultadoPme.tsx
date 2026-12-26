/**
 * The small business result (spec `small-business-simulator`, `owner-income` and site-shell
 * `calculation-transparency`): disclaimer first, the recommendation, the ranking with the best
 * split of each option, "Ver outras divisões", the options left out, the customers' credit, the
 * year-by-year view, assumptions, steps with sources, what is not considered and the share buttons.
 */
import { Big } from 'bigdecimal.js';
import type { JSX } from 'preact';
import { useEffect } from 'preact/hooks';
import { AVISO_EDUCATIVO, moeda, percentual, type Versoes } from '../../comparativo/texto.ts';
import { NOMES_OPCOES, type Avaliacao, type OpcaoId } from '../../pme/opcoes.ts';
import type { OpcaoRanqueada, ResultadoSimulacao } from '../../pme/simular.ts';
import { AVISOS_PME, destaqueProlabore, explicarDivisao, MOTIVOS_LINHA, resumoTextoPme, textoExclusao } from '../../pme/texto.ts';
import { linkDaSimulacao } from '../../lib/endereco.ts';
import Compartilhar from '../Compartilhar.tsx';

const DOZE = Big(12);
const ORDEM: readonly OpcaoId[] = ['mei', 'simples-dentro', 'simples-fora', 'presumido'];
/** Short names for the year-by-year table, so it fits a phone. */
const CURTOS: Record<OpcaoId, string> = { 'mei': 'MEI', 'simples-dentro': 'Simples (dentro)', 'simples-fora': 'Simples (por fora)', 'presumido': 'Presumido' };

interface Props {
  r: ResultadoSimulacao;
  suposicoes: readonly string[];
  versoes: Versoes;
}

function Passos({ a }: { a: Avaliacao }): JSX.Element {
  return (
    <ul class="passos">
      {a.empresa.map((l) => <li key={l.tributo}>{l.tributo}: <strong>{moeda(l.valor)}</strong></li>)}
      {a.passos.map((p, i) => (
        <li key={`${p.rotulo}-${String(i)}`}>
          {p.rotulo}: {p.aliquota !== null && <>{percentual(p.aliquota, 2)} sobre {moeda(p.base)} = </>}<strong>{moeda(p.valor)}</strong>{' '}
          (<a href={p.fonte.url} rel="noopener" target="_blank">{p.fonte.norma}{p.fonte.artigo === '—' ? '' : `, ${p.fonte.artigo}`}</a>)
        </li>
      ))}
    </ul>
  );
}

function CartaoOpcao({ o, primeira }: { o: OpcaoRanqueada; primeira: boolean }): JSX.Element {
  const m = o.divisao.melhor;
  return (
    <article class={`pme__opcao${primeira ? ' pme__opcao--melhor' : ''}`}>
      <h3>{o.nome}{primeira && <span class="pme__selo">mais barata</span>}</h3>
      <p class="pme__total"><strong>{moeda(o.total)}</strong> por mês ({moeda(o.total.multiply(DOZE))} por ano){!primeira && <> · {moeda(o.diferenca)} a mais por mês</>}</p>
      <dl class="pme__resumo">
        <dt>Impostos da empresa</dt><dd>{moeda(m.totalEmpresa)}</dd>
        {o.opcao !== 'mei' && <><dt>Pró-labore</dt><dd>{moeda(m.prolabore)}</dd></>}
        {o.opcao !== 'mei' && <><dt>INSS do sócio</dt><dd>{moeda(m.inssSocio)}</dd></>}
        {m.irpf !== null && <><dt>IR sobre o pró-labore</dt><dd>{moeda(m.irpf.valor)}</dd></>}
        <dt>Lucro distribuído</dt><dd>{moeda(m.lucro.lucro)}</dd>
        {m.lucro.retencao.signum() > 0 && <><dt>IR retido sobre o lucro</dt><dd>{moeda(m.lucro.retencao)}</dd></>}
        <dt>O que fica com você</dt><dd>{moeda(m.rendaLiquida)}</dd>
        {m.anexo !== null && <><dt>Anexo do Simples</dt><dd>{m.anexo}{m.fatorR !== null && ` (fator R ${percentual(m.fatorR)})`}</dd></>}
        {m.creditoClientes !== null && <><dt>Crédito dos clientes empresa</dt><dd>{moeda(m.creditoClientes)}</dd></>}
      </dl>
      {!primeira && m.avisos.includes('prazo-por-fora') && <p>{AVISOS_PME['prazo-por-fora']}</p>}
      <p>{explicarDivisao(o.divisao)}</p>
      {o.divisao.atual !== null && o.divisao.atual.diferencaAnual.signum() > 0 && (
        <p>Com o seu pró-labore atual ({moeda(o.divisao.atual.avaliacao.prolabore)}), você paga {moeda(o.divisao.atual.diferencaAnual)} a mais por ano nesta opção.</p>
      )}
      {o.divisao.linhas.length > 1 && (
        <details class="detalhes">
          <summary>Ver outras divisões</summary>
          <div class="tabela-rolagem" tabIndex={0} role="region" aria-label={`Outras divisões: ${o.nome}`}>
            <table class="tabela">
              <thead><tr><th scope="col">Divisão</th><th scope="col">Pró-labore</th><th scope="col">Total por mês</th><th scope="col">Fica com você</th></tr></thead>
              <tbody>
                {o.divisao.linhas.map((l) => (
                  <tr key={l.motivo} class={l.melhor ? 'pme__linha-melhor' : undefined}>
                    <th scope="row">{MOTIVOS_LINHA[l.motivo]}{l.melhor && ' (a melhor)'}</th>
                    <td>{moeda(l.avaliacao.prolabore)}</td><td>{moeda(l.avaliacao.total)}</td><td>{moeda(l.avaliacao.rendaLiquida)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      <details class="detalhes">
        <summary>Como chegamos a esse número</summary>
        <Passos a={m} />
        <p>CBS, IBS e o DAS vêm do motor de cálculo oficial da Receita Federal e das tabelas da LC 123/2006, rodando no seu navegador.</p>
      </details>
    </article>
  );
}

/** The highlighted answer: the pró-labore that leaves the owner the most money. */
function Destaque({ rec }: { rec: NonNullable<ResultadoSimulacao['principal']['recomendacao']> }): JSX.Element {
  const d = destaqueProlabore(rec);
  return (
    <div class="pme__destaque" aria-labelledby="pme-destaque-titulo">
      <p id="pme-destaque-titulo" class="rotulo">{d.prolabore === null ? 'No MEI não há pró-labore' : 'Seu pró-labore ideal'}</p>
      {d.prolabore !== null && <p class="pme__destaque-valor"><strong>{moeda(d.prolabore)}</strong> por mês</p>}
      <p>Assim você fica com <strong>{moeda(d.ficaMes)}</strong> por mês ({moeda(d.ficaAno)} por ano), somando o pró-labore líquido e o lucro distribuído{d.prolabore !== null && <>, no {d.opcao}</>}.</p>
      {d.atual !== null && <p>Com o seu pró-labore atual ({moeda(d.atual.prolabore)}), você fica com <strong>{moeda(d.atual.perdeMes)} a menos</strong> por mês ({moeda(d.atual.perdeAno)} por ano).</p>}
      <p class="pme__destaque-porque">{explicarDivisao(rec.melhor.divisao)}</p>
    </div>
  );
}

/** The result. */
export default function ResultadoPme({ r, suposicoes, versoes }: Props): JSX.Element {
  const link = typeof location === 'undefined' ? 'https://calculanf.com.br/simulador-pme' : linkDaSimulacao();
  const p = r.principal;
  const rec = p.recomendacao;
  // The deadline is shown next to the option it is about, not in the list at the end.
  const avisos = [...new Set(p.ranking.flatMap((o) => o.divisao.melhor.avisos))].filter((a) => a !== 'prazo-por-fora');
  const presentes = ORDEM.filter((op) => r.transicao.some((a) => a.totais[op] !== undefined));
  useEffect(() => {
    const abrir = (): void => { for (const d of document.querySelectorAll<HTMLDetailsElement>('.resultado details')) d.open = true; };
    window.addEventListener('beforeprint', abrir);
    return () => { window.removeEventListener('beforeprint', abrir); };
  }, []);
  return (
    <section class="resultado" aria-labelledby="resultado-titulo">
      <p class="fita aviso-educativo">{AVISO_EDUCATIVO}</p>
      {rec === null
        ? <h2 id="resultado-titulo">Nenhuma opção deste simulador vale para o seu faturamento.</h2>
        : <h2 id="resultado-titulo">{rec.frase}</h2>}
      {rec?.melhor.divisao.melhor.avisos.includes('prazo-por-fora') === true && <p><strong>{AVISOS_PME['prazo-por-fora']}</strong></p>}
      {rec !== null && <Destaque rec={rec} />}
      <p class="pme__nota">Valores de {p.ano}, por mês, com o mesmo preço para o cliente em todas as opções. O total soma os impostos da empresa e os do sócio, na divisão entre pró-labore e lucro que custa menos em cada opção.</p>
      {p.ranking.map((o, i) => <CartaoOpcao key={o.opcao} o={o} primeira={i === 0} />)}
      {p.excluidas.length > 0 && (
        <>
          <h3>Fora da comparação</h3>
          <ul>{p.excluidas.map((x) => (
            <li key={`${x.opcao}-${x.motivo}`}>{textoExclusao(x)}{x.fonte !== null && <> (<a href={x.fonte.url} rel="noopener" target="_blank">{x.fonte.norma}, {x.fonte.artigo}</a>)</>}</li>
          ))}</ul>
        </>
      )}
      <h3>A melhor opção muda com os anos?</h3>
      <div class="tabela-rolagem" tabIndex={0} role="region" aria-label="Tabela ano a ano (role para os lados no celular)">
        <table class="tabela">
          <caption>Total por mês de cada opção, de 2026 a 2033</caption>
          <thead><tr><th scope="col">Ano</th>{presentes.map((op) => <th key={op} scope="col"><abbr title={NOMES_OPCOES[op]}>{CURTOS[op]}</abbr></th>)}<th scope="col">Mais barata</th></tr></thead>
          <tbody>
            {r.transicao.map((a) => (
              <tr key={a.ano} class={a.mudou ? 'pme__linha-muda' : undefined}>
                <th scope="row">{a.ano}</th>
                {presentes.map((op) => <td key={op}>{a.totais[op] === undefined ? '—' : moeda(a.totais[op])}</td>)}
                <td>{a.melhor === null ? 'nenhuma' : CURTOS[a.melhor]}{a.mudou && <strong> (muda)</strong>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(suposicoes.length > 0 || avisos.length > 0) && (
        <>
          <h3>Suposições e avisos</h3>
          <ul>{[...suposicoes, ...avisos.map((a) => AVISOS_PME[a])].map((s) => <li key={s}>{s}</li>)}</ul>
        </>
      )}
      <details class="detalhes">
        <summary>O que esta simulação não considera</summary>
        <ul>{r.naoConsiderado.map((n) => <li key={n}>{n}</li>)}</ul>
        <p>Por isso o resultado não é uma recomendação: leve-o ao seu contador antes de mudar de regime.</p>
      </details>
      <p class="resultado__versoes">Dados legais: {versoes.dados}. Banco oficial da Receita: {versoes.banco ?? 'carregando'}. <a href="/como-calculamos">Como calculamos</a></p>
      <Compartilhar texto={resumoTextoPme(r, suposicoes, versoes, link)} link={link} assunto="Simples, MEI ou Lucro Presumido? (CalculaNF)" />
    </section>
  );
}
