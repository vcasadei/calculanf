/**
 * One item of the operation: its common fields, the code searches, what the chosen cClassTrib
 * implies (design decision 5), the advanced groups, and the official errors placed on it.
 */
import type { JSX } from 'preact';
import type { DetalheClassificacao } from '../../itens/consultas.ts';
import { lerCampo, type ObjetoJson } from '../../itens/estado.ts';
import type { Violacao } from '../../itens/erros.ts';
import BuscaCodigo, { type Buscar } from './BuscaCodigo.tsx';
import { Campo, CampoJson, type Mudar } from './Campos.tsx';

interface Props {
  indice: number;
  op: ObjetoJson;
  erros: Violacao[];
  detalhe: DetalheClassificacao | null;
  buscar: Buscar;
  mudar: Mudar;
  duplicar: () => void;
  remover: (() => void) | null;
  /** Product search to open in the NCM field (Continha's `#busca=`). */
  buscaInicial?: string | undefined;
}

const AVANCADOS: [string, string][] = [
  ['impostoSeletivo', 'Imposto Seletivo (impostoSeletivo)'],
  ['tributacaoRegular', 'Tributação regular (tributacaoRegular)'],
  ['gComponentesBC', 'Componentes da base de cálculo (gComponentesBC)'],
  ['aliquotasNominais', 'Alíquotas nominais (aliquotasNominais)'],
];

const porcento = (v: string): string => `${v.replace('.', ',')}%`;

/** The database writes line breaks of the legal texts as the two characters `\n`; shown as separators. */
const semQuebras = (t: string): string => t.split(/(?:\\n|\n)+/).map((x) => x.trim()).filter((x) => x !== '').join(' · ');

function DetalheCodigo({ d }: { d: DetalheClassificacao }): JSX.Element {
  const reducoes = [
    d.reducaoCbs !== undefined ? `CBS ${porcento(d.reducaoCbs)}` : null,
    d.reducaoIbsUf !== undefined ? `IBS estadual ${porcento(d.reducaoIbsUf)}` : null,
    d.reducaoIbsMun !== undefined ? `IBS municipal ${porcento(d.reducaoIbsMun)}` : null,
  ].filter((x): x is string => x !== null);
  return (
    <div class="itens__detalhe" aria-label={`O que o cClassTrib ${d.codigo} implica`}>
      <p><strong>{d.codigo}</strong>: {d.descricao}</p>
      <p>CST {d.cst}: {d.descricaoCst}</p>
      <p>{reducoes.length > 0 ? `Redução da alíquota: ${reducoes.join(', ')}.` : 'Sem redução de alíquota.'}</p>
      {d.basesLegais.length > 0 && (
        <ul>
          {d.basesLegais.map((b, i) => (
            <li key={i}>{b.conjuntoTributo}: {semQuebras(b.referenciaNormativa ?? b.textoCurto ?? 'base legal sem referência no banco oficial')}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The item card. */
export default function ItemCartao({ indice, op, erros, detalhe, buscar, mudar, duplicar, remover, buscaInicial }: Props): JSX.Element {
  const base = ['itens', indice] as const;
  const id = (campo: string): string => `item-${String(indice)}-${campo}`;
  const erro = (campo: string): string | null => {
    const achados = erros.filter((e) => e.campo === campo || e.campo.startsWith(`${campo}.`));
    return achados.length === 0 ? null : achados.map((e) => e.mensagem).join(' ');
  };
  const doItem = erros.filter((e) => e.campo === '' || !['ncm', 'nbs', 'cst', 'cClassTrib', 'baseCalculo', 'quantidade', 'unidade', ...AVANCADOS.map(([c]) => c)].some((c) => e.campo === c || e.campo.startsWith(`${c}.`)));
  const numero = lerCampo(op, [...base, 'numero']);
  return (
    <section class="itens__item" aria-labelledby={id('titulo')}>
      <div class="itens__item-topo">
        <h3 id={id('titulo')}>Item {numero}</h3>
        <div class="itens__item-acoes">
          <button type="button" class="link-botao" onClick={duplicar}>Duplicar</button>
          {remover !== null && <button type="button" class="link-botao" onClick={remover}>Remover</button>}
        </div>
      </div>
      {doItem.length > 0 && <p class="campo__erro" role="alert">{doItem.map((e) => (e.campo === '' ? e.mensagem : `${e.campo}: ${e.mensagem}`)).join(' ')}</p>}
      <div class="itens__grade">
        <BuscaCodigo id={id('ncm')} rotulo="NCM (mercadoria)" lista="ncm" valor={lerCampo(op, [...base, 'ncm'])} erro={erro('ncm')} buscar={buscar} consultaInicial={buscaInicial}
          mudar={(c) => { mudar([...base, 'ncm'], c.trim() === '' ? null : c.trim()); }} />
        <BuscaCodigo id={id('nbs')} rotulo="NBS (serviço)" lista="nbs" valor={lerCampo(op, [...base, 'nbs'])} erro={erro('nbs')} buscar={buscar}
          mudar={(c) => { mudar([...base, 'nbs'], c.trim() === '' ? null : c.trim()); }} />
        <BuscaCodigo id={id('cClassTrib')} rotulo="cClassTrib (classificação tributária)" lista="cClassTrib" valor={lerCampo(op, [...base, 'cClassTrib'])} erro={erro('cClassTrib')} buscar={buscar}
          mudar={(c) => { mudar([...base, 'cClassTrib'], c.trim() === '' ? null : c.trim()); }} />
        <Campo id={id('cst')} rotulo="CST" ajuda={detalhe !== null && lerCampo(op, [...base, 'cst']) === '' ? `O cClassTrib escolhido é do CST ${detalhe.cst}.` : undefined}
          op={op} caminho={[...base, 'cst']} tipo="texto" erro={erro('cst')} mudar={mudar} />
        <Campo id={id('baseCalculo')} rotulo="Base de cálculo (R$)" op={op} caminho={[...base, 'baseCalculo']} tipo="numero" erro={erro('baseCalculo')} mudar={mudar} />
        <Campo id={id('quantidade')} rotulo="Quantidade" op={op} caminho={[...base, 'quantidade']} tipo="numero" erro={erro('quantidade')} mudar={mudar} />
        <Campo id={id('unidade')} rotulo="Unidade" op={op} caminho={[...base, 'unidade']} tipo="texto" erro={erro('unidade')} mudar={mudar} />
      </div>
      {detalhe !== null && <DetalheCodigo d={detalhe} />}
      <details class="itens__avancados" open={AVANCADOS.some(([c]) => erro(c) !== null) || undefined}>
        <summary>Campos avançados</summary>
        <p class="campo__padrao">Grupos da requisição oficial, em JSON, com os nomes de campo da API.</p>
        {AVANCADOS.map(([campo, rotulo]) => (
          <CampoJson key={campo} id={id(campo)} rotulo={rotulo} op={op} caminho={[...base, campo]} erro={erro(campo)} mudar={mudar} />
        ))}
      </details>
    </section>
  );
}
