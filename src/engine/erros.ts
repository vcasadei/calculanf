/**
 * Error types of the official calculator and their HTTP problem bodies.
 * Ports: src/main/java/br/gov/serpro/rtc/domain/service/exception/*.java,
 * src/main/java/br/gov/serpro/rtc/api/exceptionhandler/ApiExceptionHandler.java,
 * src/main/java/br/gov/serpro/rtc/api/exceptionhandler/enumeration/ProblemType.java
 */

/** How the official API answers an error class: the handler it falls into. */
export type CategoriaErro = 'validacao' | 'campoInvalido' | 'naoEncontrado' | 'estrutura' | 'interno';

const STATUS: Record<CategoriaErro, number> = {
  validacao: 422,
  campoInvalido: 400,
  naoEncontrado: 404,
  estrutura: 400,
  interno: 500,
};

/** ProblemType entries: Java exception simple name to [title, path]. */
const TIPOS_PROBLEMA: Record<string, readonly [string, string]> = {
  CampoInvalidoException: ['Campo inválido', 'campo-invalido'],
  NcmNbsSimultaneasException: ['NCM e NBS informadas simultaneamente', 'ncm-nbs-simultaneas'],
  NcmNaoEncontradaException: ['NCM não encontrada', 'ncm-nao-encontrada'],
  NbsNaoEncontradaException: ['NBS não encontrada', 'nbs-nao-encontrada'],
  SituacaoTributariaNaoEncontradaException: ['Situação tributária não encontrada', 'situacao-tributaria-nao-encontrada'],
  ClassificacaoTributariaNaoEncontradaException: ['Classificação tributária não encontrada', 'classificacao-tributaria-nao-encontrada'],
  ClassificacaoTributariaNaoVinculadaSituacaoTributariaException: ['Classificação tributária não vinculada à situação tributária', 'classificacao-tributaria-nao-vinculada-situacao-tributaria'],
  NomenclaturaException: ['Erro de nomenclatura', 'erro-nomenclatura'],
  TratamentoClassificacaoNaoEncontradoException: ['Tratamento de classificação não encontrado', 'tratamento-classificacao-nao-encontrado'],
  TributacaoRegularNaoInformadaException: ['Grupo de tributação regular não informado', 'grupo-tributacao-regular-nao-informado'],
  IncompatibilidadeSuspensaoException: ['Incompatibilidade com suspensão', 'incompatibilidade-suspensao'],
  NcmNaoVinculadaException: ['NCM não vinculada', 'ncm-nao-vinculada'],
  NbsNaoVinculadaException: ['NBS não vinculada', 'nbs-nao-vinculada'],
  ImpostoSeletivoNaoInformadoException: ['Dados do Imposto Seletivo não informados', 'dados-imposto-seletivo-nao-informados'],
  ImpostoSeletivoInformadoIndevidamenteException: ['Dados do Imposto Seletivo informados indevidamente', 'dados-imposto-seletivo-informados-indevidamente'],
  NcmCompletoNaoInformadoException: ['NCM completo não informado', 'ncm-completo-nao-informado'],
  NbsCompletoNaoInformadoException: ['NBS completo não informado', 'nbs-completo-nao-informado'],
  MunicipioNaoPertencenteException: ['Município não pertencente à UF', 'municipio-nao-pertencente-uf'],
  MunicipioNaoEncontradoException: ['Município não encontrado', 'municipio-nao-encontrado'],
  UfNaoEncontradaException: ['UF não encontrada', 'uf-nao-encontrada'],
  DataFatoGeradorNaoInformadaException: ['Data do fato gerador não informada', 'fato-gerador-nao-informada'],
  TributacaoRegularInformadaIndevidamenteException: ['Grupo de tributação regular informado indevidamente', 'grupo-tributacao-regular-informado-indevidamente'],
  ErroGenericoValidacaoException: ['Erro genérico de validação', 'erro-generico-validacao'],
  BaseCalculoNaoInformadaException: ['Base de cálculo não informada', 'base-calculo-nao-informada'],
  BaseCalculoInconsistenteException: ['Base de cálculo inconsistente', 'base-calculo-inconsistente'],
  BaseCalculoMenorBaseCalculoImpostoSeletivoException: ['Base de cálculo menor que a base de cálculo do Imposto Seletivo', 'base-calculo-menor-base-calculo-imposto-seletivo'],
  TipoDfeNaoEncontradoException: ['Tipo de documento fiscal não encontrado', 'tipo-documento-fiscal-nao-encontrado'],
  ClassificacaoTributariaNaoVinculadaTipoDfeException: ['Classificação tributária não vinculada ao tipo de documento', 'classificacao-tributaria-nao-vinculada-tipo-documento'],
  NomenclaturaIncompativelTipoDfeException: ['Nomenclatura incompatível com o tipo de documento', 'nomenclatura-incompativel-tipo-documento'],
  NomenclaturaNaoPermitidaTipoDfeException: ['Nomenclatura não permitida para o tipo de documento', 'nomenclatura-nao-permitida-tipo-documento'],
  ImpostoSeletivoNaoAdmitidoTipoDfeException: ['Imposto Seletivo não admitido pelo tipo de documento', 'imposto-seletivo-nao-admitido-tipo-documento'],
  NomenclaturaObrigatoriaNaoInformadaException: ['Nomenclatura obrigatória não informada', 'nomenclatura-obrigatoria-nao-informada'],
  BaseCalculoComponentesInconsistenteException: ['Base de cálculo inconsistente', 'base-calculo-inconsistente'],
  AliquotaImpostoSeletivoNaoInformadaException: ['Alíquota do Imposto Seletivo não informada', 'aliquota-imposto-seletivo-nao-informada'],
  AliquotasNominaisInformadasIndevidamenteException: ['Alíquotas nominais informadas indevidamente', 'aliquotas-nominais-informadas-indevidamente'],
  AliquotasNominaisNaoInformadasException: ['Alíquotas nominais não informadas', 'aliquotas-nominais-nao-informadas'],
  TipoDfeNaoTratadoException: ['Tipo de documento fiscal não tratado', 'tipo-dfe-nao-tratado'],
  AliquotaNaoEncontradaException: ['Alíquota não encontrada', 'aliquota-nao-encontrada'],
  AliquotaPadraoNaoEncontradaException: ['Alíquota padrão não encontrada', 'aliquota-padrao-nao-encontrada'],
  AliquotaReferenciaNaoEncontradaException: ['Alíquota de referência não encontrada', 'aliquota-referencia-nao-encontrada'],
  AliquotaAdRemNaoEncontradaException: ['Alíquota ad rem não encontrada', 'aliquota-ad-rem-nao-encontrada'],
  AliquotaNegativaException: ['Alíquota negativa', 'aliquota-negativa'],
  TipoAliquotaDesconhecidoException: ['Tipo de alíquota desconhecido', 'tipo-aliquota-desconhecido'],
  ErroFaltaImplementacaoException: ['Classificação tributária em desenvolvimento', 'erro-falta-implementacao'],
  ErroAvaliadorExpressaoAritmeticaException: ['Erro no avaliador de expressão aritmética', 'erro-avaliador-expressao'],
  TratamentoTributarioNaoEncontradoException: ['Tratamento tributário não encontrado', 'tratamento-tributario-nao-encontrado'],
  PercentualReducaoNaoEncontradoException: ['Percentual de redução não encontrado', 'percentual-reducao-nao-encontrado'],
  FundamentacaoClassificacaoNaoEncontradaException: ['Fundamentação não encontrada', 'fundamentacao-nao-encontrada'],
  TributoSituacaoTributariaNaoEncontradoException: ['Tributo/situação tributária não encontrado', 'tributo-situacao-tributaria-nao-encontrado'],
  ErroInternoSistemaException: ['Erro interno do sistema', 'erro-interno-de-sistema'],
  FormaAplicacaoNaoDefinidaException: ['Forma de Aplicação de Percentual não definida', 'forma-aplicacao-percentual-nao-definida'],
  ErroXmlException: ['Erro de validação de XML', 'erro-xml'],
  NegocioException: ['Violação de regra de negócio', 'erro-negocio'],
  MethodArgumentTypeMismatchException: ['Tipo de argumento inválido', 'tipo-argumento-invalido'],
  SiglaDFeNaoEncontradaException: ['Sigla DFe não reconhecida', 'sigla-dfe-nao-reconhecida'],
  PlataformaDownloadNaoEncontradaException: ['Plataforma de download não encontrada', 'plataforma-download-nao-encontrada'],
};
const ERRO_SISTEMA = ['Erro de sistema não previsto', 'erro-de-sistema-nao-previsto'] as const;

