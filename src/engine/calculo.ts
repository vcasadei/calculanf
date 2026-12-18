/**
 * The calculation of one item: CBS, IBS UF, IBS Mun and Imposto Seletivo, their groups and
 * the memória de cálculo. Upstream computes the three CBS/IBS taxes concurrently; here they
 * run in order (CBS, IBS UF, IBS Mun), so the first error is always the same.
 * Ports: src/main/java/br/gov/serpro/rtc/domain/service/calculotributo/CalculoTributoService.java,
 * CalculoCbsIbsService.java, CalculoImpostoSeletivoService.java,
 * src/main/java/br/gov/serpro/rtc/domain/service/MemoriaCalculoService.java,
 * src/main/java/br/gov/serpro/rtc/domain/service/token/TokenizerService.java,
 * TemplateTokenizerService.java,
 * src/main/java/br/gov/serpro/rtc/api/model/roc/TributacaoCompraGovernamentalDomain.java
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import type { BancoDados } from '../data/db.ts';
import * as repo from '../data/lookups/repositorios.ts';
import {
  arredondarAliquotaPublicada,
  arredondarValorFiscal,
  dividir,
  fracaoParaPercentual,
  multiplicar,
  percentualParaFracao,
} from './arredondamento.ts';
import { avaliarExpressao, ExpressaoInvalidaError } from './avaliadorExpressao.ts';
import type { ItemOperacaoInput } from './entrada.ts';
import { valorImpostoSeletivoInformado } from './entrada.ts';
import { Erros } from './erros.ts';
import { moedaMemoria, percentualMemoria } from './formatos.ts';
import {
  cbsIbsVazio,
  criarMonoDif,
  criarMonoPadrao,
  criarMonoRet,
  criarMonoReten,
  type CbsIbsOutput,
  type GrupoIBSCBS,
  type GrupoMonofasia,
  type GrupoTributo,
  type IBSCBS,
  type ImpostoSeletivo,
  type MemoriaCalculo,
  type Monofasia,
  type TributacaoCompraGov,
  type TributacaoRegular,
  type Tributos,
} from './saida.ts';

const ZERO = (): BigDecimal => Big(0);

/** TributoEnum codes. */
export const TRIBUTO = { IS: 1, CBS: 2, IBS_ESTADUAL: 3, IBS_MUNICIPAL: 4 } as const;
type IdCbsIbs = typeof TRIBUTO.CBS | typeof TRIBUTO.IBS_ESTADUAL | typeof TRIBUTO.IBS_MUNICIPAL;

const CEM_POR_CENTO = Big('100');
const PBIO = Big('30');
const PDIF = Big('100');
const VARIACAO_EAC = Big('5');
const ALIQUOTA_EAC = Big('0.1922');
const ALIQUOTA_GASOLINA_TIPO_A = Big('0.7925');

/** AliquotaImpostoSeletivoModel */
export interface AliquotaImpostoSeletivo {
  aliquotaAdValorem: BigDecimal | null;
  aliquotaAdRem: BigDecimal | null;
  unidadeMedida: string | null;
}

/** TratamentoClassificacaoModel */
export interface TratamentoClassificacaoModel {
  cbsIbs: repo.TratamentoClassificacao;
  impostoSeletivo: repo.TratamentoClassificacao | null;
  cbsIbsDesoneracao: repo.TratamentoClassificacao | null;
  aliquotaImpostoSeletivo: AliquotaImpostoSeletivo | null;
  temDesoneracao: boolean;
}

/** OperacaoModel */
export interface OperacaoModel {
  data: string;
  codigoMunicipio: number;
  codigoUf: number;
  tpEnteGov: number | null;
  pRedutor: BigDecimal;
  item: ItemOperacaoInput;
  tratamentoClassificacao: TratamentoClassificacaoModel;
}

// ---------------------------------------------------------------- shared lookups with upstream's exceptions

/** TratamentoTributarioService.buscar */
export function buscarTratamento(db: BancoDados, id: number): repo.TratamentoTributario {
  const t = repo.buscarTratamentoTributario(db, id);
  if (t === null) throw Erros.tratamentoTributarioNaoEncontrado(id);
  return t;
}

function avaliar(expressao: string | null, entradas: [string, BigDecimal | null | undefined][]): BigDecimal {
  const variaveis = new Map<string, BigDecimal>(entradas.map(([k, v]) => [k, v ?? ZERO()]));
  try {
    return avaliarExpressao(expressao ?? '', variaveis);
  } catch (e) {
    if (e instanceof ExpressaoInvalidaError) throw Erros.runtime(e.message);
    throw e;
  }
}

const preenchido = (s: string | null | undefined): s is string => s !== null && s !== undefined && s.trim() !== '';

/** ArredondamentoUtils-based `publicarAliquota`: rounds a fraction as a published rate. */
function publicarAliquota(fracao: BigDecimal | null): BigDecimal | null {
  return percentualParaFracao(arredondarAliquotaPublicada(fracaoParaPercentual(fracao)));
}

function exigir<T>(v: T | null | undefined, mensagem: string): T {
  if (v === null || v === undefined) throw Erros.runtime(mensagem);
  return v;
}

// ---------------------------------------------------------------- Imposto Seletivo

