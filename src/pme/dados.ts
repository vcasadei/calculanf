/**
 * Hand-maintained legal data of the small business simulator: IRPJ, CSLL and INSS of the company,
 * and the owner's income tax (spec `direct-taxes-calculation` and `owner-income`, design decision 1).
 *
 * The files follow the comparison's rules (`src/comparativo/dados.ts`): values as strings, every
 * value with its validity and source, validated with the same readers.
 */
import type { BigDecimal } from 'bigdecimal.js';
import { DadosInvalidosError, leitores, verificarSemSobreposicao, type Fonte, type ValorLegal, type Vigente } from '../comparativo/dados.ts';

const { objeto, lista, texto, decimal, lerFonte, lerVigente, serie } = leitores;

/** Taxes of the company outside the Simples (Lucro Presumido) and the INSS. */
export interface DadosDiretos {
  presuncaoIrpj: { mercadorias: ValorLegal[]; servicos: ValorLegal[]; servicosPequenos: ValorLegal[] };
  /** Yearly revenue up to which services use the smaller IRPJ presumption (Lei 9.250, art. 40). */
  limiteServicosPequenos: ValorLegal[];
  presuncaoCsll: { mercadorias: ValorLegal[]; servicos: ValorLegal[] };
  irpj: ValorLegal[];
  adicionalIrpj: ValorLegal[];
  /** Presumed profit per month above which the IRPJ additional applies. */
  limiteAdicionalMensal: ValorLegal[];
  csll: ValorLegal[];
  inssPatronal: ValorLegal[];
  inssSocio: ValorLegal[];
  tetoInss: ValorLegal[];
  /** Relative increase of the Presumido IRPJ presumption on the revenue above the yearly limit (LC 224/2025). */
  acrescimoPresuncaoIrpj: ValorLegal[];
  /** The same for the CSLL presumption. */
  acrescimoPresuncaoCsll: ValorLegal[];
  /** Yearly revenue above which the increase applies (R$ 5 milhões). */
  limiteAcrescimoAnual: ValorLegal[];
  /** Yearly revenue above which Lucro Presumido is not allowed (R$ 78 milhões). */
  limitePresumidoAnual: ValorLegal[];
  /** Share of the profit that past losses may offset in Lucro Real (30%). */
  limiteCompensacao: ValorLegal[];
}

/** One bracket of the monthly income tax table; `ate` null is the last bracket. */
export interface FaixaIrpf {
  ate: BigDecimal | null;
  aliquota: BigDecimal;
  deducao: BigDecimal;
}

/** A monthly income tax table and its validity. */
export interface TabelaIrpf extends Vigente {
  faixas: FaixaIrpf[];
  fonte: Fonte;
}

/** The monthly reduction of Lei 15.270/2025 (Lei 9.250, art. 3º-A). */
export interface ReducaoIrpf extends Vigente {
  /** Up to this gross income the tax is zero. */
  isencaoAte: BigDecimal;
  reducaoMaxima: BigDecimal;
  /** Above this gross income there is no reduction. */
  faseAte: BigDecimal;
  /** Reduction between the two limits: constante − coeficiente × gross income. */
  constante: BigDecimal;
  coeficiente: BigDecimal;
  fonte: Fonte;
}

/** The owner's taxes as a person. */
export interface DadosPessoa {
  irpfMensal: TabelaIrpf[];
  dependente: ValorLegal[];
  descontoSimplificado: ValorLegal[];
  reducao: ReducaoIrpf[];
  retencaoDividendos: ValorLegal[];
  /** Profit paid in one month by one company above which the withholding applies. */
  limiteRetencaoDividendos: ValorLegal[];
  /** Yearly total income above which the minimum tax (IRPFM) may apply. */
  limiteIrpfm: ValorLegal[];
}

/** All the data of the simulator. */
export interface DadosPme {
  versao: string;
  diretos: DadosDiretos;
  pessoa: DadosPessoa;
}

function lerTabela(v: unknown, caminho: string): TabelaIrpf {
  const o = objeto(v, caminho);
  const faixas = lista(o.faixas, `${caminho}.faixas`).map((x, i): FaixaIrpf => {
    const c = `${caminho}.faixas[${String(i)}]`;
    const f = objeto(x, c);
    return { ate: f.ate === null ? null : decimal(f.ate, `${c}.ate`), aliquota: decimal(f.aliquota, `${c}.aliquota`), deducao: decimal(f.deducao, `${c}.deducao`) };
  });
  if (faixas.length === 0) throw new DadosInvalidosError(`${caminho}.faixas`, 'a tabela não tem faixas');
  faixas.forEach((f, i) => {
    const ultima = i === faixas.length - 1;
    if ((f.ate === null) !== ultima) throw new DadosInvalidosError(`${caminho}.faixas[${String(i)}].ate`, 'só a última faixa fica sem limite');
    const anterior = faixas[i - 1]?.ate;
    if (f.ate !== null && anterior != null && f.ate.compareTo(anterior) <= 0) {
      throw new DadosInvalidosError(`${caminho}.faixas[${String(i)}].ate`, 'as faixas precisam estar em ordem crescente');
    }
  });
  return { ...lerVigente(o, caminho), faixas, fonte: lerFonte(o.fonte, `${caminho}.fonte`) };
}