/** Base URL upstream puts in the problem `type` (HttpUtils.getBaseURL() without a request host). */
export const URL_BASE_ERROS = 'http://localhost/errors/';
/** Path upstream reports as the problem `instance`. */
export const INSTANCIA = '/api/calculadora/regime-geral';

/** An error raised by the calculation, named after the upstream exception class. */
export class ErroCalculadora extends Error {
  /** Simple name of the upstream exception class, e.g. `UfNaoEncontradaException`. */
  readonly classe: string;
  readonly categoria: CategoriaErro;
  constructor(classe: string, categoria: CategoriaErro, mensagem: string) {
    super(mensagem);
    this.name = 'ErroCalculadora';
    this.classe = classe;
    this.categoria = categoria;
  }
}

/** Formats a moment as Java's `Instant.toString`: no fraction for whole seconds, else milliseconds. */
export function instanteJava(agora: Date): string {
  const iso = agora.toISOString();
  return iso.endsWith('.000Z') ? `${iso.slice(0, -5)}Z` : iso;
}

/** A Spring ProblemDetail body, without the `timestamp` (added by {@link corpoProblema}). */
export interface Problema {
  status: number;
  type: string;
  title: string;
  detail: string;
}

/**
 * Builds the problem for an error as ApiExceptionHandler does: the type and title come from
 * the exact exception class, the status from the handler that catches it.
 * @param classe - Upstream exception simple name.
 * @param status - HTTP status.
 * @param detalhe - Exception message.
 * @param titulo - Title that replaces the ProblemType title (bean validation uses "Campos inválidos.").
 */