/** CalculoImpostoSeletivoService.calcularImpostoSeletivo */
function calcularImpostoSeletivo(
  db: BancoDados,
  item: ItemOperacaoInput,
  tc: repo.TratamentoClassificacao,
  aliquota: AliquotaImpostoSeletivo,
): ImpostoSeletivo {
  const tt = buscarTratamento(db, tc.idTratamentoTributario);
  const is = exigir(item.impostoSeletivo, 'impostoSeletivo');
  const quantidade = is.quantidade;
  let adValorem = arredondarAliquotaPublicada(aliquota.aliquotaAdValorem);
  if (adValorem !== null) adValorem = percentualParaFracao(adValorem);
  const adRem = arredondarAliquotaPublicada(aliquota.aliquotaAdRem);
  const comuns: [string, BigDecimal | null][] = [
    ['quantidade', quantidade],
    ['aliquota', null],
    ['aliquotaEfetiva', null],
    ['baseCalculoInformada', is.baseCalculo],
    ['impostoSeletivoInformado', valorImpostoSeletivoInformado(is)],
    ['impostoSeletivoCalculado', ZERO()],
    ['percentualReducao', null],
    ['aliquotaPadraoOuReferencia', null],
    ['aliquotaReferencia', null],
    ['aliquotaAdValorem', adValorem],
    ['aliquotaAdRem', adRem],
    ['ajuste', null],
    ['redutor', null],
  ];
  const baseCalculo = arredondarValorFiscal(avaliar(tt.expressaoBaseCalculo, comuns));
  const tributoCalculado = arredondarValorFiscal(avaliar(tt.expressaoTributoCalculado, [...comuns, ['baseCalculo', baseCalculo]]));
  let tributoDevido: BigDecimal | null = null;
  if (preenchido(tt.expressaoTributoDevido)) {
    tributoDevido = arredondarValorFiscal(
      avaliar(tt.expressaoTributoDevido, [...comuns, ['baseCalculo', baseCalculo], ['tributoCalculado', tributoCalculado]]),
    );
  }
  return {
    CSTIS: is.cst,
    cClassTribIS: is.cClassTrib,
    vBCIS: baseCalculo,
    pIS: fracaoParaPercentual(adValorem),
    pISEspec: adRem,
    adRemIS: adRem,
    uTrib: is.unidade,
    qTrib: quantidade,
    vIS: tributoDevido,
    memoriaCalculo: null,
  };
}

// ---------------------------------------------------------------- CBS and IBS

function aliquotaNominal(idTributo: IdCbsIbs, item: ItemOperacaoInput): BigDecimal | null {
  const an = item.aliquotasNominais;
  if (an === null) return null;
  if (idTributo === TRIBUTO.CBS) return an.cbs;
  return idTributo === TRIBUTO.IBS_ESTADUAL ? an.ibsEstadual : an.ibsMunicipal;
}

/** AliquotaPadraoService.buscarAliquota plus AliquotaResultadoDTO's checks and valorAplicavel. */
function buscarAliquotaPadrao(db: BancoDados, idTributo: number, codigoUf: number | null, municipio: number | null, data: string): BigDecimal | null {
  const linha = repo.buscarAliquotaPadrao(db, idTributo, codigoUf, municipio, data);
  if (linha === null) throw Erros.aliquotaNaoEncontrada(idTributo, codigoUf, municipio, data);
  const { valorReferencia, formaAplicacao } = linha;
  let valorPadrao = linha.valorPadrao;
  if (valorReferencia === null) throw Erros.aliquotaReferenciaNaoEncontradaSemDados();
  if (valorReferencia.signum() < 0) throw Erros.aliquotaNegativa('referencia');
  if (valorPadrao !== null) {
    if (valorPadrao.signum() < 0) throw Erros.aliquotaNegativa('padrao');
    if (formaAplicacao === null) throw Erros.formaAplicacaoNaoDefinida();
    if (formaAplicacao === 'ACRESCIMO') valorPadrao = valorReferencia.add(valorPadrao);
    else if (formaAplicacao === 'DECRESCIMO') valorPadrao = valorReferencia.subtract(valorPadrao);
    else if (formaAplicacao !== 'SUBSTITUICAO') throw Erros.formaAplicacaoNaoTratada();
    if (valorPadrao.signum() < 0) throw Erros.aliquotaNegativa('aplicavel');
  } else if (formaAplicacao !== null) {
    throw Erros.aliquotaPadraoNaoEncontrada();
  }
  return percentualParaFracao(valorPadrao ?? valorReferencia);
}

function unicoOuErroGenerico<T>(f: () => T): T {
  try {
    return f();
  } catch (e) {
    if (e instanceof repo.ResultadoNaoUnicoError) {
      throw Erros.erroGenericoValidacao('Consulta retornou múltiplos valores quando apenas um era esperado.');
    }
    throw e;
  }
}

function porClassificacao(db: BancoDados, idTributo: number, idCl: number, data: string): BigDecimal | null {
  return unicoOuErroGenerico(() => repo.buscarAliquotaAdValoremPorClassificacao(db, idTributo, idCl, data));
}

/**
 * CalculoCbsIbsService.calcularCbsIbs: one of CBS, IBS UF or IBS Mun for an item.
 * @returns The output, or null when the item's CST has no IBS/CBS group.
 */
