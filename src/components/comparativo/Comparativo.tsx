/**
 * The comparison page's island. The official database and engine live in a Web Worker
 * (`motor.worker.ts`), so the page stays responsive; this component keeps the answers, asks the
 * worker to recalculate as the visitor answers and shows the result. The answers stay out of
 * the address (`src/lib/endereco.ts`); only the share link carries them, after the `#`.
 */
import type { JSX } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ResultadoComparacao } from '../../comparativo/comparar.ts';
import { dadosOficiais } from '../../comparativo/dados/index.ts';
import { perguntasComparativo } from '../../comparativo/perguntas.ts';
import type { AtividadeSimples } from '../../data/lookups/atividades-simples.ts';
import { folha } from '../../lib/folha.ts';
import { guardarRespostas, lerRespostas, vigiarLinkColado } from '../../lib/endereco.ts';
import { registrarSimulacao } from '../../lib/medicao.ts';
import { desserializar } from '../../lib/serializar.ts';
import { codificarRespostas, decodificarRespostas, type Opcao, type Respostas } from '../../lib/simulador.ts';
import Simulador from '../simulador/Simulador.tsx';
import type { Pedido, Resposta } from './motor.worker.ts';
import Resultado from './Resultado.tsx';
import './Comparativo.css';

/** The two sheets of the page: the questions clipped to the board, and the result. */
const FOLHA_PERGUNTAS = folha('comparativo-perguntas').estilo;
const FOLHA_RESULTADO = folha('comparativo-resultado').estilo;

type Estado = { tipo: 'carregando' } | { tipo: 'erro'; mensagem: string } | { tipo: 'pronto'; municipios: Map<string, Opcao[]>; atividadesSimples: AtividadeSimples[]; versaoBanco: string | null };

/** The comparison calculator. */
export default function Comparativo(): JSX.Element {
  const dados = useMemo(() => dadosOficiais(), []);
  const [estado, setEstado] = useState<Estado>({ tipo: 'carregando' });
  const [respostas, setRespostas] = useState<Respostas>({});
  const [resultado, setResultado] = useState<{ r: ResultadoComparacao; suposicoes: string[] } | null>(null);
  const [problema, setProblema] = useState<string | null>(null);
  const trabalhador = useRef<Worker | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ultimo = useRef(0);
  const municipios = estado.tipo === 'pronto' ? estado.municipios : null;
  const atividadesSimples = estado.tipo === 'pronto' ? estado.atividadesSimples : null;
  const perguntas = useMemo(() => perguntasComparativo((uf) => municipios?.get(uf) ?? [], dados, atividadesSimples ?? []), [municipios, atividadesSimples, dados]);

  const enviar = (p: Pedido): void => { trabalhador.current?.postMessage(p); };

  const iniciar = (): void => {
    trabalhador.current?.terminate();
    setEstado({ tipo: 'carregando' });
    const w = new Worker(new URL('./motor.worker.ts', import.meta.url), { type: 'module' });
    w.addEventListener('message', (e: MessageEvent<Resposta>) => {
      const m = e.data;
      if (m.tipo === 'pronto') setEstado({ tipo: 'pronto', municipios: new Map(m.municipios), atividadesSimples: m.atividadesSimples, versaoBanco: m.versaoBanco });
      else if (m.tipo === 'falha') setEstado({ tipo: 'erro', mensagem: m.mensagem });
      // Only the answer to the latest request counts; older ones arrive late and are dropped.
      else if (m.id !== ultimo.current) return;
      else if (m.tipo === 'resultado') { setResultado({ r: desserializar(m.resultado) as ResultadoComparacao, suposicoes: m.suposicoes }); setProblema(null); }
      else if (m.tipo === 'vazio') { setResultado(null); setProblema(null); }
      else { setResultado(null); setProblema(m.mensagem); }
    });
    w.addEventListener('error', () => { setEstado({ tipo: 'erro', mensagem: 'Não foi possível preparar a calculadora. Tente de novo.' }); });
    trabalhador.current = w;
    w.postMessage({ tipo: 'preparar' } satisfies Pedido);
  };

  useEffect(() => {
    // The answers are read from the link once, when the page opens.
    const receber = (r: string): void => { setRespostas(decodificarRespostas(r, perguntas)); };
    receber(lerRespostas());
    const pararDeVigiar = vigiarLinkColado(receber);
    iniciar();
    return () => { pararDeVigiar(); trabalhador.current?.terminate(); };
  }, []);

  const restaurado = useRef(false);
  useEffect(() => {
    // The first run still has the empty answers: writing them would erase the saved ones before they are restored.
    if (restaurado.current) guardarRespostas(codificarRespostas(respostas));
    restaurado.current = true;
    if (estado.tipo !== 'pronto') return;
    if (espera.current !== null) clearTimeout(espera.current);
    espera.current = setTimeout(() => {
      ultimo.current += 1;
      enviar({ tipo: 'calcular', id: ultimo.current, respostas });
    }, 250);
  }, [respostas, estado]);

  const responder = (id: string, valor: string): void => { setRespostas((r) => ({ ...r, [id]: valor })); };

  useEffect(() => {
    if (resultado === null) return;
    const s = resultado.r.inelegivel === null ? resultado.r.diferenca.signum() : 0;
    registrarSimulacao({ calculadora: 'comparativo', categoria: resultado.r.inelegivel !== null ? 'nenhuma' : s > 0 ? 'sobe' : s < 0 ? 'desce' : 'igual' });
  }, [resultado]);

  return (
    <div class="comparativo">
      <div class="prancheta">
        <span class="prancheta__prendedor" aria-hidden="true" />
        <div class="folha-sombra">
          <div class="folha prancheta__folha comparativo__perguntas" style={FOLHA_PERGUNTAS}>
            <Simulador perguntas={perguntas} respostas={respostas} responder={responder} />
          </div>
        </div>
      </div>
      <div class="folha-sombra">
      <div class="folha comparativo__resultado" style={FOLHA_RESULTADO} aria-live="polite">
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
          <Resultado r={resultado.r} suposicoes={resultado.suposicoes} versoes={{ dados: dados.versao, banco: estado.versaoBanco }} />
        )}
        {resultado === null && problema === null && estado.tipo === 'pronto' && <p class="comparativo__vazio">Responda às perguntas para ver quanto muda o seu imposto.</p>}
      </div>
      </div>
    </div>
  );
}