function lerReducao(v: unknown, caminho: string): ReducaoIrpf {
  const o = objeto(v, caminho);
  const d = (k: string) => decimal(o[k], `${caminho}.${k}`);
  const r = { ...lerVigente(o, caminho), isencaoAte: d('isencaoAte'), reducaoMaxima: d('reducaoMaxima'), faseAte: d('faseAte'), constante: d('constante'), coeficiente: d('coeficiente'), fonte: lerFonte(o.fonte, `${caminho}.fonte`) };
  if (r.faseAte.compareTo(r.isencaoAte) <= 0) throw new DadosInvalidosError(`${caminho}.faseAte`, 'precisa ser maior que isencaoAte');
  return r;
}

function versionados<T extends Vigente>(v: unknown, caminho: string, ler: (x: unknown, c: string) => T): T[] {
  const itens = lista(v, caminho).map((x, i) => ler(x, `${caminho}[${String(i)}]`));
  if (itens.length === 0) throw new DadosInvalidosError(caminho, 'a lista está vazia');
  verificarSemSobreposicao(itens, caminho);
  return itens;
}

/**
 * Validates the parsed JSON of the simulator's data and converts it to typed values.
 * @param bruto - `{ versao, diretos, pessoa }`, the content of the data files.
 * @returns The typed data.
 * @throws {DadosInvalidosError} With the path of the first field that does not have the expected shape.
 */
export function validarDadosPme(bruto: unknown): DadosPme {
  const o = objeto(bruto, 'dados');
  const d = objeto(o.diretos, 'diretos');
  const pi = objeto(d.presuncaoIrpj, 'diretos.presuncaoIrpj');
  const pc = objeto(d.presuncaoCsll, 'diretos.presuncaoCsll');
  const s = (x: Record<string, unknown>, k: string, c: string) => serie(x[k], `${c}.${k}`);
  const diretos: DadosDiretos = {
    presuncaoIrpj: { mercadorias: s(pi, 'mercadorias', 'diretos.presuncaoIrpj'), servicos: s(pi, 'servicos', 'diretos.presuncaoIrpj'), servicosPequenos: s(pi, 'servicosPequenos', 'diretos.presuncaoIrpj') },
    limiteServicosPequenos: s(d, 'limiteServicosPequenos', 'diretos'),
    presuncaoCsll: { mercadorias: s(pc, 'mercadorias', 'diretos.presuncaoCsll'), servicos: s(pc, 'servicos', 'diretos.presuncaoCsll') },
    irpj: s(d, 'irpj', 'diretos'),
    adicionalIrpj: s(d, 'adicionalIrpj', 'diretos'),
    limiteAdicionalMensal: s(d, 'limiteAdicionalMensal', 'diretos'),
    csll: s(d, 'csll', 'diretos'),
    inssPatronal: s(d, 'inssPatronal', 'diretos'),
    inssSocio: s(d, 'inssSocio', 'diretos'),
    tetoInss: s(d, 'tetoInss', 'diretos'),
    acrescimoPresuncaoIrpj: s(d, 'acrescimoPresuncaoIrpj', 'diretos'),
    acrescimoPresuncaoCsll: s(d, 'acrescimoPresuncaoCsll', 'diretos'),
    limiteAcrescimoAnual: s(d, 'limiteAcrescimoAnual', 'diretos'),
    limitePresumidoAnual: s(d, 'limitePresumidoAnual', 'diretos'),
    limiteCompensacao: s(d, 'limiteCompensacao', 'diretos'),
  };
  const p = objeto(o.pessoa, 'pessoa');
  const pessoa: DadosPessoa = {
    irpfMensal: versionados(p.irpfMensal, 'pessoa.irpfMensal', lerTabela),
    dependente: s(p, 'dependente', 'pessoa'),
    descontoSimplificado: s(p, 'descontoSimplificado', 'pessoa'),
    reducao: versionados(p.reducao, 'pessoa.reducao', lerReducao),
    retencaoDividendos: s(p, 'retencaoDividendos', 'pessoa'),
    limiteRetencaoDividendos: s(p, 'limiteRetencaoDividendos', 'pessoa'),
    limiteIrpfm: s(p, 'limiteIrpfm', 'pessoa'),
  };
  return { versao: texto(o.versao, 'versao'), diretos, pessoa };
}