function calcularCbsIbs(
  db: BancoDados,
  idTributo: IdCbsIbs,
  codigoUf: number | null,
  codigoMunicipio: number | null,
  item: ItemOperacaoInput,
  tc: repo.TratamentoClassificacao,
  impostoSeletivoCalculado: BigDecimal,
  temTributacaoRegular: boolean,
  data: string,
  tpEnteGov: number | null,
  pRedutorCompraGov: BigDecimal,
): CbsIbsOutput | null {
  const tt = buscarTratamento(db, tc.idTratamentoTributario);
  const classificacao = repo.buscarClassificacaoTributariaCalculo(db, tc.idClassificacaoTributaria);
  if (classificacao === null) throw Erros.classificacaoTributariaNaoEncontradaId(tc.idClassificacaoTributaria);
  const situacao = repo.consultarSituacaoTributariaPorCodigo(db, item.cst, idTributo, data);
  let cst: string | null = null;
  let cClassTrib: string | null = null;
  if (temTributacaoRegular) {
    const tr = exigir(item.tributacaoRegular, 'tributacaoRegular');
    cst = tr.cst;
    cClassTrib = tr.cClassTrib;
  }
  if (tt.inPossuiAjuste) throw Erros.erroFaltaImplementacao(classificacao.codigo);

  const possuiPercentualReducao = tt.inPossuiPercentualReducao;
  let percentualReducao: BigDecimal | null = null;
  const baseCalculoInformada = item.baseCalculo;
  const quantidade = item.quantidade;
  const impostoSeletivoInformado = item.impostoSeletivo === null ? null : valorImpostoSeletivoInformado(item.impostoSeletivo);
  let valorAliquota: BigDecimal | null = null;
  let adRemPrincipal: BigDecimal | null = null;
  let adRemSecundaria: BigDecimal | null = null;
  let variacaoPontoPercentual: BigDecimal | null = null;
  let pBio: BigDecimal | null = null;
  let pDif: BigDecimal | null = null;

  if (possuiPercentualReducao) {
    const p = repo.buscarPercentualReducao(db, classificacao.id, idTributo, data);
    if (p === null) throw Erros.percentualReducaoNaoEncontrado(classificacao.id, data);
    percentualReducao = percentualParaFracao(p);
  }
  const tipoAliquota = classificacao.codigo === '510001' ? 'Padrão' : classificacao.tipoAliquota;
  const informada = aliquotaNominal(idTributo, item);
  // The nominal rate sent by the user replaces the table rate, except for fuel (monofasia).
  const informadaAplicada =
    informada !== null &&
    (tipoAliquota === 'Padrão' ||
      tipoAliquota === 'Uniforme nacional (referência)' ||
      (tipoAliquota === 'Uniforme setorial' && !tt.inPossuiMonofasia) ||
      tipoAliquota === 'Fixa' ||
      tipoAliquota === 'Sem alíquota');
  if (informadaAplicada) valorAliquota = percentualParaFracao(informada);
  const usarInformada = (): boolean => informadaAplicada;
  let divididaPorCem = false;
  switch (tipoAliquota) {
    case 'Padrão':
      if (!usarInformada()) valorAliquota = buscarAliquotaPadrao(db, idTributo, codigoUf, codigoMunicipio, data);
      divididaPorCem = true;
      break;
    case 'Uniforme nacional (referência)':
      if (!usarInformada()) {
        const ref = repo.buscarAliquotaReferencia(db, idTributo, data);
        if (ref === null) throw Erros.aliquotaReferenciaNaoEncontrada(idTributo, data);
        valorAliquota = percentualParaFracao(ref);
      }
      divididaPorCem = true;
      break;
    case 'Uniforme setorial':
      if (tt.inPossuiMonofasia) {
        adRemPrincipal = ALIQUOTA_GASOLINA_TIPO_A;
        adRemSecundaria = ALIQUOTA_EAC;
        pBio = percentualParaFracao(PBIO);
        pDif = percentualParaFracao(PDIF);
        variacaoPontoPercentual = VARIACAO_EAC;
      } else {
        if (!usarInformada()) {
          let a = unicoOuErroGenerico(() => repo.buscarAliquotaAdValoremServico(db, item.nbs, idTributo, classificacao.id, data));
          if (a === null) {
            a = porClassificacao(db, idTributo, classificacao.id, data);
            if (a === null) throw Erros.erroGenericoValidacao(`Alíquota uniforme setorial não encontrada em ${data}`);
          }
          valorAliquota = percentualParaFracao(a);
        }
        divididaPorCem = true;
      }
      break;
    case 'Fixa':
      if (!usarInformada()) {
        const a = porClassificacao(db, idTributo, classificacao.id, data);
        if (a === null) throw Erros.erroGenericoValidacao(`Alíquota fixa não encontrada em ${data}`);
        valorAliquota = percentualParaFracao(a);
      }
      divididaPorCem = true;
      break;
    case 'Sem alíquota':
      if (usarInformada()) divididaPorCem = true;
      else valorAliquota = ZERO();
      break;
    case 'Alíquotas Combinadas (Ad Valorem e Ad Rem)':
      break;
    default:
      throw Erros.tipoAliquotaDesconhecido(tipoAliquota, cClassTrib, cst);
  }

  const fixas: [string, BigDecimal | null][] = [
    ['percentualReducao', percentualReducao],
    ['aliquotaPadraoOuReferencia', null],
    ['aliquotaReferencia', null],
    ['aliquotaAdValorem', null],
    ['aliquotaAdRem', null],
    ['ajuste', null],
    ['redutor', null],
  ];
  const combustivel: [string, BigDecimal | null][] = [
    ['aliquotaAdRemPrincipal', adRemPrincipal],
    ['aliquotaAdRemSecundaria', adRemSecundaria],
    ['variacaoPontoPercentual', variacaoPontoPercentual],
    ['pBio', pBio],
    ['percentualDiferimento', pDif],
  ];

  let aliquota: BigDecimal | null = null;
  if (informadaAplicada && !(preenchido(tt.expressaoAliquota) && /\baliquota\b/.test(tt.expressaoAliquota))) {
    aliquota = valorAliquota;
  } else if (preenchido(tt.expressaoAliquota)) {
    aliquota = avaliar(tt.expressaoAliquota, [['aliquota', valorAliquota], ['quantidade', quantidade], ...fixas, ...combustivel]);
  }
  if (divididaPorCem) aliquota = publicarAliquota(aliquota);

  let aliquotaEfetiva: BigDecimal | null = null;
  if (preenchido(tt.expressaoAliquotaEfetiva)) {
    aliquotaEfetiva = avaliar(tt.expressaoAliquotaEfetiva, [
      ['quantidade', quantidade],
      ['aliquota', aliquota],
      ['pRedutorCompraGov', pRedutorCompraGov],
      ...fixas,
      ...combustivel,
    ]);
    if (divididaPorCem) aliquotaEfetiva = publicarAliquota(aliquotaEfetiva);
  }

  const informados: [string, BigDecimal | null][] = [
    ['quantidade', quantidade],
    ['aliquota', aliquota],
    ['aliquotaEfetiva', aliquotaEfetiva],
    ['impostoSeletivoInformado', impostoSeletivoInformado],
    ['baseCalculoInformada', baseCalculoInformada],
    ['impostoSeletivoCalculado', impostoSeletivoCalculado],
    ...fixas,
  ];
  let baseCalculo = avaliar(tt.expressaoBaseCalculo, [...informados, ...combustivel]);
  if (!tt.inPossuiMonofasia) baseCalculo = arredondarValorFiscal(baseCalculo) as BigDecimal;
  if (baseCalculo.signum() < 0) baseCalculo = ZERO();

  const tributoCalculadoExato = avaliar(tt.expressaoTributoCalculado, [['baseCalculo', baseCalculo], ...informados, ...combustivel]);
  const tributoCalculado = arredondarValorFiscal(tributoCalculadoExato) as BigDecimal;
  let tributoDevido: BigDecimal | null = null;
  if (preenchido(tt.expressaoTributoDevido)) {
    tributoDevido = arredondarValorFiscal(
      avaliar(tt.expressaoTributoDevido, [['tributoCalculado', tributoCalculado], ['baseCalculo', baseCalculo], ...informados, ...combustivel]),
    );
  }
  let percentualDiferimento: BigDecimal | null = null;
  let valorDiferimento: BigDecimal | null = null;
  if (preenchido(tt.expressaoPercentualDiferimento) && preenchido(tt.expressaoValorDiferimento)) {
    percentualDiferimento = publicarAliquota(
      avaliar(tt.expressaoPercentualDiferimento, [['tributoCalculado', tributoCalculado], ['baseCalculo', baseCalculo], ...informados]),
    );
    const vDif = exigir(
      arredondarValorFiscal(
        avaliar(tt.expressaoValorDiferimento, [
          ['tributoCalculado', tributoCalculadoExato],
          ['baseCalculo', baseCalculo],
          ...informados,
          ['percentualDiferimento', percentualDiferimento],
        ]),
      ),
      'valorDiferimento',
    );
    valorDiferimento = vDif;
    tributoDevido = tributoCalculado.subtract(vDif);
    if (tributoDevido.signum() < 0) tributoDevido = ZERO();
  }

  if (situacao === null) {
    throw Erros.runtime(
      'Cannot invoke "br.gov.serpro.rtc.domain.model.entity.SituacaoTributaria.getInGrupoIbsCbs()" because "situacaoTributaria" is null',
    );
  }
  if (situacao.inGrupoIbsCbs !== true) return null;

  const grupoReducao =
    !classificacao.inGrupoReducao || (temTributacaoRegular && tpEnteGov === null) || percentualReducao === null || aliquotaEfetiva === null
      ? null
      : {
          pRedAliq: percentualReducao.movePointRight(2),
          pAliqEfet: divididaPorCem ? aliquotaEfetiva.movePointRight(2) : aliquotaEfetiva,
        };
  let compraGovernamental: TributacaoCompraGov | null = null;
  if (tpEnteGov !== null) {
    const p = exigir(aliquotaEfetiva, 'aliquotaEfetiva').movePointRight(2);
    compraGovernamental = compraGovZerada();
    if (idTributo === TRIBUTO.CBS) {
      compraGovernamental.pAliqCBS = p;
      compraGovernamental.vTribCBS = tributoDevido;
    } else if (idTributo === TRIBUTO.IBS_ESTADUAL) {
      compraGovernamental.pAliqIBSUF = p;
      compraGovernamental.vTribIBSUF = tributoDevido;
    } else {
      compraGovernamental.pAliqIBSMun = p;
      compraGovernamental.vTribIBSMun = tributoDevido;
    }
  }
  let tributacaoRegular = null;
  if (temTributacaoRegular) {
    const reducao = percentualReducao ?? ZERO();
    let efetiva = aliquota;
    if (possuiPercentualReducao) efetiva = multiplicar(aliquota, Big(1).subtract(reducao));
    if (divididaPorCem) efetiva = publicarAliquota(efetiva);
    const efetivaNaoNula = exigir(efetiva, 'aliquotaEfetiva');
    tributacaoRegular = {
      cst,
      cClassTrib,
      baseCalculo,
      aliquotaEfetiva: divididaPorCem ? efetivaNaoNula.movePointRight(2) : efetivaNaoNula,
      tributoDevido: arredondarValorFiscal(multiplicar(baseCalculo, efetivaNaoNula)),
    };
  }
  const grupoDiferimento =
    valorDiferimento === null || percentualDiferimento === null ? null : { vDif: valorDiferimento, pDif: percentualDiferimento.movePointRight(2) };

  return {
    grupoReducao,
    compraGovernamental,
    tributacaoRegular,
    grupoDiferimento,
    grupoMonofasia: grupoMonofasia(classificacao, quantidade, aliquota, aliquotaEfetiva, tributoCalculado, tributoDevido, variacaoPontoPercentual),
    tributoCalculado: temTributacaoRegular ? ZERO() : tributoCalculado,
    tributoDevido: temTributacaoRegular ? ZERO() : tributoDevido,
    aliquota: temTributacaoRegular ? ZERO() : divididaPorCem && aliquota !== null ? aliquota.movePointRight(2) : aliquota,
    baseCalculo,
    quantidade,
  };
}

