/**
 * A code field (NCM, NBS or cClassTrib) with its search: the field holds the code as the API
 * takes it, and "Buscar" opens a search by code or description over the list valid on the
 * operation date (design decision 4), run inside the worker.
 */
import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { NADA_ENCONTRADO, type CodigoComDescricao, type ResultadoBusca } from '../../itens/busca-codigos.ts';
import type { ListaDeCodigos } from '../../itens/trabalho.ts';
import { registrar } from '../../lib/medicao.ts';

/** Asks the worker for a search. */
export type Buscar = (lista: ListaDeCodigos, consulta: string) => Promise<ResultadoBusca<CodigoComDescricao>>;

interface Props {
  id: string;
  rotulo: string;
  lista: ListaDeCodigos;
  valor: string;
  erro: string | null;
  buscar: Buscar;
  mudar: (codigo: string) => void;
  /** Opens the search with this text (Continha's `#busca=`). */
  consultaInicial?: string | undefined;
}

const DICAS: Record<ListaDeCodigos, string> = {
  ncm: 'Digite o começo do código ou palavras da descrição, como "arroz".',
  nbs: 'Digite o começo do código ou palavras da descrição, como "consultoria".',
  cClassTrib: 'Digite o código ou palavras como "redução". Os códigos ligados ao NCM ou à NBS do item aparecem primeiro.',
};

/** The field and its search panel. */
export default function BuscaCodigo({ id, rotulo, lista, valor, erro, buscar, mudar, consultaInicial }: Props): JSX.Element {
  const [aberta, setAberta] = useState(false);
  const [consulta, setConsulta] = useState('');
  const [resultado, setResultado] = useState<ResultadoBusca<CodigoComDescricao> | null>(null);
  const ultimo = useRef(0);
  const campoBusca = useRef<HTMLInputElement>(null);

  // Continha's search arrives once the worker is ready.
  useEffect(() => {
    if (consultaInicial === undefined) return;
    setConsulta(consultaInicial);
    setAberta(true);
  }, [consultaInicial]);

  useEffect(() => {
    if (!aberta) return;
    const n = ++ultimo.current;
    const espera = setTimeout(() => {
      void buscar(lista, consulta).then((r) => { if (n === ultimo.current) setResultado(r); });
    }, 200);
    return () => { clearTimeout(espera); };
  }, [aberta, consulta, lista]);

  const abrir = (): void => {
    const abrindo = !aberta;
    setAberta(abrindo);
    if (abrindo) {
      registrar('itens', { acao: 'buscar' });
      setTimeout(() => campoBusca.current?.focus(), 0);
    }
  };

  return (
    <div class="campo itens__codigo">
      <div class="campo__topo"><label for={id}>{rotulo}</label></div>
      <div class="itens__codigo-linha">
        <input id={id} inputMode="numeric" autoComplete="off" value={valor} aria-invalid={erro !== null} aria-describedby={erro !== null ? `${id}-erro` : undefined}
          onInput={(e) => { mudar(e.currentTarget.value); }} />
        <button type="button" class="botao-sec" aria-expanded={aberta} aria-controls={`${id}-busca`} onClick={abrir}>Buscar</button>
      </div>
      {erro !== null && <p id={`${id}-erro`} class="campo__erro">{erro}</p>}
      {aberta && (
        <div id={`${id}-busca`} class="ficha itens__busca" role="group" aria-label={`Buscar ${rotulo}`}>
          <label for={`${id}-consulta`}>{DICAS[lista]}</label>
          <input id={`${id}-consulta`} ref={campoBusca} type="search" autoComplete="off" value={consulta} onInput={(e) => { setConsulta(e.currentTarget.value); }} />
          {resultado !== null && consulta.trim() !== '' && resultado.itens.length === 0 && <p role="status">{NADA_ENCONTRADO}</p>}
          {resultado !== null && resultado.itens.length > 0 && (
            <ul class="itens__resultados" aria-label="Códigos encontrados">
              {resultado.itens.map((c) => (
                <li key={c.codigo}>
                  <button type="button" class="itens__opcao" onClick={() => { mudar(c.codigo); setAberta(false); }}>
                    <span class="itens__opcao-codigo">{c.codigo}</span> {c.descricao}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {resultado?.cortado === true && <p class="campo__padrao">Mostrando os 30 primeiros. Digite mais para refinar.</p>}
        </div>
      )}
    </div>
  );
}
