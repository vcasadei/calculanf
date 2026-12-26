/**
 * The small business simulator's island. The engine runs in a Web Worker (`motor.worker.ts`);
 * this component keeps the answers out of the address (`src/lib/endereco.ts`), offers the optional CNPJ prefill, asks the
 * worker to recalculate as the visitor answers and shows the result. The CNPJ is never among
 * them, so a shared link never triggers a lookup.
 */
import type { JSX } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { dadosOficiais } from '../../comparativo/dados/index.ts';
import { folha } from '../../lib/folha.ts';
import { guardarRespostas, lerRespostas, vigiarLinkColado } from '../../lib/endereco.ts';
import { registrarSimulacao } from '../../lib/medicao.ts';
import { desserializar } from '../../lib/serializar.ts';
import { codificarRespostas, decodificarRespostas, type Opcao, type Respostas } from '../../lib/simulador.ts';
import { dadosPmeOficiais } from '../../pme/dados/index.ts';
import { perguntasPme } from '../../pme/perguntas.ts';
import type { ResultadoSimulacao } from '../../pme/simular.ts';
import Simulador from '../simulador/Simulador.tsx';
import Cnpj from './Cnpj.tsx';
import type { Pedido, Resposta } from './motor.worker.ts';
import ResultadoPme from './ResultadoPme.tsx';
import '../comparativo/Comparativo.css';
import './SimuladorPme.css';

const FOLHA_PERGUNTAS = folha('pme-perguntas').estilo;
const FOLHA_RESULTADO = folha('pme-resultado').estilo;

type Estado = { tipo: 'carregando' } | { tipo: 'erro'; mensagem: string } | { tipo: 'pronto'; municipios: Map<string, Opcao[]>; versaoBanco: string | null };

/** The small business simulator. */
export default function SimuladorPme(): JSX.Element {
  const dados = useMemo(() => dadosOficiais(), []);
  const versaoPme = useMemo(() => dadosPmeOficiais().versao, []);
  const [estado, setEstado] = useState<Estado>({ tipo: 'carregando' });
  const [respostas, setRespostas] = useState<Respostas>({});
  const [resultado, setResultado] = useState<{ r: ResultadoSimulacao; suposicoes: string[] } | null>(null);
  const [problema, setProblema] = useState<string | null>(null);
  const trabalhador = useRef<Worker | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ultimo = useRef(0);
  const municipios = estado.tipo === 'pronto' ? estado.municipios : null;
  const perguntas = useMemo(() => perguntasPme((uf) => municipios?.get(uf) ?? [], dados), [municipios, dados]);

  const iniciar = (): void => {
    trabalhador.current?.terminate();
    setEstado({ tipo: 'carregando' });
    const w = new Worker(new URL('./motor.worker.ts', import.meta.url), { type: 'module' });
    w.addEventListener('message', (e: MessageEvent<Resposta>) => {
      const m = e.data;
      if (m.tipo === 'pronto') setEstado({ tipo: 'pronto', municipios: new Map(m.municipios), versaoBanco: m.versaoBanco });
      else if (m.tipo === 'falha') setEstado({ tipo: 'erro', mensagem: m.mensagem });
      // Only the answer to the latest request counts; older ones arrive late and are dropped.
      else if (m.id !== ultimo.current) return;
      else if (m.tipo === 'resultado') { setResultado({ r: desserializar(m.resultado) as ResultadoSimulacao, suposicoes: m.suposicoes }); setProblema(null); }
      else if (m.tipo === 'vazio') { setResultado(null); setProblema(null); }
      else { setResultado(null); setProblema(m.mensagem); }
    });
    w.addEventListener('error', () => { setEstado({ tipo: 'erro', mensagem: 'Não foi possível preparar o simulador. Tente de novo.' }); });
    trabalhador.current = w;
    w.postMessage({ tipo: 'preparar' } satisfies Pedido);
  };

  useEffect(() => {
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
      trabalhador.current?.postMessage({ tipo: 'calcular', id: ultimo.current, respostas } satisfies Pedido);
    }, 250);
  }, [respostas, estado]);

  const responder = (id: string, valor: string): void => { setRespostas((r) => ({ ...r, [id]: valor })); };

  useEffect(() => {
    if (resultado === null) return;
    registrarSimulacao({ calculadora: 'pme', perfil: respostas.perfil ?? 'nenhum', categoria: resultado.r.principal.recomendacao?.melhor.opcao ?? 'nenhuma' });
  }, [resultado]);

  return (
    <div class="comparativo pme">
      <div class="prancheta">
        <span class="prancheta__prendedor" aria-hidden="true" />
        <div class="folha-sombra">
          <div class="folha prancheta__folha comparativo__perguntas" style={FOLHA_PERGUNTAS}>
            <Cnpj preencher={(r) => { setRespostas((atual) => ({ ...atual, ...r })); }} />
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
          {resultado !== null && estado.tipo === 'pronto' && (
            <ResultadoPme r={resultado.r} suposicoes={resultado.suposicoes} versoes={{ dados: `${dados.versao} e ${versaoPme}`, banco: estado.versaoBanco }} />
          )}
          {resultado === null && problema === null && estado.tipo === 'pronto' && <p class="comparativo__vazio">Responda às perguntas para ver qual opção custa menos para você.</p>}
        </div>
      </div>
    </div>
  );
}
