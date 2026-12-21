/**
 * Item checks and the resolution of each item's tax treatment, before the calculation.
 * Ports: src/main/java/br/gov/serpro/rtc/domain/service/ProcessamentoItemService.java,
 * ValidacaoNomenclaturaService.java, NomenclaturaService.java, NcmAplicavelService.java,
 * NbsAplicavelService.java, TipoDfeClassificacaoService.java, SituacaoTributariaService.java,
 * ClassificacaoTributariaService.java, TratamentoClassificacaoService.java,
 * src/main/java/br/gov/serpro/rtc/domain/model/enumeration/SiglasDFeEnum.java,
 * src/main/java/br/gov/serpro/rtc/api/model/input/ItemOperacaoInput.java (ajustarNcm)
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import type { BancoDados } from '../data/db.ts';
import * as repo from '../data/lookups/repositorios.ts';
import { possuiComponentes, validarBaseCalculoComComponentes } from './baseCalculo.ts';
import { calcularTributos, TRIBUTO, type AliquotaImpostoSeletivo, type TratamentoClassificacaoModel } from './calculo.ts';
import type { ItemOperacaoInput, OperacaoInput } from './entrada.ts';
import { valorImpostoSeletivoInformado } from './entrada.ts';
import { Erros } from './erros.ts';
import type { Tributos } from './saida.ts';

const ANO_ALIQUOTAS_NOMINAIS = 2027;
const CBS_IBS = 'CBS e IBS';

const vazio = (s: string | null): boolean => s === null || s.trim() === '';
const preenchido = (s: string | null): s is string => s !== null && s.trim() !== '';
const tamanho = (s: string | null): number => (s === null ? 0 : s.length);
const ano = (data: string): number => Number.parseInt(data.slice(0, 4), 10);

// ---------------------------------------------------------------- SiglasDFeEnum

const SIGLAS_DFE = [
  'NFEABI', 'NFE', 'NFCE', 'CTE', 'CTEOS', 'CTESIMPLIFICADO', 'BPE', 'BPETA', 'BPETM', 'NF3E',
  'NFSE', 'NFSEVIA', 'NFCOM', 'DERE', 'DIR', 'DUIMP', 'NFAG', 'NFGAS',
] as const;
type SiglaDfe = (typeof SIGLAS_DFE)[number];

/** SiglasDFeEnum.normalizarSigla */
export function normalizarSigla(sigla: string | null): string {
  return sigla === null ? '' : sigla.toUpperCase().replace(/[\s\-_]/g, '');
}

function siglaPorNormalizada(sigla: string | null): SiglaDfe {
  const n = normalizarSigla(sigla);
  const encontrada = SIGLAS_DFE.find((s) => s === n);
  if (encontrada === undefined) throw Erros.siglaDfeNaoEncontrada(sigla);
  return encontrada;
}

const NCM_APLICAVEL = new Set(['NFSE', 'NFE', 'NFCE']);
const NBS_APLICAVEL = new Set(['NFSE']);
const IS_APLICAVEL = new Set(['NFE', 'NFCE']);
const SIGLA_EXIBIDA: Record<SiglaDfe, string> = {
  NFEABI: 'NFe ABI', NFE: 'NFe', NFCE: 'NFCe', CTE: 'CTe', CTEOS: 'CTe OS', CTESIMPLIFICADO: 'CT-e Simplificado',
  BPE: 'BPe', BPETA: 'BPe TA', BPETM: 'BPe TM', NF3E: 'NF3e', NFSE: 'NFSe', NFSEVIA: 'NFSe Via', NFCOM: 'NFCom',
  DERE: 'DERE', DIR: 'DIR', DUIMP: 'Duimp', NFAG: 'NFAg', NFGAS: 'NFGas',
};

// ---------------------------------------------------------------- small services

/** SituacaoTributariaService.validarCst */
function validarCst(db: BancoDados, cst: string | null, idTributo: number, data: string): void {
  if (!repo.existeCst(db, cst, idTributo, data)) {
    throw Erros.situacaoTributariaNaoEncontrada(cst, idTributo === TRIBUTO.IS ? 'Imposto Seletivo' : CBS_IBS, data);
  }
}