function compraGovZerada(): TributacaoCompraGov {
  return { pAliqIBSUF: ZERO(), vTribIBSUF: ZERO(), pAliqIBSMun: ZERO(), vTribIBSMun: ZERO(), pAliqCBS: ZERO(), vTribCBS: ZERO() };
}

function grupoMonofasia(
  cl: repo.ClassificacaoTributariaCalculo,
  quantidade: BigDecimal | null,
  adRemPrincipal: BigDecimal | null,
  adRemSecundaria: BigDecimal | null,
  tributoCalculado: BigDecimal,
  tributoDevido: BigDecimal | null,
  variacaoPontoPercentual: BigDecimal | null,
): GrupoMonofasia {
  const g: GrupoMonofasia = { tributoMonofasico: null, tributoSujeitoRetencao: null, tributoRetido: null, tributoDiferido: null };
  if (cl.inGrupoMonofasiaPadrao) {
    g.tributoMonofasico = {
      quantidade: !cl.inGrupoMonofasiaRet
        ? quantidade
        : percentualParaFracao(exigir(quantidade, 'quantidade').multiply(exigir(variacaoPontoPercentual, 'variacaoPontoPercentual'))),
      aliquotaAdRem: arredondarAliquotaPublicada(!cl.inGrupoMonofasiaRet ? adRemPrincipal : adRemSecundaria),
      valor: tributoCalculado,
    };
  }
  if (cl.inGrupoMonofasiaReten) {
    g.tributoSujeitoRetencao = {
      quantidade: multiplicar(quantidade, dividir(PBIO, CEM_POR_CENTO.subtract(PBIO))),
      aliquotaAdRem: arredondarAliquotaPublicada(adRemSecundaria),
      valor: tributoDevido,
    };
  }
  if (cl.inGrupoMonofasiaRet) {
    g.tributoRetido = { quantidade, aliquotaAdRem: arredondarAliquotaPublicada(adRemPrincipal), valor: tributoDevido };
  }
  if (cl.inGrupoMonofasiaDiferimento) {
    const diferenca = tributoCalculado.subtract(exigir(tributoDevido, 'tributoDevido'));
    if (tributoCalculado.signum() === 0) throw Erros.runtime(diferenca.signum() === 0 ? 'Division undefined' : 'Division by zero');
    g.tributoDiferido = {
      percentualDiferimento: arredondarAliquotaPublicada(fracaoParaPercentual(dividir(diferenca, tributoCalculado))),
      valorDiferimento: diferenca,
    };
  }
  return g;
}

