/**
 * The header and footer of a printed result, shown only in print: an invoice-like grid of boxes
 * ("Emitida por", "Sem valor fiscal", the calculator, the data filled in) and, on every page, the
 * origin line (docs/brand/guia.md, "Impressão").
 */
import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { assinarContexto, type ContextoPagina } from '../lib/contexto-pagina.ts';
import { abrirPassos, cabecalhoNota, estiloRodape, linhaRodape } from '../lib/nota-impressao.ts';
import './NotaImpressao.css';

/**
 * The official database version the site serves, from the same files the calculators download
 * (already in the browser cache), or null when they cannot be read.
 * @returns The version, such as "V0074".
 */
async function versaoDoBanco(): Promise<string | null> {
  try {
    const atual = await (await fetch('/dados/atual.json')).json() as { info?: string };
    if (atual.info === undefined) return null;
    const info = await (await fetch(atual.info)).json() as { versaoBaseDado?: string };
    return info.versaoBaseDado ?? null;
  } catch {
    return null;
  }
}

/**
 * The printed note's header and footer.
 * @returns The print-only elements, or nothing outside a calculator.
 */
export default function NotaImpressao(): JSX.Element | null {
  const [contexto, setContexto] = useState<ContextoPagina | null>(null);
  const [agora, setAgora] = useState(() => new Date());
  const [versao, setVersao] = useState<string | null>(null);
  useEffect(() => assinarContexto(setContexto), []);
  useEffect(() => {
    void versaoDoBanco().then(setVersao);
  }, []);
  useEffect(() => {
    let abertos: HTMLDetailsElement[] = [];
    const antes = (): void => {
      setAgora(new Date());
      abertos = abrirPassos(document);
    };
    const depois = (): void => {
      for (const d of abertos) d.open = false;
      abertos = [];
    };
    addEventListener('beforeprint', antes);
    addEventListener('afterprint', depois);
    return () => {
      removeEventListener('beforeprint', antes);
      removeEventListener('afterprint', depois);
    };
  }, []);
  const nota = cabecalhoNota(location.pathname, contexto, agora);
  if (nota === null) return null;
  return (
    <div class="nota-impressao" aria-hidden="true">
      <div class="nota-impressao__grade">
        <div class="nota-impressao__caixa nota-impressao__emitente">
          <span class="nota-impressao__rotulo">Emitida por</span>
          <span class="nota-impressao__marca">
            <svg width="30" height="30" viewBox="0 0 48 48">
              <path d="M8 4h25.5l6.5 6.5V44l-3.2-2.2-3.2 2.2-3.2-2.2-3.2 2.2-3.2-2.2-3.2 2.2-3.2-2.2-3.2 2.2-3.2-2.2L8 44z" fill="none" stroke="#2A1E3B" stroke-width="2.2" />
              <path d="M33.5 4v6.5H40" fill="none" stroke="#2A1E3B" stroke-width="2.2" />
              <rect x="13" y="20" width="22" height="9" fill="#D4FF3A" />
              <text x="24" y="28" text-anchor="middle" font-family="Newsreader,serif" font-size="13" font-weight="600" fill="#2A1E3B">R$</text>
              <path d="M13 35h22" stroke="#2A1E3B" stroke-width="1.4" stroke-dasharray="2 2" />
            </svg>
            <span>Calcula<b>NF</b></span>
          </span>
          <span class="nota-impressao__miudo">simulação educativa de tributos · <b>calculanf.com.br</b></span>
        </div>
        <div class="nota-impressao__caixa nota-impressao__fiscal">
          <span class="nota-impressao__rotulo">Sem valor fiscal</span>
          <span class="nota-impressao__mono">Simulação de {nota.data}</span>
        </div>
        <div class="nota-impressao__caixa nota-impressao__inteira">
          <span class="nota-impressao__rotulo">Simulador</span>
          <span>{nota.simulador}</span>
        </div>
        {nota.dados.length > 0 ? (
          <div class="nota-impressao__caixa nota-impressao__inteira">
            <span class="nota-impressao__rotulo">Dados informados</span>
            <dl class="nota-impressao__dados">
              {nota.dados.map((d) => <div key={d.rotulo}><dt>{d.rotulo}</dt><dd>{d.texto}</dd></div>)}
            </dl>
          </div>
        ) : null}
      </div>
      <style>{estiloRodape(linhaRodape(nota.data, versao))}</style>
    </div>
  );
}