/** ClassificacaoTributariaService.buscarClassificacaoTributariaCbsIbs / ...ImpostoSeletivo */
function buscarClassificacao(db: BancoDados, codigo: string | null, idTributo: number, data: string): repo.ClassificacaoTributaria {
  const c = repo.buscarClassificacaoTributaria(db, codigo, idTributo, data);
  if (c === null) throw Erros.classificacaoTributariaNaoEncontrada(codigo, idTributo === TRIBUTO.IS ? 'Imposto Seletivo' : CBS_IBS, data);
  return c;
}

/** TratamentoClassificacaoService.buscarTratamentoClassificacao */
function buscarTratamentoClassificacao(db: BancoDados, idClassificacao: number, data: string): repo.TratamentoClassificacao {
  const t = repo.buscarTratamentoClassificacao(db, idClassificacao, data);
  if (t === null) throw Erros.tratamentoClassificacaoNaoEncontrado(idClassificacao, data);
  return t;
}

/** TipoDfeClassificacaoService.validarVinculo */
function validarVinculoTipoDfe(db: BancoDados, tipoDfe: repo.TipoDfe | null, c: repo.ClassificacaoTributaria, data: string): void {
  if (tipoDfe === null) return;
  const vinculado = repo.buscarTiposDfeDaClassificacao(db, c.id, data).some((t) => t.idTipoDfe === tipoDfe.id);
  if (!vinculado) throw Erros.classificacaoTributariaNaoVinculadaTipoDfe(c.codigo, tipoDfe.tipo, CBS_IBS);
}

// ---------------------------------------------------------------- NCM / NBS against the annexes

type Nomenclatura = 'NCM' | 'NBS';
const COMPLETO: Record<Nomenclatura, number> = { NCM: 8, NBS: 9 };

function criticar(db: BancoDados, tipo: Nomenclatura, codigo: string, idCl: number, cClassTrib: string, data: string, tributos: string, tem: boolean): void {
  if (!tem) return;
  const naoVinculada = () => (tipo === 'NCM' ? Erros.ncmNaoVinculada(codigo, cClassTrib, tributos) : Erros.nbsNaoVinculada(codigo, cClassTrib, tributos));
  if (!repo.temCodigoAplicavel(db, tipo, codigo, idCl, data)) throw naoVinculada();
  if (repo.temExcecaoAplicavel(db, tipo, codigo, idCl, data) && !repo.temAplicavelSemExcecao(db, tipo, codigo, idCl, data)) throw naoVinculada();
}

/** NcmAplicavelService.validarNcmAplicavel / NbsAplicavelService.validarNbsAplicavel */
function validarAplicavel(db: BancoDados, tipo: Nomenclatura, codigo: string | null, idCl: number, cClassTrib: string, data: string, tributos: string): void {
  const completo = tamanho(codigo) === COMPLETO[tipo];
  const tem = repo.temAplicavel(db, tipo, idCl, data);
  if (tem && !completo) throw tipo === 'NCM' ? Erros.ncmCompletoNaoInformado() : Erros.nbsCompletoNaoInformado();
  if (completo) criticar(db, tipo, codigo as string, idCl, cClassTrib, data, tributos, tem);
}

/** NcmAplicavelService.criticarNcmContraAnexo / NbsAplicavelService.criticarNbsContraAnexo */
function criticarContraAnexo(db: BancoDados, tipo: Nomenclatura, codigo: string, idCl: number, cClassTrib: string, data: string, tributos: string): void {
  criticar(db, tipo, codigo, idCl, cClassTrib, data, tributos, repo.temAplicavel(db, tipo, idCl, data));
}

type ResultadoNomenclatura = 'NCM' | 'NBS' | 'EXCECAO_NCM' | 'EXCECAO_NBS' | 'MISTO' | 'SEM';
const CLASSIFICACOES_EXCECAO = new Set(['200038', '515001']);