// ---------------------------------------------------------------- memória de cálculo

/** TemplateTokenizerService.tokenize plus TokenizerService.substituirPlaceholders. */
export function substituirPlaceholders(template: string, valores: ReadonlyMap<string, string>): string {
  if (!template.includes('[')) return template;
  let resultado = '';
  let ultimo = 0;
  while (ultimo < template.length) {
    const abre = template.indexOf('[', ultimo);
    if (abre < 0) {
      resultado += template.slice(ultimo);
      break;
    }
    const fecha = template.indexOf(']', abre + 1);
    if (fecha < 0) {
      resultado += template.slice(ultimo);
      break;
    }
    resultado += template.slice(ultimo, abre);
    resultado += valores.get(template.slice(abre + 1, fecha)) ?? '';
    ultimo = fecha + 1;
  }
  return resultado;
}

const SEM_TEXTO = 'Texto de memória de cálculo não encontrado';

function fundamentacao(db: BancoDados, tc: repo.TratamentoClassificacao, data: string): repo.FundamentacaoClassificacao {
  const f = repo.buscarFundamentacaoClassificacao(db, tc.idClassificacaoTributaria, data);
  if (f === null) throw Erros.fundamentacaoClassificacaoNaoEncontrada(tc.idClassificacaoTributaria, data);
  return f;
}

