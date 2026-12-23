/**
 * The comparison result (spec `legacy-vs-new-comparison` and site-shell `calculation-transparency`):
 * disclaimer first, the conclusion sentence with two amounts, the second reading, the customer
 * credit, the chart and table, assumptions, what is not considered, steps, sources, versions and
 * the share buttons.
 */
import type { JSX } from 'preact';
import { useEffect } from 'preact/hooks';
import type { ResultadoComparacao, Tributacao } from '../../comparativo/comparar.ts';
import { NAO_CONSIDERADO_LEGADO, type AvisoLegado } from '../../comparativo/legado.ts';
import { rotuloAliquota } from '../../comparativo/transicao.ts';
import { AVISO_EDUCATIVO, fraseConclusao, moeda, percentual, resumoTexto, type Versoes } from '../../comparativo/texto.ts';
import Compartilhar from '../Compartilhar.tsx';
import Grafico from './Grafico.tsx';

const AVISOS: Record<AvisoLegado, string> = {
  'iss-fixo': 'ISS fixo da sociedade de profissionais: o valor anual por profissional do seu município, e não uma alíquota sobre o faturamento. Depende de o município aceitar a sociedade nesse regime.',
  'iss-maximo-legal': 'ISS calculado a 5%, o máximo da lei, porque você não sabia a alíquota.',
  'iss-fora-da-faixa': 'A alíquota de ISS informada está fora da faixa da lei (2% a 5%). Confira.',
  'iss-digitado': 'A alíquota de ISS é a que você informou.',
  'icms-digitado': 'A alíquota de ICMS é a que você informou.',
  'valor-repetido': 'Algumas alíquotas de hoje (como a do ICMS do estado) ainda não estão definidas para os próximos anos. Usamos a atual como referência, e ela pode mudar.',
  'aliquota-referencia': 'A CBS a partir de 2028 e o IBS a partir de 2029 ainda não foram fixados. Usamos a CBS atual e o teto de 26,5% da LC 214 como referência, e eles podem mudar. Você pode alterar esses valores nas perguntas.',
};

interface Props {
  r: ResultadoComparacao;
  suposicoes: readonly string[];
  versoes: Versoes;
}

function Passos({ t, ano }: { t: Tributacao; ano: number }): JSX.Element {
  return (
    <ul class="passos">
      {t.legado?.parcelas.filter((p) => p.aliquota.signum() !== 0).map((p) => (
        <li key={p.tributo}>
          {p.tributo}: {percentual(p.aliquota, 2)} sobre {moeda(p.base)} = {moeda(p.debito)}
          {p.credito.signum() > 0 && <> − crédito de {moeda(p.credito)}</>} → <strong>{moeda(p.valor)}</strong>{' '}
          (<a href={p.fonte.url} rel="noopener" target="_blank">{p.fonte.norma}{p.fonte.artigo === '—' ? '' : `, ${p.fonte.artigo}`}</a>)
        </li>
      ))}
      {t.das !== null && (
        <li>
          DAS: faixa {t.das.aliquota.faixa} do Anexo {t.das.anexo}, alíquota efetiva {percentual(t.das.aliquota.efetiva, 2)} sobre {moeda(t.valorOperacao)} = {moeda(t.das.das)}; parte de impostos sobre o consumo: <strong>{moeda(t.impostosAntigos)}</strong>{' '}
          (<a href={t.das.fontes[0]?.url} rel="noopener" target="_blank">{t.das.fontes[0]?.norma}</a>)
        </li>
      )}
      {t.das?.cppForaDoDas != null && (
        <li>
          Anexo IV: o INSS da empresa (CPP) é pago fora do DAS, {percentual(t.das.cppForaDoDas.aliquota, 0)} da folha
          {t.das.cppForaDoDas.valor === null ? ' (folha não informada)' : <> = {moeda(t.das.cppForaDoDas.valor)} por mês</>}. Não é imposto sobre o consumo e não muda com a reforma{' '}
          (<a href={t.das.cppForaDoDas.fonte.url} rel="noopener" target="_blank">{t.das.cppForaDoDas.fonte.norma}, {t.das.cppForaDoDas.fonte.artigo}</a>)
        </li>
      )}
      {t.das?.acimaDoSublimite != null && (
        <li>
          O faturamento de 12 meses passa de {moeda(t.das.acimaDoSublimite.sublimite)} (sublimite): o ICMS e o ISS saem do DAS e são pagos pelas regras normais do estado e do município. Esses valores não entraram no cálculo, então os impostos de hoje aparecem menores do que são{' '}
          (<a href={t.das.acimaDoSublimite.fonte.url} rel="noopener" target="_blank">{t.das.acimaDoSublimite.fonte.norma}, {t.das.acimaDoSublimite.fonte.artigo}</a>)
        </li>
      )}
      {t.novo !== null && (
        <>
          <li>CBS ({ano}): {t.novo.memoria.cbs} {t.novoInformativo && <em>Em 2026 é um teste: compensado com PIS/Cofins, não soma ao imposto.</em>}</li>
          <li>IBS estadual: {t.novo.memoria.ibsUF}</li>
          <li>IBS municipal: {t.novo.memoria.ibsMun}</li>
        </>
      )}
    </ul>
  );
}