export function problema(classe: string, status: number, detalhe: string, titulo?: string): Problema {
  const [tituloTipo, caminho] = TIPOS_PROBLEMA[classe] ?? ERRO_SISTEMA;
  return { status, type: URL_BASE_ERROS + caminho, title: titulo ?? tituloTipo, detail: detalhe };
}

/** Problem for an {@link ErroCalculadora}. */
export function problemaDeErro(erro: ErroCalculadora): Problema {
  return problema(erro.classe, STATUS[erro.categoria], erro.message);
}

/**
 * Serializes a problem as Spring does (alphabetical keys; `timestamp` last).
 * @param p - The problem.
 * @param agora - Timestamp to report.
 */
export function corpoProblema(p: Problema, agora: Date): Record<string, unknown> {
  return {
    detail: p.detail,
    instance: INSTANCIA,
    status: p.status,
    title: p.title,
    type: p.type,
    timestamp: instanteJava(agora),
  };
}

/** Formats a value as Java's String.format `%s` does for the types used in messages. */
export function js(v: { toString(): string } | null | undefined): string {
  return v === null || v === undefined ? 'null' : v.toString();
}

const validacao = (classe: string, m: string) => new ErroCalculadora(classe, 'validacao', m);
const naoEncontrado = (classe: string, m: string) => new ErroCalculadora(classe, 'naoEncontrado', m);
type Txt = { toString(): string } | null | undefined;