/** MemoriaCalculoService.gerarMemoriaCalculoCbsIbs */
function memoriaCbsIbs(
  db: BancoDados,
  tc: repo.TratamentoClassificacao,
  tributoOuNulo: CbsIbsOutput | null,
  baseCalculoInformada: BigDecimal | null,
  quantidade: BigDecimal | null,
  unidade: string | null,
  data: string,
): string {
  const tributo = tributoOuNulo ?? { ...cbsIbsVazio(), baseCalculo: baseCalculoInformada };
  const f = fundamentacao(db, tc, data);
  const tt = buscarTratamento(db, tc.idTratamentoTributario);
  const adRem = tributo.grupoMonofasia?.tributoMonofasico?.aliquotaAdRem ?? null;
  const dif = tributo.grupoDiferimento;
  const comDif = dif !== null && dif.pDif !== null && dif.vDif !== null;
  const valores = new Map<string, string>([
    ['norma', f.textoCurto ?? ''],
    ['tratamento', tt.descricao ?? ''],
    ['base_calculo', moedaMemoria(tributo.baseCalculo)],
    ['aliquota_ad_valorem', percentualMemoria(tributo.aliquota)],
    ['aliquota_ad_rem', percentualMemoria(adRem)],
    ['quantidade', quantidade === null ? '0' : quantidade.toString()],
    ['unidade', unidade ?? ''],
    ['percentual_reducao', percentualMemoria(tributo.grupoReducao?.pRedAliq ?? null)],
    ['percentual_diferimento', percentualMemoria(comDif ? dif.pDif : null)],
    ['valor_diferimento', moedaMemoria(comDif ? dif.vDif : null)],
    ['aliquota_desoneracao', percentualMemoria(null)],
    ['montante_desoneracao', moedaMemoria(null)],
  ]);
  const texto = f.memoriaCalculo;
  return texto === null || texto.trim() === '' ? SEM_TEXTO : substituirPlaceholders(texto, valores);
}

/** MemoriaCalculoService.gerarMemoriaCalculoImpostoSeletivo */
function memoriaImpostoSeletivo(
  db: BancoDados,
  tc: repo.TratamentoClassificacao,
  is: ImpostoSeletivo,
  quantidade: BigDecimal | null,
  unidade: string | null,
  data: string,
): void {
  const f = fundamentacao(db, tc, data);
  const tt = buscarTratamento(db, tc.idTratamentoTributario);
  const valores = new Map<string, string>([
    ['norma', f.textoCurto ?? ''],
    ['tratamento', tt.descricao ?? ''],
    ['base_calculo', moedaMemoria(is.vBCIS)],
    ['aliquota_ad_valorem', percentualMemoria(is.pIS)],
    ['aliquota_ad_rem', percentualMemoria(is.pISEspec)],
    ['quantidade', quantidade === null ? '' : quantidade.toString()],
    ['unidade', unidade ?? ''],
  ]);
  const texto = f.memoriaCalculo;
  is.memoriaCalculo = texto === null || texto.trim() === '' ? SEM_TEXTO : substituirPlaceholders(texto, valores);
}

// ---------------------------------------------------------------- government purchases

const ENTE_EQUIVALENTE: Record<number, 'UNIAO' | 'ESTADO' | 'MUNICIPIO'> = { 1: 'UNIAO', 2: 'ESTADO', 3: 'ESTADO', 4: 'MUNICIPIO', 5: 'MUNICIPIO', 6: 'MUNICIPIO' };

/** TributacaoCompraGovernamentalDomain.getValoresEfetivos; before 2027 it returns the same object. */
function valoresEfetivos(
  c: TributacaoCompraGov,
  tpEnteGov: number | null,
  pTransferenciaCbs: BigDecimal,
  data: string,
  vBC: BigDecimal | null,
): TributacaoCompraGov | null {
  if (tpEnteGov === null) return null;
  if (data < '2027-01-01') return c;
  const soma = z(c.pAliqCBS).add(z(c.pAliqIBSUF)).add(z(c.pAliqIBSMun));
  const ente = ENTE_EQUIVALENTE[tpEnteGov];
  if (ente === 'UNIAO') return comAliquotas(soma, ZERO(), ZERO(), vBC);
  const pCbs = z(c.pAliqCBS);
  const pAliqCBSFinal = arredondarAliquotaPublicada(pCbs.subtract(pCbs.multiply(percentualParaFracao(pTransferenciaCbs) as BigDecimal))) as BigDecimal;
  const recebedor = soma.subtract(pAliqCBSFinal);
  if (ente === 'ESTADO') return comAliquotas(pAliqCBSFinal, recebedor, ZERO(), vBC);
  if (ente === 'MUNICIPIO') return comAliquotas(pAliqCBSFinal, ZERO(), recebedor, vBC);
  return comAliquotas(pAliqCBSFinal, ZERO(), ZERO(), vBC);
}