/** NomenclaturaService.determinarNomenclatura */
function determinarNomenclatura(db: BancoDados, sigla: SiglaDfe, cClassTrib: string, data: string): ResultadoNomenclatura {
  const c = buscarClassificacao(db, cClassTrib, TRIBUTO.CBS, data);
  const compativel = repo.buscarTiposDfeDaClassificacao(db, c.id, data).some((t) => normalizarSigla(t.sigla) === sigla);
  if (!compativel) return 'SEM';
  const ncm = repo.temAplicavel(db, 'NCM', c.id, data);
  const nbs = repo.temAplicavel(db, 'NBS', c.id, data);
  if (CLASSIFICACOES_EXCECAO.has(cClassTrib)) {
    if (sigla === 'NFE' || sigla === 'NFCE') return 'EXCECAO_NCM';
    return sigla === 'NFSE' ? 'EXCECAO_NBS' : 'SEM';
  }
  if (NCM_APLICAVEL.has(sigla) && !NBS_APLICAVEL.has(sigla)) return ncm ? 'NCM' : 'SEM';
  if (NBS_APLICAVEL.has(sigla)) {
    if (ncm && nbs) return 'MISTO';
    if (ncm) return 'NCM';
    return nbs ? 'NBS' : 'SEM';
  }
  return 'SEM';
}

/** ValidacaoNomenclaturaService.validar in PERMISSIVO mode (the only one regime-geral uses). */
function validarNomenclatura(db: BancoDados, sigla: SiglaDfe, idCl: number, codigo: string, ncm: string | null, nbs: string | null, data: string, tributos: string): void {
  const exibida = SIGLA_EXIBIDA[sigla];
  switch (determinarNomenclatura(db, sigla, codigo, data)) {
    case 'NCM':
    case 'EXCECAO_NCM':
      if (preenchido(nbs)) throw Erros.nomenclaturaIncompativelTipoDfe('NBS', codigo, exibida);
      if (tamanho(ncm) !== 8) throw Erros.ncmCompletoNaoInformado();
      criticarContraAnexo(db, 'NCM', ncm as string, idCl, codigo, data, tributos);
      return;
    case 'NBS':
    case 'EXCECAO_NBS':
      if (preenchido(ncm)) throw Erros.nomenclaturaIncompativelTipoDfe('NCM', codigo, exibida);
      if (tamanho(nbs) !== 9) throw Erros.nbsCompletoNaoInformado();
      criticarContraAnexo(db, 'NBS', nbs as string, idCl, codigo, data, tributos);
      return;
    case 'MISTO':
      if (preenchido(ncm)) {
        if (tamanho(ncm) !== 8) throw Erros.ncmCompletoNaoInformado();
        criticarContraAnexo(db, 'NCM', ncm, idCl, codigo, data, tributos);
      } else if (preenchido(nbs)) {
        if (tamanho(nbs) !== 9) throw Erros.nbsCompletoNaoInformado();
        criticarContraAnexo(db, 'NBS', nbs, idCl, codigo, data, tributos);
      } else {
        throw Erros.nomenclaturaObrigatoriaNaoInformada(codigo, exibida);
      }
      return;
    case 'SEM': {
      const comNcm = preenchido(ncm);
      const comNbs = preenchido(nbs);
      if (!comNcm && !comNbs) return;
      if (sigla === 'NFE' || sigla === 'NFCE' || sigla === 'NFSE') {
        if (sigla === 'NFSE') {
          if (comNcm) throw Erros.nomenclaturaIncompativelTipoDfe('NCM', codigo, exibida);
        } else if (comNbs) {
          throw Erros.nomenclaturaIncompativelTipoDfe('NBS', codigo, exibida);
        }
        return;
      }
      if (comNcm) validarAplicavel(db, 'NCM', ncm, idCl, codigo, data, tributos);
      else validarAplicavel(db, 'NBS', nbs, idCl, codigo, data, tributos);
    }
  }
}

// ---------------------------------------------------------------- ProcessamentoItemService

function validarBaseCalculoLegado(item: ItemOperacaoInput): void {
  const is = item.impostoSeletivo;
  const bc = item.baseCalculo;
  if (is === null) {
    if (bc === null) throw Erros.baseCalculoNaoInformada();
    return;
  }
  const bcIs = is.baseCalculo;
  if (bcIs === null) {
    throw Erros.erroGenericoValidacao('A base de cálculo do Imposto Seletivo deve ser informada quando o grupo de Imposto Seletivo é informado');
  }
  if (bc === null) {
    item.baseCalculo = bcIs.add(valorImpostoSeletivoInformado(is));
    return;
  }
  if (is.impostoInformado !== null) {
    if (bc.compareTo(bcIs.add(is.impostoInformado)) !== 0) throw Erros.baseCalculoInconsistente(bc, bcIs, is.impostoInformado);
  } else if (bc.compareTo(bcIs) < 0) {
    throw Erros.baseCalculoMenorBaseCalculoImpostoSeletivo(bc, bcIs);
  }
}

