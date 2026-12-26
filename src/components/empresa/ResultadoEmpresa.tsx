/**
 * The company result (spec `company-simulator` and site-shell `calculation-transparency`):
 * disclaimer first, the cheaper regime and the difference, each regime with its taxes, the credits
 * by supplier type, the year-by-year view, assumptions, steps with sources, what is not considered
 * and the share buttons. With an unknown profit, the break-even margin replaces the ranking.
 */
import { Fragment, type JSX } from 'preact';
import { useEffect } from 'preact/hooks';
import { AVISO_EDUCATIVO, moeda, percentual, type Versoes } from '../../comparativo/texto.ts';
import { NOMES_REGIMES, type AnoEmpresa, type AvaliacaoEmpresa, type ResultadoEmpresa as Resultado } from '../../empresa/simular.ts';
import { explicarDiferenca, fraseEmpresa, fraseEquilibrio, NAO_CONSIDERADO_EMPRESA, NOMES_FORNECEDORES, resumoTextoEmpresa } from '../../empresa/texto.ts';
import { linkDaSimulacao } from '../../lib/endereco.ts';
import Compartilhar from '../Compartilhar.tsx';

interface Props {
  r: Resultado;
  /** The same simulation with no purchase giving credit, when the supplier split is unknown. */
  semCredito: Resultado | null;
  suposicoes: readonly string[];
  versoes: Versoes;
}

function Regime({ v, primeiro, diferenca }: { v: AvaliacaoEmpresa; primeiro: boolean; diferenca: AnoEmpresa['diferenca'] }): JSX.Element {
  return (
    <article class={`pme__opcao${primeiro ? ' pme__opcao--melhor' : ''}`}>
      <h3>{NOMES_REGIMES[v.regime]}{primeiro && <span class="pme__selo">mais barato</span>}</h3>
      <p class="pme__total"><strong>{moeda(v.total)}</strong> por ano{!primeiro && <> · {moeda(diferenca)} a mais por ano</>}</p>
      <dl class="pme__resumo">
        {v.linhas.map((l) => (
          <Fragment key={l.tributo}><dt>{l.tributo}{l.igualNosDois === true && <small> (igual nos dois)</small>}</dt><dd>{l.valor.signum() < 0 ? `− ${moeda(l.valor.abs())}` : moeda(l.valor)}</dd></Fragment>
        ))}
      </dl>
      {v.prejuizo && <p>Sem lucro no ano, o IRPJ e a CSLL ficam zerados. O prejuízo pode ser compensado nos anos seguintes, o que não simulamos.</p>}
      <details class="detalhes">
        <summary>Como chegamos a esse número</summary>
        <ul class="passos">
          {v.passos.map((p, i) => (
            <li key={`${p.rotulo}-${String(i)}`}>
              {p.rotulo}: {p.aliquota !== null && <>{percentual(p.aliquota, 2)} sobre {moeda(p.base)} = </>}<strong>{moeda(p.valor)}</strong>{' '}
              (<a href={p.fonte.url} rel="noopener" target="_blank">{p.fonte.norma}{p.fonte.artigo === '—' ? '' : `, ${p.fonte.artigo}`}</a>)
            </li>
          ))}
        </ul>
        <p>CBS e IBS vêm do motor de cálculo oficial da Receita Federal, rodando no seu navegador, num mês típico (faturamento ÷ 12) multiplicado por 12.</p>
      </details>
    </article>
  );
}

function Creditos({ v }: { v: AvaliacaoEmpresa }): JSX.Element | null {
  if (v.creditos.length === 0) return null;
  return (
    <>
      <h3>Crédito de CBS e IBS por tipo de fornecedor</h3>
      <div class="tabela-rolagem" tabIndex={0} role="region" aria-label="Créditos por tipo de fornecedor">
        <table class="tabela">
          <thead><tr><th scope="col">Fornecedor</th><th scope="col">Compras no ano</th><th scope="col">Crédito no ano</th></tr></thead>
          <tbody>
            {v.creditos.map((c) => <tr key={c.tipo}><th scope="row">{NOMES_FORNECEDORES[c.tipo]}</th><td>{moeda(c.compras)}</td><td>{moeda(c.credito)}</td></tr>)}
          </tbody>
        </table>
      </div>
      {v.creditos.some((c) => c.tipo === 'simplesDentro') && <p>Do fornecedor do Simples que paga CBS e IBS dentro do DAS, o crédito é só a parte desses tributos no DAS dele, por isso é menor.</p>}
    </>
  );
}

