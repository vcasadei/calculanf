/**
 * The comparison page's island: downloads the official database once (cached by version), runs
 * the official engine in the browser and recalculates as the visitor answers. The answers live in
 * the URL fragment only, so the share link restores them and nothing reaches a server.
 */
import type { JSX } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import initSqlJs from 'sql.js';
import { comparar, type ResultadoComparacao } from '../../comparativo/comparar.ts';
import { dadosOficiais } from '../../comparativo/dados/index.ts';
import { criarCalculoNovo, MotorRecusouError } from '../../comparativo/novo.ts';
import { converterRespostas, perguntasComparativo } from '../../comparativo/perguntas.ts';
import { carregarDados, FalhaDownloadDadosError } from '../../data/loader.ts';
import { createEngine, type Engine } from '../../engine/index.ts';
import { codificarRespostas, decodificarRespostas, type Opcao, type Respostas } from '../../lib/simulador.ts';
import Simulador from '../simulador/Simulador.tsx';
import Resultado from './Resultado.tsx';
import './Comparativo.css';

interface Atual {
  versao: string;
  banco: string;
  runtime: string;
  info: string;
}

interface Pronto {
  motor: Engine;
  municipios: Map<string, Opcao[]>;
}

type Estado = { tipo: 'carregando' } | { tipo: 'erro'; mensagem: string } | ({ tipo: 'pronto' } & Pronto);

async function preparar(): Promise<Pronto> {
  const atual = (await (await fetch('/dados/atual.json')).json()) as Atual;
  const arquivos = await carregarDados({ versao: atual.versao, urlBanco: atual.banco, urlRuntime: atual.runtime });
  const sqlJs = await initSqlJs({ wasmBinary: arquivos.runtime.buffer.slice(arquivos.runtime.byteOffset, arquivos.runtime.byteOffset + arquivos.runtime.byteLength) as ArrayBuffer });
  const versao = (await fetch(atual.info).then((r) => r.json()).catch(() => ({}))) as { upstreamCommit?: string; buildDate?: string };
  // sql.js changes the array it receives, so each database gets its own copy.
  const db = new sqlJs.Database(Uint8Array.from(arquivos.banco));
  const linhas = db.exec('select u.UF_SIGLA, m.MUNI_CD, m.MUNI_NOME from MUNICIPIO m join UF u on u.UF_CD = m.MUNI_UF_CD where m.MUNI_FIM_VIGENCIA is null order by m.MUNI_NOME')[0]?.values ?? [];
  db.close();
  const municipios = new Map<string, Opcao[]>();
  for (const [uf, cd, nome] of linhas) {
    const lista = municipios.get(String(uf)) ?? [];
    lista.push({ valor: String(cd), rotulo: String(nome) });
    municipios.set(String(uf), lista);
  }
  return { motor: createEngine({ sqlJs, database: Uint8Array.from(arquivos.banco), versao }), municipios };
}

/** The comparison calculator. */
export default function Comparativo(): JSX.Element {
  const dados = useMemo(() => dadosOficiais(), []);
  const [estado, setEstado] = useState<Estado>({ tipo: 'carregando' });
  const [respostas, setRespostas] = useState<Respostas>({});
  const [resultado, setResultado] = useState<{ r: ResultadoComparacao; suposicoes: string[] } | null>(null);
  const [problema, setProblema] = useState<string | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const municipios = estado.tipo === 'pronto' ? estado.municipios : null;
  const perguntas = useMemo(() => perguntasComparativo((uf) => municipios?.get(uf) ?? [], dados), [municipios, dados]);

  const iniciar = (): void => {
    setEstado({ tipo: 'carregando' });
    preparar()
      .then((p) => { setEstado({ tipo: 'pronto', ...p }); })
      .catch((e: unknown) => {
        setEstado({ tipo: 'erro', mensagem: e instanceof FalhaDownloadDadosError ? e.message : 'Não foi possível preparar a calculadora. Tente de novo.' });
      });
  };

  useEffect(() => {
    setRespostas(decodificarRespostas(location.hash, perguntas));
    iniciar();
    // The answers are read from the link once, when the page opens.
  }, []);

  useEffect(() => {
    history.replaceState(null, '', `${location.pathname}${location.search}#${codificarRespostas(respostas)}`);
    if (estado.tipo !== 'pronto') return;
    if (espera.current !== null) clearTimeout(espera.current);
    espera.current = setTimeout(() => {
      const { entrada, suposicoes } = converterRespostas(perguntas, respostas, dados);
      if (entrada === null) { setResultado(null); setProblema(null); return; }
      try {
        setResultado({ r: comparar(dados, criarCalculoNovo(estado.motor), entrada), suposicoes });
        setProblema(null);
      } catch (e) {
        setResultado(null);
        setProblema(e instanceof MotorRecusouError ? `O motor oficial recusou o cálculo: ${e.message}` : 'Não conseguimos calcular com essas respostas. Confira os valores.');
      }
    }, 250);
  }, [respostas, estado, perguntas, dados]);

  const responder = (id: string, valor: string): void => { setRespostas((r) => ({ ...r, [id]: valor })); };

  return (
    <div class="comparativo">
      <div class="comparativo__perguntas">
        <Simulador perguntas={perguntas} respostas={respostas} responder={responder} />
      </div>
      <div class="comparativo__resultado" aria-live="polite">
        {estado.tipo === 'carregando' && <p class="fita">Baixando os dados oficiais da Receita Federal (cerca de 2 MB, só na primeira visita)…</p>}
        {estado.tipo === 'erro' && (
          <div class="fita" role="alert">
            <p>{estado.mensagem}</p>
            <button type="button" class="botao" onClick={iniciar}>Tentar de novo</button>
          </div>
        )}
        {problema !== null && <p class="fita" role="alert">{problema}</p>}
        {resultado?.r.inelegivel != null && <p class="fita">Com essa receita de 12 meses, a empresa passa do limite do Simples Nacional. Escolha outro regime para comparar.</p>}
        {resultado !== null && resultado.r.inelegivel === null && estado.tipo === 'pronto' && (
          <Resultado r={resultado.r} suposicoes={resultado.suposicoes} versoes={{ dados: dados.versao, banco: estado.motor.versaoDados }} />
        )}
        {resultado === null && problema === null && estado.tipo === 'pronto' && <p class="comparativo__vazio">Responda às perguntas para ver quanto muda o seu imposto.</p>}
      </div>
    </div>
  );
}