function validarNcmNbs(db: BancoDados, ncm: string | null, nbs: string | null, data: string): void {
  if (!vazio(ncm) && !vazio(nbs)) throw Erros.ncmNbsSimultaneas();
  if (!vazio(ncm) && !repo.existeNcm(db, ncm, data)) throw Erros.ncmNaoEncontrada(ncm, data);
  if (!vazio(nbs) && !repo.existeNbs(db, nbs, data)) throw Erros.nbsNaoEncontrada(nbs, data);
}

function validarAliquotasNominais(db: BancoDados, item: ItemOperacaoInput, data: string): void {
  const an = item.aliquotasNominais;
  if (ano(data) < ANO_ALIQUOTAS_NOMINAIS) {
    const is = an?.impostoSeletivo ?? null;
    const informou = an !== null && (an.cbs !== null || an.ibsEstadual !== null || an.ibsMunicipal !== null || (is !== null && (is.adValorem !== null || is.adRem !== null)));
    if (informou) throw Erros.aliquotasNominaisInformadasIndevidamente();
    return;
  }
  const situacao = repo.consultarSituacaoTributariaPorCodigo(db, item.cst, TRIBUTO.CBS, data);
  if (situacao?.inGrupoIbsCbs !== true) return;
  if (an === null || an.cbs === null || an.ibsEstadual === null || an.ibsMunicipal === null) throw Erros.aliquotasNominaisNaoInformadas();
}

function existeIncidenciaImpostoSeletivo(db: BancoDados, ncm: string | null, nbs: string | null, data: string): boolean {
  if (preenchido(ncm) && ncm.length === 8) {
    return repo.existeNcmAdValorem(db, ncm, TRIBUTO.IS, data) || repo.buscarAliquotaAdRemProduto(db, ncm, TRIBUTO.IS, data) !== null;
  }
  if (preenchido(nbs) && nbs.length === 9) return repo.existeNbsAdValorem(db, nbs, TRIBUTO.IS, data);
  return false;
}

function analisarAliquotaImpostoSeletivo(db: BancoDados, item: ItemOperacaoInput, data: string): AliquotaImpostoSeletivo | null {
  const { ncm, nbs } = item;
  const informadas = item.impostoSeletivo === null ? null : (item.aliquotasNominais?.impostoSeletivo ?? null);
  if (informadas?.adRem != null && vazio(item.impostoSeletivo?.unidade ?? null)) {
    throw Erros.erroGenericoValidacao('A unidade de medida do Imposto Seletivo deve ser informada quando a alíquota ad rem é informada pelo usuário');
  }
  let adValorem = informadas?.adValorem ?? null;
  let adRem = informadas?.adRem ?? null;
  let unidade = adRem !== null ? (item.impostoSeletivo?.unidade ?? null) : null;
  if (preenchido(ncm) && ncm.length === 8) {
    adValorem ??= repo.buscarAliquotaAdValoremProduto(db, ncm, TRIBUTO.IS, data);
    if (adRem === null) {
      const banco = repo.buscarAliquotaAdRemProduto(db, ncm, TRIBUTO.IS, data);
      if (banco !== null) {
        adRem = banco.valor;
        unidade = banco.unidadeMedida;
      }
    }
  } else if (preenchido(nbs) && nbs.length === 9 && adValorem === null) {
    try {
      adValorem = repo.buscarAliquotaAdValoremServico(db, nbs, TRIBUTO.IS, null, data);
    } catch (e) {
      if (e instanceof repo.ResultadoNaoUnicoError) throw Erros.erroGenericoValidacao('Consulta retornou múltiplos valores quando apenas um era esperado.');
      throw e;
    }
  }
  return adValorem !== null || adRem !== null ? { aliquotaAdValorem: adValorem, aliquotaAdRem: adRem, unidadeMedida: unidade } : null;
}