function z(v: BigDecimal | null): BigDecimal {
  return exigir(v, 'valor de compra governamental');
}

function comAliquotas(pCbs: BigDecimal, pUf: BigDecimal, pMun: BigDecimal, vBC: BigDecimal | null): TributacaoCompraGov {
  const valor = (p: BigDecimal) => arredondarValorFiscal(multiplicar(vBC, percentualParaFracao(p)));
  return { pAliqCBS: pCbs, vTribCBS: valor(pCbs), pAliqIBSUF: pUf, vTribIBSUF: valor(pUf), pAliqIBSMun: pMun, vTribIBSMun: valor(pMun) };
}

function trataImpactoCompraGov(tributo: CbsIbsOutput | null, aliquotaEfetiva: BigDecimal | null, valor: BigDecimal | null, vBC: BigDecimal | null): void {
  if (tributo === null) return;
  let reducao = tributo.grupoReducao;
  if (reducao === null) {
    reducao = { pRedAliq: ZERO(), pAliqEfet: null };
    tributo.grupoReducao = reducao;
  }
  const tr = tributo.tributacaoRegular;
  if (tr !== null) {
    reducao.pRedAliq = ZERO();
    reducao.pAliqEfet = ZERO();
    tributo.tributoDevido = ZERO();
    tr.aliquotaEfetiva = aliquotaEfetiva;
    tr.tributoDevido = valor;
    return;
  }
  reducao.pAliqEfet = aliquotaEfetiva;
  const dif = tributo.grupoDiferimento;
  if (dif === null) {
    tributo.tributoDevido = valor;
    return;
  }
  const exato = multiplicar(vBC, percentualParaFracao(aliquotaEfetiva));
  const bruto = arredondarValorFiscal(exato) as BigDecimal;
  const vDif = arredondarValorFiscal(multiplicar(exato, percentualParaFracao(dif.pDif))) as BigDecimal;
  dif.vDif = vDif;
  const devido = bruto.subtract(vDif);
  tributo.tributoDevido = devido.signum() < 0 ? ZERO() : devido;
}

function compraGovernamentalConsolidada(cbs: CbsIbsOutput | null, uf: CbsIbsOutput | null, mun: CbsIbsOutput | null): TributacaoCompraGov | null {
  const c = cbs?.compraGovernamental ?? null;
  const u = uf?.compraGovernamental ?? null;
  const m = mun?.compraGovernamental ?? null;
  if (c !== null && u !== null && m !== null) {
    return { pAliqCBS: c.pAliqCBS, vTribCBS: c.vTribCBS, pAliqIBSUF: u.pAliqIBSUF, vTribIBSUF: u.vTribIBSUF, pAliqIBSMun: m.pAliqIBSMun, vTribIBSMun: m.vTribIBSMun };
  }
  if (c !== null || u !== null || m !== null) {
    throw Erros.runtime('Erro ao consolidar valores de compras governamentais. Algum dos tributos não calculou compra governamental.');
  }
  return null;
}

// ---------------------------------------------------------------- IBSCBS group

function grupoTributo(o: CbsIbsOutput | null): GrupoTributo | null {
  return o === null ? null : { aliquota: o.aliquota, gDif: o.grupoDiferimento, gRed: o.grupoReducao, valor: o.tributoDevido };
}

function tributacaoRegular(cbs: CbsIbsOutput | null, uf: CbsIbsOutput | null, mun: CbsIbsOutput | null): TributacaoRegular | null {
  let b: TributacaoRegular | null;
  const novo = (cst: string | null, cClassTrib: string | null): TributacaoRegular => ({
    CSTReg: cst,
    cClassTribReg: cClassTrib,
    pAliqEfetRegIBSUF: null,
    vTribRegIBSUF: null,
    pAliqEfetRegIBSMun: null,
    vTribRegIBSMun: null,
    pAliqEfetRegCBS: null,
    vTribRegCBS: null,
  });
  // Each step returns null when its tax has no regular taxation, discarding what came before.
  const trC = cbs?.tributacaoRegular ?? null;
  if (trC !== null) {
    b = novo(trC.cst, trC.cClassTrib);
    b.pAliqEfetRegCBS = trC.aliquotaEfetiva;
    b.vTribRegCBS = trC.tributoDevido;
  } else b = null;
  const trU = uf?.tributacaoRegular ?? null;
  if (trU !== null) {
    b ??= novo(trU.cst, trU.cClassTrib);
    b.pAliqEfetRegIBSUF = trU.aliquotaEfetiva;
    b.vTribRegIBSUF = trU.tributoDevido;
  } else b = null;
  const trM = mun?.tributacaoRegular ?? null;
  if (trM !== null) {
    b ??= novo(trM.cst, trM.cClassTrib);
    b.pAliqEfetRegIBSMun = trM.aliquotaEfetiva;
    b.vTribRegIBSMun = trM.tributoDevido;
  } else b = null;
  return b;
}

