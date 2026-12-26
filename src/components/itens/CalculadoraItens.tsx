/**
 * The item calculator's island (change add-invoice-item-calculator). The operation is kept as the
 * official request (`src/itens/estado.ts`); the worker runs it through the engine in one call and
 * searches the official code lists. Nothing typed leaves the browser: files are read with
 * FileReader and the share link keeps the request after `#`.
 */
import type { JSX, TargetedEvent } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ValorJson } from '../../engine/json.ts';
import type { RespostaCalculo } from '../../engine/index.ts';
import { exportarRequisicao, exportarResposta, fragmentoDoLink, importarRequisicao, lerBusca, lerFragmento, nomeArquivo, TAMANHO_MAXIMO_ARQUIVO } from '../../itens/arquivo.ts';
import type { CodigoComDescricao, ResultadoBusca } from '../../itens/busca-codigos.ts';
import { dataDaOperacao, type DetalheClassificacao } from '../../itens/consultas.ts';
import { posicionarErros, type ErrosPosicionados } from '../../itens/erros.ts';
import { adicionarItem, definirCampo, duplicarItem, itensDe, lerCampo, novaOperacao, paraTexto, removerItem, valorDigitado, type Caminho, type ObjetoJson } from '../../itens/estado.ts';
import { faixaDeItens } from '../../itens/resultado.ts';
import type { ListaDeCodigos } from '../../itens/trabalho.ts';
import { guardarRespostas, lerRespostas, linkDaSimulacao, vigiarLinkColado } from '../../lib/endereco.ts';
import { folha } from '../../lib/folha.ts';
import { registrar } from '../../lib/medicao.ts';
import type { Opcao } from '../../lib/simulador.ts';
import { Campo, CampoJson } from './Campos.tsx';
import ItemCartao from './ItemCartao.tsx';
import type { Pedido, Resposta } from './motor.worker.ts';
import ResultadoItens from './ResultadoItens.tsx';
import '../simulador/Simulador.css';
import './CalculadoraItens.css';

const FOLHA_OPERACAO = folha('itens-operacao').estilo;
const FOLHA_RESULTADO = folha('itens-resultado').estilo;

type Estado = { tipo: 'carregando' } | { tipo: 'erro'; mensagem: string } | { tipo: 'pronto'; municipios: Map<string, Opcao[]> };
type Calculo = { tipo: 'ok'; resposta: RespostaCalculo } | { tipo: 'erro'; erros: ErrosPosicionados };
type SemId<T> = T extends { id: number } ? Omit<T, 'id'> : never;