function validarQuantidadeEUnidade(item: ItemOperacaoInput, aliquota: AliquotaImpostoSeletivo): void {
  const is = item.impostoSeletivo;
  if (aliquota.aliquotaAdRem !== null && is !== null) {
    if (is.quantidade === null) throw Erros.erroGenericoValidacao('A quantidade do Imposto Seletivo deve ser informada para alíquota ad rem');
    if (is.quantidade.signum() <= 0) throw Erros.erroGenericoValidacao('A quantidade do Imposto Seletivo deve ser maior do que zero para alíquota ad rem');
    if (is.unidade === null) throw Erros.erroGenericoValidacao('A unidade de medida do Imposto Seletivo deve ser informada para alíquota ad rem');
  }
  if (item.quantidade !== null && item.quantidade.signum() <= 0) throw Erros.erroGenericoValidacao('A quantidade do item deve ser maior do que zero');
}

function validarClassificacaoCbsIbs(c: repo.ClassificacaoTributaria, cst: string | null, ncm: string | null, nbs: string | null): void {
  if (vazio(ncm) && vazio(nbs)) return;
  if (c.cst !== cst) throw Erros.classificacaoTributariaNaoVinculadaSituacaoTributaria(c.codigo, cst, CBS_IBS);
}

function nomenclaturaItem(ncm: string | null, nbs: string | null): [string, string | null] {
  return preenchido(ncm) ? ['NCM', ncm] : ['NBS', nbs];
}

function obterTratamentoClassificacao(db: BancoDados, item: ItemOperacaoInput, data: string, tipoDfe: repo.TipoDfe | null): TratamentoClassificacaoModel {
  const { ncm, nbs } = item;
  let classificacao = buscarClassificacao(db, item.cClassTrib, TRIBUTO.CBS, data);
  validarClassificacaoCbsIbs(classificacao, item.cst, ncm, nbs);
  validarVinculoTipoDfe(db, tipoDfe, classificacao, data);
  let tcCbsIbs = buscarTratamentoClassificacao(db, classificacao.id, data);
  let tcDesoneracao: repo.TratamentoClassificacao | null = null;
  let temDesoneracao = false;
  if (tcCbsIbs.inExigeGrupoDesoneracao) {
    const tr = item.tributacaoRegular;
    if (tr === null) throw Erros.tributacaoRegularNaoInformada(item.cClassTrib, item.cst);
    tcDesoneracao = tcCbsIbs;
    classificacao = buscarClassificacao(db, tr.cClassTrib, TRIBUTO.CBS, data);
    validarClassificacaoCbsIbs(classificacao, tr.cst, ncm, nbs);
    validarVinculoTipoDfe(db, tipoDfe, classificacao, data);
    tcCbsIbs = buscarTratamentoClassificacao(db, classificacao.id, data);
    if (tcCbsIbs.inIncompativelComSuspensao) throw Erros.incompatibilidadeSuspensao(tr.cClassTrib, tr.cst);
    temDesoneracao = true;
  } else if (item.tributacaoRegular !== null && tipoDfe !== null) {
    validarVinculoTipoDfe(db, tipoDfe, buscarClassificacao(db, item.tributacaoRegular.cClassTrib, TRIBUTO.CBS, data), data);
  }

  if (tipoDfe !== null) {
    validarNomenclatura(db, siglaPorNormalizada(tipoDfe.sigla), classificacao.id, classificacao.codigo, ncm, nbs, data, CBS_IBS);
  } else {
    if (vazio(ncm) && vazio(nbs)) {
      validarAplicavel(db, 'NCM', ncm, classificacao.id, classificacao.codigo, data, CBS_IBS);
      validarAplicavel(db, 'NBS', nbs, classificacao.id, classificacao.codigo, data, CBS_IBS);
    }
    if (!vazio(ncm) && vazio(nbs)) validarAplicavel(db, 'NCM', ncm, classificacao.id, classificacao.codigo, data, CBS_IBS);
    if (!vazio(nbs) && vazio(ncm)) validarAplicavel(db, 'NBS', nbs, classificacao.id, classificacao.codigo, data, CBS_IBS);
  }

  let classificacaoIs: repo.ClassificacaoTributaria | null = null;
  if (item.impostoSeletivo !== null) {
    validarCst(db, item.impostoSeletivo.cst, TRIBUTO.IS, data);
    classificacaoIs = buscarClassificacao(db, item.impostoSeletivo.cClassTrib, TRIBUTO.IS, data);
    if (classificacaoIs.cst !== item.impostoSeletivo.cst) {
      throw Erros.classificacaoTributariaNaoVinculadaSituacaoTributaria(classificacaoIs.codigo, item.impostoSeletivo.cst, 'Imposto Seletivo');
    }
  }
  const aliquotaIs = analisarAliquotaImpostoSeletivo(db, item, data);
  if (tipoDfe !== null && !IS_APLICAVEL.has(normalizarSigla(tipoDfe.sigla)) && aliquotaIs !== null) {
    const [tipo, codigo] = nomenclaturaItem(ncm, nbs);
    throw Erros.impostoSeletivoNaoAdmitidoTipoDfe(tipoDfe.tipo, tipo, codigo);
  }
  if (aliquotaIs === null && ano(data) >= ANO_ALIQUOTAS_NOMINAIS && existeIncidenciaImpostoSeletivo(db, ncm, nbs, data)) {
    const [tipo, codigo] = nomenclaturaItem(ncm, nbs);
    if (item.impostoSeletivo === null) throw Erros.impostoSeletivoNaoInformado(tipo, codigo, data);
    throw Erros.aliquotaImpostoSeletivoNaoInformada(tipo, codigo, data);
  }
  let tcIs: repo.TratamentoClassificacao | null = null;
  if (aliquotaIs !== null) {
    if (item.impostoSeletivo === null) {
      const [tipo, codigo] = nomenclaturaItem(ncm, nbs);
      throw Erros.impostoSeletivoNaoInformado(tipo, codigo, data);
    }
    validarQuantidadeEUnidade(item, aliquotaIs);
    tcIs = buscarTratamentoClassificacao(db, (classificacaoIs as repo.ClassificacaoTributaria).id, data);
  }
  return { cbsIbs: tcCbsIbs, impostoSeletivo: tcIs, cbsIbsDesoneracao: tcDesoneracao, aliquotaImpostoSeletivo: aliquotaIs, temDesoneracao };
}