/** The result. */
export default function ResultadoEmpresa({ r, semCredito, suposicoes, versoes }: Props): JSX.Element {
  const link = typeof location === 'undefined' ? 'https://calculanf.com.br/simulador-empresa' : linkDaSimulacao();
  const p = r.principal;
  useEffect(() => {
    const abrir = (): void => { for (const d of document.querySelectorAll<HTMLDetailsElement>('.resultado details')) d.open = true; };
    window.addEventListener('beforeprint', abrir);
    return () => { window.removeEventListener('beforeprint', abrir); };
  }, []);
  const faixa = semCredito?.principal ?? null;
  return (
    <section class="resultado" aria-labelledby="resultado-titulo">
      <p class="fita aviso-educativo">{AVISO_EDUCATIVO}</p>
      {p === null ? (
        <h2 id="resultado-titulo">{r.equilibrio === null ? '' : fraseEquilibrio(r.equilibrio, r.ano)}</h2>
      ) : (
        <>
          <h2 id="resultado-titulo">{fraseEmpresa(p)}</h2>
          <p class="pme__nota">{explicarDiferenca(p)}</p>
          {p.ranking.map((v, i) => <Regime key={v.regime} v={v} primeiro={i === 0} diferenca={p.diferenca} />)}
          {p.exclusoes.map((x) => (
            <p key={x.motivo}>O Lucro Presumido só vale até {moeda(x.limite)} de faturamento por ano (<a href={x.fonte.url} rel="noopener" target="_blank">{x.fonte.norma}, {x.fonte.artigo}</a>).</p>
          ))}
          {p.ranking[0] !== undefined && <Creditos v={p.ranking[0]} />}
          {faixa !== null && (
            <p>Se nenhuma compra desse crédito, o resultado seria: {faixa.ranking.map((v) => `${NOMES_REGIMES[v.regime]} ${moeda(v.total)} por ano`).join('; ')}.</p>
          )}
          <h3>O regime mais barato muda com os anos?</h3>
          <div class="tabela-rolagem" tabIndex={0} role="region" aria-label="Tabela ano a ano (role para os lados no celular)">
            <table class="tabela">
              <caption>Total por ano de cada regime, de 2026 a 2033</caption>
              <thead><tr><th scope="col">Ano</th><th scope="col">Presumido</th><th scope="col">Real</th><th scope="col">Mais barato</th></tr></thead>
              <tbody>
                {r.anos.map((a) => {
                  const total = (x: 'presumido' | 'real') => a.ranking.find((v) => v.regime === x)?.total;
                  const pr = total('presumido');
                  const re = total('real');
                  const muda = r.trocas.includes(a.ano);
                  return (
                    <tr key={a.ano} class={muda ? 'pme__linha-muda' : undefined}>
                      <th scope="row">{a.ano}</th>
                      <td>{pr === undefined ? '—' : moeda(pr)}</td><td>{re === undefined ? '—' : moeda(re)}</td>
                      <td>{a.maisBarato === null ? 'empate' : NOMES_REGIMES[a.maisBarato]}{muda && <strong> (muda)</strong>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
      {suposicoes.length > 0 && (
        <>
          <h3>Suposições</h3>
          <ul>{suposicoes.map((s) => <li key={s}>{s}</li>)}</ul>
        </>
      )}
      <details class="detalhes">
        <summary>O que esta simulação não considera</summary>
        <ul>{NAO_CONSIDERADO_EMPRESA.map((n) => <li key={n}>{n}</li>)}</ul>
        <p>Por isso o resultado não é uma recomendação: leve-o ao seu contador antes de mudar de regime.</p>
      </details>
      <p class="resultado__versoes">Dados legais: {versoes.dados}. Banco oficial da Receita: {versoes.banco ?? 'carregando'}. <a href="/como-calculamos">Como calculamos</a></p>
      <Compartilhar texto={resumoTextoEmpresa(r, suposicoes, versoes, link)} link={link} assunto="Lucro Presumido ou Lucro Real? (CalculaNF)" />
    </section>
  );
}