const hoje = (): string => {
  const d = new Date();
  return `${String(d.getFullYear())}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function baixar(texto: string, nome: string): void {
  const url = URL.createObjectURL(new Blob([texto], { type: 'application/json;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  URL.revokeObjectURL(url);
}

/** The item calculator. */
export default function CalculadoraItens(): JSX.Element {
  const [estado, setEstado] = useState<Estado>({ tipo: 'carregando' });
  const [op, setOp] = useState<ObjetoJson>(() => novaOperacao(`${hoje()}T12:00:00-03:00`));
  const [calculo, setCalculo] = useState<Calculo | null>(null);
  const [calculando, setCalculando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [linkGrande, setLinkGrande] = useState(false);
  // Continha may open the page with a product search (`#busca=`), read once on arrival.
  const [buscaInicial] = useState(() => (typeof location === 'undefined' ? null : lerBusca(lerRespostas())));
  const [detalhes, setDetalhes] = useState<Map<string, DetalheClassificacao>>(new Map());
  const trabalhador = useRef<Worker | null>(null);
  const pendentes = useRef(new Map<number, (r: Resposta) => void>());
  const proximo = useRef(0);
  const arquivo = useRef<HTMLInputElement>(null);
  const resultado = useRef<HTMLDivElement>(null);

  const itens = itensDe(op);
  const data = dataDaOperacao(op['dhFatoGerador']) ?? hoje();

  const pedir = (p: SemId<Exclude<Pedido, { tipo: 'preparar' }>>): Promise<Resposta> => new Promise((resolver) => {
    const id = ++proximo.current;
    pendentes.current.set(id, resolver);
    trabalhador.current?.postMessage({ ...p, id } as Pedido);
  });

  const iniciar = (): void => {
    trabalhador.current?.terminate();
    setEstado({ tipo: 'carregando' });
    const w = new Worker(new URL('./motor.worker.ts', import.meta.url), { type: 'module' });
    w.addEventListener('message', (e: MessageEvent<Resposta>) => {
      const m = e.data;
      if (m.tipo === 'pronto') setEstado({ tipo: 'pronto', municipios: new Map(m.municipios) });
      else if (m.tipo === 'falha') setEstado({ tipo: 'erro', mensagem: m.mensagem });
      else {
        pendentes.current.get(m.id)?.(m);
        pendentes.current.delete(m.id);
      }
    });
    w.addEventListener('error', () => { setEstado({ tipo: 'erro', mensagem: 'Não foi possível preparar a calculadora. Tente de novo.' }); });
    trabalhador.current = w;
    w.postMessage({ tipo: 'preparar' } satisfies Pedido);
  };

  useEffect(() => {
    const receber = async (respostas: string): Promise<void> => {
      const r = await lerFragmento(respostas);
      // Not an operation (a search from Continha): what is on screen stays, and is kept again.
      if (r === null) setOp((atual) => ({ ...atual }));
      else if (r.ok) setOp(r.operacao);
      else setAviso(r.mensagem);
    };
    void receber(lerRespostas());
    const pararDeVigiar = vigiarLinkColado((r) => { void receber(r); });
    iniciar();
    return () => { pararDeVigiar(); trabalhador.current?.terminate(); };
  }, []);

  // The share link follows the request.
  useEffect(() => {
    const espera = setTimeout(() => {
      void fragmentoDoLink(op).then((f) => {
        setLinkGrande(f === null);
        guardarRespostas(f ?? '');
      });
    }, 300);
    return () => { clearTimeout(espera); };
  }, [op]);

  // What each chosen cClassTrib implies, from the lists of the operation date.
  const codigos = useMemo(() => [...new Set(itens.map((i) => lerCampo(i, ['cClassTrib'])).filter((c) => /^\d{6}$/.test(c)))], [op]);
  useEffect(() => {
    if (estado.tipo !== 'pronto' || codigos.length === 0) { setDetalhes(new Map()); return; }
    void pedir({ tipo: 'detalhar', data, codigos }).then((r) => {
      if (r.tipo === 'detalhes') setDetalhes(new Map(r.detalhes.map((d) => [d.codigo, d])));
    });
  }, [estado.tipo, data, codigos.join(',')]);

  const mudar = (caminho: Caminho, valor: ValorJson): void => { setOp((atual) => definirCampo(atual, caminho, valor)); };

  const buscarPara = (indice: number) => async (lista: ListaDeCodigos, consulta: string): Promise<ResultadoBusca<CodigoComDescricao>> => {
    const item = itens[indice] ?? {};
    const ncm = lerCampo(item, ['ncm']);
    const nbs = lerCampo(item, ['nbs']);
    const r = await pedir({ tipo: 'buscarCodigos', lista, consulta, data, ncm: ncm === '' ? null : ncm, nbs: nbs === '' ? null : nbs });
    return r.tipo === 'busca' ? r.resultado : { itens: [], cortado: false };
  };

  const calcular = async (): Promise<void> => {
    setCalculando(true);
    const r = await pedir({ tipo: 'calcularItens', requisicao: paraTexto(op) });
    setCalculando(false);
    if (r.tipo !== 'calculo') return;
    registrar('itens', { acao: 'calcular', itens: faixaDeItens(itens.length) });
    setCalculo(r.resposta.status === 200 ? { tipo: 'ok', resposta: r.resposta } : { tipo: 'erro', erros: posicionarErros(r.resposta.body, op) });
    setTimeout(() => resultado.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 0);
  };

  const importar = (e: TargetedEvent<HTMLInputElement>): void => {
    const f = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (f === undefined) return;
    if (f.size > TAMANHO_MAXIMO_ARQUIVO) { setAviso('Arquivo grande demais para uma requisição (limite de 1 MB).'); return; }
    const leitor = new FileReader();
    leitor.onload = () => {
      const r = importarRequisicao(typeof leitor.result === 'string' ? leitor.result : '');
      registrar('itens', { acao: 'importar', itens: r.ok ? faixaDeItens(itensDe(r.operacao).length) : undefined });
      if (!r.ok) { setAviso(`O arquivo não foi importado, e a operação na tela continua a mesma. ${r.mensagem}`); return; }
      setOp(r.operacao);
      setCalculo(null);
      setAviso('Arquivo importado.');
    };
    leitor.readAsText(f, 'utf-8');
  };

  const exportar = (tipo: 'requisicao' | 'resposta'): void => {
    registrar('itens', { acao: 'exportar', itens: faixaDeItens(itens.length) });
    if (tipo === 'requisicao') baixar(exportarRequisicao(op), nomeArquivo('requisicao', new Date()));
    else if (calculo?.tipo === 'ok') baixar(exportarResposta(calculo.resposta.body), nomeArquivo('resposta', new Date()));
  };

  const copiarLink = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(linkDaSimulacao());
      setAviso('Link copiado. Quem abrir verá esta mesma operação; os valores ficam só no link.');
    } catch {
      setAviso('Não foi possível copiar. Use "Exportar requisição" para enviar o arquivo.');
    }
  };

  const errosOp = calculo?.tipo === 'erro' ? calculo.erros.operacao : [];
  const erroOp = (campo: string): string | null => {
    const achados = errosOp.filter((e) => e.campo === campo || e.campo.startsWith(`${campo}.`));
    return achados.length === 0 ? null : achados.map((e) => e.mensagem).join(' ');
  };
  const outrosOp = errosOp.filter((e) => !['dhFatoGerador', 'uf', 'municipio', 'tpDoc', 'gCompraGov', 'id', 'versao'].some((c) => e.campo === c || e.campo.startsWith(`${c}.`)));
  const municipios = estado.tipo === 'pronto' ? estado.municipios : new Map<string, Opcao[]>();
  const uf = lerCampo(op, ['uf']);
  const municipio = lerCampo(op, ['municipio']);
  const opcoesMunicipio = municipios.get(uf) ?? [];
  const dataDigitada = dataDaOperacao(op['dhFatoGerador']) ?? '';
  const restoDaData = typeof op['dhFatoGerador'] === 'string' ? op['dhFatoGerador'].slice(10) : '';

  return (
    <div class="itens">
      <div class="folha-sombra">
        <div class="folha itens__operacao" style={FOLHA_OPERACAO}>
          <h2>Operação</h2>
          <div class="itens__arquivos" role="group" aria-label="Arquivos e link">
            <button type="button" class="botao-sec" onClick={() => arquivo.current?.click()}>Importar requisição (JSON)</button>
            <input ref={arquivo} type="file" accept="application/json,.json" class="sr-only" aria-label="Arquivo da requisição" tabIndex={-1} onChange={importar} />
            <button type="button" class="botao-sec" onClick={() => { exportar('requisicao'); }}>Exportar requisição</button>
            <button type="button" class="botao-sec" disabled={linkGrande} onClick={() => { void copiarLink(); }}>Copiar link</button>
          </div>
          {!linkGrande && <p class="campo__padrao">Use "Copiar link" para compartilhar: o endereço no navegador não leva esta operação.</p>}
          {linkGrande && <p class="campo__padrao">Esta operação é grande demais para caber num link. Use "Exportar requisição" para enviar o arquivo.</p>}
          {aviso !== null && <p class="fita" role="status">{aviso}</p>}
          <div class="itens__grade">
            <div class="campo">
              <div class="campo__topo"><label for="op-data">Data do fato gerador</label></div>
              <input id="op-data" type="date" value={dataDigitada} aria-invalid={erroOp('dhFatoGerador') !== null}
                onInput={(e) => { const v = e.currentTarget.value; mudar(['dhFatoGerador'], v === '' ? null : `${v}${restoDaData === '' ? 'T12:00:00-03:00' : restoDaData}`); }} />
              {erroOp('dhFatoGerador') !== null && <p class="campo__erro">{erroOp('dhFatoGerador')}</p>}
            </div>
            <div class="campo">
              <div class="campo__topo"><label for="op-uf">UF</label></div>
              <select id="op-uf" value={uf} aria-invalid={erroOp('uf') !== null} onChange={(e) => { mudar(['uf'], e.currentTarget.value === '' ? null : e.currentTarget.value); mudar(['municipio'], null); }}>
                <option value="">Escolha</option>
                {[...municipios.keys()].sort().map((u) => <option key={u} value={u}>{u}</option>)}
                {uf !== '' && !municipios.has(uf) && <option value={uf}>{uf}</option>}
              </select>
              {erroOp('uf') !== null && <p class="campo__erro">{erroOp('uf')}</p>}
            </div>
            <div class="campo">
              <div class="campo__topo"><label for="op-municipio">Município</label></div>
              <select id="op-municipio" value={municipio} aria-invalid={erroOp('municipio') !== null} onChange={(e) => { mudar(['municipio'], valorDigitado(e.currentTarget.value, 'numero')); }}>
                <option value="">{uf === '' ? 'Escolha a UF antes' : 'Escolha'}</option>
                {opcoesMunicipio.map((m) => <option key={m.valor} value={m.valor}>{m.rotulo}</option>)}
                {municipio !== '' && !opcoesMunicipio.some((m) => m.valor === municipio) && <option value={municipio}>{municipio}</option>}
              </select>
              {erroOp('municipio') !== null && <p class="campo__erro">{erroOp('municipio')}</p>}
            </div>
            <Campo id="op-tpdoc" rotulo="Tipo de documento (tpDoc)" ajuda="Código numérico do tipo de documento fiscal, como na API oficial. Opcional." op={op} caminho={['tpDoc']} tipo="numero" erro={erroOp('tpDoc')} mudar={mudar} />
          </div>
          {outrosOp.length > 0 && <p class="campo__erro" role="alert">{outrosOp.map((e) => `${e.campo}: ${e.mensagem}`).join(' ')}</p>}
          <details class="itens__avancados" open={erroOp('gCompraGov') !== null || undefined}>
            <summary>Campos avançados da operação</summary>
            <CampoJson id="op-gCompraGov" rotulo="Compra governamental (gCompraGov)" op={op} caminho={['gCompraGov']} erro={erroOp('gCompraGov')} mudar={mudar} />
          </details>
        </div>
      </div>

      {calculo?.tipo === 'erro' && (
        <div class="fita itens__erro-geral" role="alert">
          <p><strong>{calculo.erros.titulo}</strong>: o motor oficial recusou o cálculo. As mensagens estão junto de cada campo; nada do que você digitou foi apagado.</p>
          {calculo.erros.geral.map((m) => <p key={m}>{m}</p>)}
        </div>
      )}

      {itens.map((_, i) => (
        <div class="folha-sombra" key={i}>
          <div class="folha" style={folha(`itens-item-${String(i % 4)}`).estilo}>
            <ItemCartao indice={i} op={op} erros={calculo?.tipo === 'erro' ? calculo.erros.porItem.get(i) ?? [] : []}
              detalhe={detalhes.get(lerCampo(op, ['itens', i, 'cClassTrib'])) ?? null} buscar={buscarPara(i)} mudar={mudar}
              duplicar={() => { setOp((o) => duplicarItem(o, i)); }} remover={itens.length > 1 ? () => { setOp((o) => removerItem(o, i)); } : null}
              buscaInicial={i === 0 && estado.tipo === 'pronto' ? buscaInicial ?? undefined : undefined} />
          </div>
        </div>
      ))}

      <div class="itens__acoes">
        <button type="button" class="botao-sec" onClick={() => { setOp((o) => adicionarItem(o)); }}>Adicionar item</button>
        <button type="button" class="botao" disabled={estado.tipo !== 'pronto' || calculando} onClick={() => { void calcular(); }}>{calculando ? 'Calculando…' : 'Calcular'}</button>
      </div>

      <div class="folha-sombra">
        <div ref={resultado} class="folha itens__saida" style={FOLHA_RESULTADO} aria-live="polite">
          {estado.tipo === 'carregando' && <p class="fita">Baixando os dados oficiais da Receita Federal (cerca de 2 MB, só na primeira visita)…</p>}
          {estado.tipo === 'erro' && (
            <div class="fita" role="alert">
              <p>{estado.mensagem}</p>
              <button type="button" class="botao" onClick={iniciar}>Tentar de novo</button>
            </div>
          )}
          {estado.tipo === 'pronto' && calculo === null && <p class="comparativo__vazio">Preencha a operação e os itens e toque em Calcular.</p>}
          {calculo?.tipo === 'erro' && <p>Corrija os campos marcados e calcule de novo.</p>}
          {calculo?.tipo === 'ok' && (
            <>
              <ResultadoItens roc={calculo.resposta.body} headers={calculo.resposta.headers} />
              <button type="button" class="botao-sec" onClick={() => { exportar('resposta'); }}>Exportar resposta (JSON)</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