/** The result. */
export default function Resultado({ r, suposicoes, versoes }: Props): JSX.Element {
  const link = typeof location === 'undefined' ? 'https://calculanf.com.br/comparativo' : location.href;
  const texto = resumoTexto(r, suposicoes, versoes, link);
  const credito2033 = r.anos[r.anos.length - 1]?.creditoCliente ?? null;
  const creditoHoje = r.anos[0]?.creditoCliente ?? null;
  const liquido2033 = r.anos[r.anos.length - 1]?.mesmoLiquido;
  // The printout carries the steps and what is not considered, so the closed sections open to print.
  useEffect(() => {
    const abrir = (): void => { for (const d of document.querySelectorAll<HTMLDetailsElement>('.resultado details')) d.open = true; };
    window.addEventListener('beforeprint', abrir);
    return () => { window.removeEventListener('beforeprint', abrir); };
  }, []);
  return (
    <section class="resultado" aria-labelledby="resultado-titulo">
      <p class="fita aviso-educativo">{AVISO_EDUCATIVO}</p>
      <h2 id="resultado-titulo">{fraseConclusao(r)}</h2>
      <div class="resultado__numeros">
        <div class="resultado__cartao"><span class="rotulo">Hoje</span><strong>{moeda(r.hoje.totalImpostos)}</strong><span>por mês</span></div>
        <div class="resultado__cartao"><span class="rotulo">Em 2033</span><strong>{moeda(r.ano2033.totalImpostos)}</strong><span>por mês</span></div>
      </div>
      <p>
        Cobrando o mesmo preço de {moeda(r.hoje.preco)}, sobram para a empresa {moeda(r.hoje.empresaFica)} hoje e {moeda(r.ano2033.empresaFica)} em 2033.
        {liquido2033 !== undefined && <> Para continuar ficando com {moeda(r.hoje.empresaFica)}, o preço em 2033 teria de ser {moeda(liquido2033.preco)}.</>}
      </p>
      {credito2033 !== null && creditoHoje !== null && (
        <p>
          Seu cliente empresa recupera {moeda(creditoHoje.credito)} de crédito hoje (custo final {moeda(creditoHoje.custoLiquido)}) e {moeda(credito2033.credito)} em 2033 (custo final {moeda(credito2033.custoLiquido)}).
          {creditoHoje.supoeRevenda && ' O crédito de ICMS supõe que ele compra para revender ou produzir.'}
        </p>
      )}

      {r.simples != null && r.hoje.das !== null && (
        <p class="resultado__simples">
          Anexo {r.hoje.das.anexo} do Simples
          {r.simples.tipoReceita !== null && <>, pela tabela oficial da Receita para “{r.simples.tipoReceita}”</>}.
          {r.simples.fatorR !== null && (
            <>
              {' '}Fator R: folha de 12 meses ÷ faturamento de 12 meses = {percentual(r.simples.fatorR.fator, 2)},{' '}
              {r.simples.fatorR.anexo === 'III' ? `a partir de ${percentual(r.simples.fatorR.limiar, 0)}: Anexo III.` : <>abaixo de {percentual(r.simples.fatorR.limiar, 0)}: Anexo V. Com {moeda(r.simples.fatorR.faltaMensal)} a mais de folha por mês, seria o Anexo III.</>}{' '}
              (<a href={r.simples.fatorR.fonte.url} rel="noopener" target="_blank">{r.simples.fatorR.fonte.norma}, {r.simples.fatorR.fonte.artigo}</a>)
            </>
          )}
          {r.simples.proporcional && <> Empresa com menos de 12 meses: o faturamento de 12 meses é a média dos meses de atividade vezes 12 (LC 123/2006, art. 18, § 2º).</>}
        </p>
      )}

      <h3>Ano a ano, de 2026 a 2033</h3>
      <Grafico anos={r.anos} />
      <div class="tabela-rolagem" tabIndex={0} role="region" aria-label="Tabela ano a ano (role para os lados no celular)">
        <table class="tabela">
          <caption>Impostos sobre o consumo por mês, cobrando o mesmo preço</caption>
          <thead>
            <tr><th scope="col">Ano</th><th scope="col">Impostos de hoje</th><th scope="col">CBS e IBS</th><th scope="col">Total</th><th scope="col">Sobra para a empresa</th><th scope="col">Alíquota usada</th></tr>
          </thead>
          <tbody>
            {r.anos.map((a) => {
              const t = a.mesmoPreco;
              const novo = t.novo === null ? null : t.novo.total;
              return (
                <tr key={a.ano}>
                  <th scope="row">{a.ano}</th>
                  <td>{moeda(t.impostosAntigos)}</td>
                  <td>{novo === null ? '—' : t.novoInformativo ? `${moeda(novo)} (teste, não soma)` : moeda(novo)}</td>
                  <td>{moeda(t.totalImpostos)}</td>
                  <td>{moeda(t.empresaFica)}</td>
                  <td>{rotuloAliquota(a.transicao.aliquotas?.cbs ?? null)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {(suposicoes.length > 0 || r.avisos.length > 0) && (
        <>
          <h3>Suposições e avisos</h3>
          <ul>{[...suposicoes, ...r.avisos.map((a) => AVISOS[a])].map((s) => <li key={s}>{s}</li>)}</ul>
        </>
      )}
      <details class="detalhes">
        <summary>Como chegamos a esses números (hoje e 2033)</summary>
        <h4>Hoje (2026)</h4>
        <Passos t={r.hoje} ano={2026} />
        <h4>2033</h4>
        <Passos t={r.ano2033} ano={2033} />
        <p>Os valores de CBS e IBS vêm do motor de cálculo oficial da Receita Federal, rodando no seu navegador.</p>
      </details>
      <details class="detalhes">
        <summary>O que este cálculo não considera</summary>
        <ul>
          {NAO_CONSIDERADO_LEGADO.map((n) => <li key={n}>{n}</li>)}
          <li>imposto de renda, CSLL e INSS (o simulador PME vai tratar)</li>
          <li>o Imposto Seletivo</li>
          <li>diferenças entre os itens de cada nota: a receita do mês é tratada como uma operação só</li>
        </ul>
      </details>
      <p class="resultado__versoes">Dados legais: {versoes.dados}. Banco oficial da Receita: {versoes.banco ?? 'carregando'}. <a href="/como-calculamos">Como calculamos</a></p>
      <Compartilhar texto={texto} link={link} assunto="Antes e depois da reforma tributária (CalculaNF)" />
    </section>
  );
}