/** Factories mirroring the upstream exception constructors and messages. */
export const Erros = {
  aliquotaImpostoSeletivoNaoInformada: (tipo: string, codigo: Txt, data: string) =>
    validacao('AliquotaImpostoSeletivoNaoInformadaException', `A alíquota do Imposto Seletivo deve ser informada em aliquotasNominais.impostoSeletivo para ${tipo} ${js(codigo)} e data ${data}, pois ainda não foi definida em lei`),
  aliquotaNaoEncontrada: (idTributo: Txt, uf: Txt, municipio: Txt, data: string) =>
    naoEncontrado('AliquotaNaoEncontradaException', `Alíquota de referencia ou padrão não encontrada para o tributo com id ${js(idTributo)}, UF ${js(uf)}, município ${js(municipio)} e data ${data}`),
  aliquotaReferenciaNaoEncontrada: (idTributo: Txt, data: string) =>
    naoEncontrado('AliquotaReferenciaNaoEncontradaException', `Alíquota de referência não encontrada para o tributo com id ${js(idTributo)} e data ${data}`),
  aliquotaReferenciaNaoEncontradaSemDados: () =>
    naoEncontrado('AliquotaReferenciaNaoEncontradaException', 'Alíquota de referência não encontrada'),
  aliquotaPadraoNaoEncontrada: () => naoEncontrado('AliquotaPadraoNaoEncontradaException', 'Alíquota padrão não encontrada'),
  aliquotaNegativa: (tipo: 'referencia' | 'padrao' | 'aplicavel') =>
    validacao(
      'AliquotaNegativaException',
      { referencia: 'Alíquota de referência não pode ter valor negativo', padrao: 'Alíquota padrão não pode ter valor negativo', aplicavel: 'Alíquota aplicável resultante não pode ter valor negativo' }[tipo],
    ),
  formaAplicacaoNaoDefinida: () =>
    new ErroCalculadora('FormaAplicacaoNaoDefinidaException', 'interno', 'Forma de aplicação da alíquota própria não definida'),
  formaAplicacaoNaoTratada: () =>
    new ErroCalculadora('FormaAplicacaoNaoTratadaException', 'interno', 'Forma de aplicação da alíquota própria não tratada'),
  aliquotasNominaisInformadasIndevidamente: () =>
    validacao('AliquotasNominaisInformadasIndevidamenteException', 'As alíquotas nominais não podem ser informadas para operações com fato gerador anterior a 01/01/2027, pois a calculadora resolve as alíquotas vigentes'),
  aliquotasNominaisNaoInformadas: () =>
    validacao('AliquotasNominaisNaoInformadasException', 'As alíquotas nominais (os três campos cbs, ibsEstadual e ibsMunicipal) devem ser informadas para operações com fato gerador a partir de 01/01/2027'),
  baseCalculoInconsistente: (bc: Txt, bcIs: Txt, isInformado: Txt) =>
    validacao('BaseCalculoInconsistenteException', `A base de cálculo de CBS e IBS informada ${js(bc)} difere da soma da base de cálculo do Imposto Seletivo ${js(bcIs)} com o Imposto Seletivo informado ${js(isInformado)}`),
  baseCalculoMenorBaseCalculoImpostoSeletivo: (bc: Txt, bcIs: Txt) =>
    validacao('BaseCalculoMenorBaseCalculoImpostoSeletivoException', `A base de cálculo de CBS e IBS informada ${js(bc)} é menor que a base de cálculo do Imposto Seletivo ${js(bcIs)}`),
  baseCalculoNaoInformada: () =>
    validacao('BaseCalculoNaoInformadaException', 'A base de cálculo de CBS e IBS deve ser informada quando o grupo do Imposto Seletivo não é informado'),
  classificacaoTributariaNaoEncontrada: (codigo: Txt, tributo: string, data: string) =>
    naoEncontrado('ClassificacaoTributariaNaoEncontradaException', `Classificação tributária não encontrada para código ${js(codigo)} e data ${data} (${tributo})`),
  classificacaoTributariaNaoEncontradaId: (id: Txt) =>
    naoEncontrado('ClassificacaoTributariaNaoEncontradaException', `Classificação tributária não encontrada para id ${js(id)}`),
  classificacaoTributariaNaoVinculadaSituacaoTributaria: (cClassTrib: Txt, cst: Txt, tributo: string) =>
    validacao('ClassificacaoTributariaNaoVinculadaSituacaoTributariaException', `Classificação tributária (cClassTrib) de código ${js(cClassTrib)} não está vinculada à situação tributária (CST) de código ${js(cst)} (${tributo})`),
  classificacaoTributariaNaoVinculadaTipoDfe: (cClassTrib: Txt, tpDoc: Txt, tributos: string) =>
    validacao('ClassificacaoTributariaNaoVinculadaTipoDfeException', `Classificação Tributária de código ${js(cClassTrib)} não vinculada ao tipo de documento fiscal (tpDoc) ${js(tpDoc)} (${tributos})`),
  dataFatoGeradorNaoInformada: () =>
    new ErroCalculadora('DataFatoGeradorNaoInformadaException', 'campoInvalido', 'A data do fato gerador não foi informada.'),
  erroFaltaImplementacao: (cClassTrib: Txt) =>
    validacao('ErroFaltaImplementacaoException', `A classificação tributária ${js(cClassTrib)} ainda não possui tratamento tributário implementado na Calculadora. Essa funcionalidade está prevista no roadmap e será disponibilizada em versão futura.`),
  erroGenericoValidacao: (mensagem: string) => validacao('ErroGenericoValidacaoException', mensagem),
  fundamentacaoClassificacaoNaoEncontrada: (id: Txt, data: string) =>
    naoEncontrado('FundamentacaoClassificacaoNaoEncontradaException', `Fundamentação legal não encontrada para classificação tributária de id ${js(id)} e data ${data}`),
  impostoSeletivoNaoAdmitidoTipoDfe: (tpDoc: Txt, nomenclatura: string, codigo: Txt) =>
    validacao('ImpostoSeletivoNaoAdmitidoTipoDfeException', `O tipo de documento fiscal (tpDoc) ${js(tpDoc)} não admite Imposto Seletivo, exigido para ${nomenclatura} de código ${js(codigo)}`),
  impostoSeletivoNaoInformado: (tipo: string, codigo: Txt, data: string) =>
    validacao('ImpostoSeletivoNaoInformadoException', `Dados do Imposto Seletivo devem ser informados para ${tipo} ${js(codigo)} e data ${data}`),
  incompatibilidadeSuspensao: (cClassTrib: Txt, cst: Txt) =>
    validacao('IncompatibilidadeSuspensaoException', `Classificação tributária (cClassTrib) ${js(cClassTrib)} e situação tributária (CST) ${js(cst)} incompatíveis com suspensão`),
  municipioNaoEncontrado: (codigo: Txt) =>
    naoEncontrado('MunicipioNaoEncontradoException', `Município de código ${js(codigo)} não encontrado`),
  municipioNaoPertencente: (codigo: Txt, uf: Txt) =>
    validacao('MunicipioNaoPertencenteException', `Município de código ${js(codigo)} não pertence à UF de sigla ${js(uf)}`),
  nbsCompletoNaoInformado: () => validacao('NbsCompletoNaoInformadoException', 'NBS completo não informado'),
  nbsNaoEncontrada: (nbs: Txt, data: string) =>
    naoEncontrado('NbsNaoEncontradaException', `NBS de código ${js(nbs)} não encontrada para a data ${data}`),
  nbsNaoVinculada: (nbs: Txt, cClassTrib: Txt, tributo: string) =>
    validacao('NbsNaoVinculadaException', `NBS de código ${js(nbs)} não vinculada à Classificação Tributária de código ${js(cClassTrib)} (${tributo})`),
  ncmCompletoNaoInformado: () => validacao('NcmCompletoNaoInformadoException', 'NCM completo não informado'),
  ncmNaoEncontrada: (ncm: Txt, data: string) =>
    naoEncontrado('NcmNaoEncontradaException', `NCM de código ${js(ncm)} não encontrada para a data ${data}`),
  ncmNaoVinculada: (ncm: Txt, cClassTrib: Txt, tributo: string) =>
    validacao('NcmNaoVinculadaException', `NCM de código ${js(ncm)} não vinculada à Classificação Tributária de código ${js(cClassTrib)} (${tributo})`),
  ncmNbsSimultaneas: () =>
    validacao('NcmNbsSimultaneasException', 'Não é permitido informar NCM e NBS simultaneamente para um item'),
  nomenclaturaIncompativelTipoDfe: (nomenclatura: string, cClassTrib: Txt, sigla: string) =>
    validacao('NomenclaturaIncompativelTipoDfeException', `${nomenclatura} não permitida para a Classificação Tributária de código ${js(cClassTrib)} no tipo de documento ${sigla}`),
  nomenclaturaNaoPermitidaTipoDfe: (cClassTrib: Txt, sigla: string) =>
    validacao('NomenclaturaNaoPermitidaTipoDfeException', `NCM/NBS não permitido para a Classificação Tributária de código ${js(cClassTrib)} no tipo de documento ${sigla}`),
  nomenclaturaObrigatoriaNaoInformada: (cClassTrib: Txt, sigla: string) =>
    validacao('NomenclaturaObrigatoriaNaoInformadaException', `A Classificação Tributária de código ${js(cClassTrib)} exige NCM ou NBS completo para o tipo de documento ${sigla}`),
  percentualReducaoNaoEncontrado: (id: Txt, data: string) =>
    naoEncontrado('PercentualReducaoNaoEncontradoException', `Percentual de redução não encontrado para classificação tributária com id ${js(id)} e data ${data}`),
  siglaDfeNaoEncontrada: (sigla: Txt) => validacao('SiglaDFeNaoEncontradaException', `Sigla DFe inválida: ${js(sigla)}`),
  situacaoTributariaNaoEncontrada: (cst: Txt, tributo: string, data: string) =>
    naoEncontrado('SituacaoTributariaNaoEncontradaException', `Situação tributária (CST) não encontrada para código ${js(cst)} e data ${data} (${tributo})`),
  tipoAliquotaDesconhecido: (tipo: Txt, cClassTrib: Txt, cst: Txt) =>
    validacao('TipoAliquotaDesconhecidoException', `Tipo de alíquota (${js(tipo)}) desconhecido para cClassTrib ${js(cClassTrib)} e CST ${js(cst)}`),
  tipoDfeNaoEncontrado: (tpDoc: Txt, data: string) =>
    validacao('TipoDfeNaoEncontradoException', `Tipo de documento fiscal (tpDoc) de código ${js(tpDoc)} não encontrado ou fora de vigência na data ${data}`),
  tipoDfeNaoTratado: (tipo: Txt, sigla: Txt) =>
    validacao('TipoDfeNaoTratadoException', `Tipo de documento fiscal (tpDoc) de código ${js(tipo)} (${js(sigla)}) não possui tratamento implementado na calculadora`),
  tratamentoClassificacaoNaoEncontrado: (id: Txt, data: string) =>
    naoEncontrado('TratamentoClassificacaoNaoEncontradoException', `Tratamento tributário não encontrado para classificação tributária com id ${js(id)} e data ${data}`),
  tratamentoTributarioNaoEncontrado: (id: Txt) =>
    naoEncontrado('TratamentoTributarioNaoEncontradoException', `Tratamento tributário com id ${js(id)} não encontrado`),
  tributacaoRegularNaoInformada: (cClassTrib: Txt, cst: Txt) =>
    validacao('TributacaoRegularNaoInformadaException', `Dados da tributação regular devem ser informados para cClassTrib ${js(cClassTrib)} e CST ${js(cst)}`),
  ufNaoEncontrada: (sigla: Txt) => naoEncontrado('UfNaoEncontradaException', `UF de sigla ${js(sigla)} não encontrada`),
  /** A plain Java RuntimeException: answered as an unexpected system error (500). */
  runtime: (mensagem: string) => new ErroCalculadora('RuntimeException', 'interno', mensagem),
} as const;