function grupoIbsCbs(
  db: BancoDados,
  cbs: CbsIbsOutput | null,
  uf: CbsIbsOutput | null,
  mun: CbsIbsOutput | null,
  tpEnteGov: number | null,
  data: string,
): GrupoIBSCBS | null {
  if (cbs === null && uf === null && mun === null) return null;
  const vBC = cbs?.baseCalculo ?? uf?.baseCalculo ?? mun?.baseCalculo ?? null;
  const pTransferencia = repo.buscarPercentualTransferenciaCbs(db, data);
  if (pTransferencia === null) throw Erros.runtime('Percentual de transferência de CBS para ente federativo não encontrada.');
  const compraGov = compraGovernamentalConsolidada(cbs, uf, mun);
  const efetiva = compraGov === null ? null : valoresEfetivos(compraGov, tpEnteGov, pTransferencia, data, vBC);
  if (efetiva !== null) {
    trataImpactoCompraGov(cbs, efetiva.pAliqCBS, efetiva.vTribCBS, vBC);
    trataImpactoCompraGov(uf, efetiva.pAliqIBSUF, efetiva.vTribIBSUF, vBC);
    trataImpactoCompraGov(mun, efetiva.pAliqIBSMun, efetiva.vTribIBSMun, vBC);
  }
  const gIBSUF = grupoTributo(uf);
  const gIBSMun = grupoTributo(mun);
  const vIBS = exigir(gIBSUF === null ? ZERO() : gIBSUF.valor, 'vIBSUF').add(exigir(gIBSMun === null ? ZERO() : gIBSMun.valor, 'vIBSMun'));
  const gCBS = grupoTributo(cbs);
  const gTribRegular = tributacaoRegular(cbs, uf, mun);
  if (gTribRegular !== null && compraGov !== null) Object.assign(compraGov, compraGovZerada());
  return { vBC, gIBSUF, gIBSMun, vIBS, gCBS, gTribRegular, gTribCompraGov: compraGov };
}

function monofasia(cbs: CbsIbsOutput | null, uf: CbsIbsOutput | null): Monofasia | null {
  const p = criarMonoPadrao(cbs, uf);
  const re = criarMonoReten(cbs, uf);
  const rt = criarMonoRet(cbs, uf);
  const df = criarMonoDif(cbs, uf);
  if (p === null && re === null && rt === null && df === null) return null;
  const v = (x: BigDecimal | null | undefined) => x ?? ZERO();
  return {
    gMonoPadrao: p,
    gMonoReten: re,
    gMonoRet: rt,
    gMonoDif: df,
    vTotIBSMonoItem: v(p?.vIBSMono).add(v(re?.vIBSMonoReten)).subtract(v(df?.vIBSMonoDif)),
    vTotCBSMonoItem: v(p?.vCBSMono).add(v(re?.vCBSMonoReten)).subtract(v(df?.vCBSMonoDif)),
  };
}

// ---------------------------------------------------------------- item

/**
 * CalculoTributoService.calcular: all taxes of one item.
 * @param db - The official database.
 * @param op - The item and what was resolved for it.
 */
export function calcularTributos(db: BancoDados, op: OperacaoModel): Tributos {
  const { item, data, tratamentoClassificacao: t } = op;
  const tcCalculo = t.temDesoneracao ? (t.cbsIbsDesoneracao as repo.TratamentoClassificacao) : t.cbsIbs;
  let impostoSeletivo: ImpostoSeletivo | null = null;
  if (t.impostoSeletivo !== null) {
    impostoSeletivo = calcularImpostoSeletivo(db, item, t.impostoSeletivo, exigir(t.aliquotaImpostoSeletivo, 'aliquotaImpostoSeletivo'));
    const is = exigir(item.impostoSeletivo, 'impostoSeletivo');
    memoriaImpostoSeletivo(db, t.impostoSeletivo, impostoSeletivo, is.quantidade, is.unidade, data);
  }
  const isCalculado = impostoSeletivo?.vIS ?? ZERO();
  const calc = (id: IdCbsIbs, uf: number | null, mun: number | null) =>
    calcularCbsIbs(db, id, uf, mun, item, t.cbsIbs, isCalculado, t.temDesoneracao, data, op.tpEnteGov, op.pRedutor);
  const cbs = calc(TRIBUTO.CBS, null, null);
  const ibsUF = calc(TRIBUTO.IBS_ESTADUAL, op.codigoUf, null);
  const ibsMun = calc(TRIBUTO.IBS_MUNICIPAL, null, op.codigoMunicipio);
  const memoria = (o: CbsIbsOutput | null) => memoriaCbsIbs(db, tcCalculo, o, item.baseCalculo, item.quantidade, item.unidade, data);
  const memoriaCalculo: MemoriaCalculo = { cbs: memoria(cbs), ibsUF: memoria(ibsUF), ibsMun: memoria(ibsMun) };

  const mono = monofasia(cbs, ibsUF);
  const IBSCBS: IBSCBS = {
    CST: item.cst,
    cClassTrib: item.cClassTrib,
    gIBSCBS: mono === null ? grupoIbsCbs(db, cbs, ibsUF, ibsMun, op.tpEnteGov, data) : null,
    gIBSCBSMono: mono,
    memoriaCalculo,
  };
  return { IS: impostoSeletivo, IBSCBS };
}