/** RedutorCompraGovernamentalService.buscarValorRedutor */
export function buscarValorRedutor(db: BancoDados, tpEnteGov: number | null, data: string): BigDecimal {
  if (tpEnteGov === null) return Big(0);
  const v = repo.buscarValorRedutorCompraGov(db, data);
  if (v === null) throw Erros.runtime('Redutor de compra governamental não encontrada.');
  return v;
}

/**
 * ProcessamentoItemService.processarItem: defaults, checks and calculation of one item.
 * Mutates the item as upstream does (quantity, unit, NCM, base).
 * @param db - The official database.
 * @param op - The operation (UF already resolved).
 * @param item - The item.
 * @param data - Tax event date, `YYYY-MM-DD`.
 * @param tipoDfe - Document type, or null when `tpDoc` was not sent.
 */
export function processarItem(db: BancoDados, op: OperacaoInput, item: ItemOperacaoInput, data: string, tipoDfe: repo.TipoDfe | null): Tributos {
  item.quantidade ??= Big(1);
  item.unidade ??= 'UN';
  if (tipoDfe?.permiteNcmZero === true && (item.ncm === '00' || item.ncm === '00000000')) item.ncm = null;
  const componentes = item.gComponentesBC;
  if (possuiComponentes(componentes)) validarBaseCalculoComComponentes(item, componentes, ano(data), op.tpDoc);
  else validarBaseCalculoLegado(item);
  validarNcmNbs(db, item.ncm, item.nbs, data);
  validarCst(db, item.cst, TRIBUTO.CBS, data);
  validarAliquotasNominais(db, item, data);
  const tratamento = obterTratamentoClassificacao(db, item, data, tipoDfe);
  const codigoUf = repo.consultarUfPorSigla(db, op.uf);
  if (codigoUf === null) throw Erros.ufNaoEncontrada(op.uf);
  const tpEnteGov = op.gCompraGov === null ? null : op.gCompraGov.tpEnteGov;
  return calcularTributos(db, {
    data,
    codigoMunicipio: op.municipio as number,
    codigoUf,
    tpEnteGov,
    pRedutor: buscarValorRedutor(db, tpEnteGov, data),
    item,
    tratamentoClassificacao: tratamento,
  });
}
