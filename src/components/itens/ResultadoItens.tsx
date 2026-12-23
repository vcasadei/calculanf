/**
 * The result of the operation: one row per item and the totals, all read from the ROC, and per
 * item the memória de cálculo in its original form or as a plain reading (design decision 6).
 */
import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { AVISO_EDUCATIVO } from '../../comparativo/texto.ts';
import { formatarDecimal, lerItem } from '../../itens/leitura.ts';
import { linhasDoResultado, totaisDoResultado } from '../../itens/resultado.ts';

/** What the official API calls each `x-warning-dados-simulados` value (TipoWarningDadosSimulados). */
const AVISOS_SIMULADOS: Record<string, string> = {
  '1': 'caso geral',
  '2': 'compras governamentais',
  '3': 'Imposto Seletivo',
  '4': 'compras governamentais com Imposto Seletivo',
  '5': 'alíquotas fictícias',
  '6': 'cálculos simulados',
};

const reais = (v: string | null): string => (v === null ? '—' : `R$ ${formatarDecimal(v)}`);

function Memoria({ objeto }: { objeto: unknown }): JSX.Element {
  const [modo, setModo] = useState<'leitura' | 'original'>('leitura');
  const l = lerItem(objeto);
  return (
    <details class="itens__memoria">
      <summary>Memória de cálculo do item {l.nObj} (CST {l.cst}, cClassTrib {l.cClassTrib})</summary>
      <div class="simulador__modos" role="group" aria-label="Como ler a memória de cálculo">
        <button type="button" class={modo === 'leitura' ? 'botao' : 'botao-sec'} aria-pressed={modo === 'leitura'} onClick={() => { setModo('leitura'); }}>Leitura simples</button>
        <button type="button" class={modo === 'original' ? 'botao' : 'botao-sec'} aria-pressed={modo === 'original'} onClick={() => { setModo('original'); }}>Original</button>
      </div>
      {l.tributos.map((t) => (
        <div key={t.tributo} class="itens__memoria-tributo">
          <h4>{t.tributo}</h4>
          {modo === 'leitura' ? <ul>{t.linhas.map((x) => <li key={x}>{x}</li>)}</ul> : <pre>{t.original}</pre>}
        </div>
      ))}
      {modo === 'leitura' && l.outros.length > 0 && <p class="campo__padrao">O resultado também traz: {l.outros.join(', ')}. Veja os valores no modo Original ou na resposta exportada.</p>}
    </details>
  );
}

interface Props {
  roc: Record<string, unknown>;
  headers: Record<string, string>;
}

/** The result table, the totals and the memórias. */
export default function ResultadoItens({ roc, headers }: Props): JSX.Element {
  const linhas = linhasDoResultado(roc);
  const t = totaisDoResultado(roc);
  const objetos = Array.isArray(roc['objetos']) ? (roc['objetos'] as unknown[]) : [];
  const aviso = headers['x-warning-dados-simulados'];
  return (
    <div class="itens__resultado">
      <h2>Resultado</h2>
      <p class="fita aviso-educativo">{AVISO_EDUCATIVO}</p>
      {aviso !== undefined && (
        <p class="fita">A API oficial marca este cálculo com o aviso de dados simulados ({AVISOS_SIMULADOS[aviso] ?? aviso}), como a calculadora oficial faz neste caso.</p>
      )}
      <div class="itens__tabela-rolagem" tabIndex={0} role="region" aria-label="Tabela de tributos por item (role para o lado no celular)">
        <table class="itens__tabela">
          <caption>Tributos por item, como o motor oficial calculou</caption>
          <thead>
            <tr><th scope="col">Item</th><th scope="col">Base</th><th scope="col">CBS</th><th scope="col">IBS estadual</th><th scope="col">IBS municipal</th><th scope="col">Imposto Seletivo</th></tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.nObj}><th scope="row">{l.nObj}</th><td>{reais(l.base)}</td><td>{reais(l.cbs)}</td><td>{reais(l.ibsUf)}</td><td>{reais(l.ibsMun)}</td><td>{reais(l.is)}</td></tr>
            ))}
          </tbody>
          <tfoot>
            <tr><th scope="row">Total</th><td>{reais(t.base)}</td><td>{reais(t.cbs)}</td><td>{reais(t.ibsUf)}</td><td>{reais(t.ibsMun)}</td><td>{reais(t.is)}</td></tr>
          </tfoot>
        </table>
      </div>
      <p>IBS total (estadual + municipal), segundo o resultado oficial: <strong>{reais(t.ibs)}</strong></p>
      {objetos.map((o, i) => <Memoria key={i} objeto={o} />)}
      <p class="resultado__versoes">
        Cálculo feito no seu navegador com o motor da calculadora oficial da Receita Federal (versão {headers['x-calc-app-version'] ?? '—'}), banco de dados oficial {headers['x-calc-db-version'] ?? '—'}. Base legal: Lei Complementar nº 214/2025. <a href="/como-calculamos">Como calculamos</a>
      </p>
    </div>
  );
}
