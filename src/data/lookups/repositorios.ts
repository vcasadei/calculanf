/**
 * The database queries the official calculator runs for `POST /regime-geral`, one function
 * per upstream repository method. JPQL is translated to the SQL Hibernate generates for
 * SQLite; native queries are kept as written.
 * Ports: src/main/java/br/gov/serpro/rtc/domain/repository/*.java
 *
 * Dates are ISO strings `YYYY-MM-DD`, bound as text as upstream does (`date_class=TEXT`).
 * Decimal columns are read through `CAST(... AS TEXT)`, which gives the same digits and
 * scale as sqlite-jdbc's `getBigDecimal`.
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import type { BancoDados, Linha } from '../db.ts';

/** Raised when a query that upstream reads as a single result returns more than one row. */
export class ResultadoNaoUnicoError extends Error {
  constructor(quantidade: number) {
    super(`Query did not return a unique result: ${String(quantidade)} results were returned`);
    this.name = 'ResultadoNaoUnicoError';
  }
}

function unico(linhas: Linha[]): Linha | null {
  if (linhas.length > 1) throw new ResultadoNaoUnicoError(linhas.length);
  return linhas[0] ?? null;
}

type Celula = Linha[string] | undefined;

function texto(v: Celula): string | null {
  if (v === null || v === undefined) return null;
  return typeof v === 'string' ? v : typeof v === 'number' ? String(v) : new TextDecoder().decode(v);
}

function decimal(v: Celula): BigDecimal | null {
  const t = texto(v);
  return t === null ? null : Big(t);
}

function inteiro(v: unknown): number | null {
  return v === null || v === undefined ? null : Number(v);
}

function logico(v: unknown): boolean {
  return v !== null && v !== undefined && Number(v) !== 0;
}

function existe(db: BancoDados, sql: string, p: Record<string, string | number | null>): boolean {
  const linha = db.selecionarUm(sql, p);
  return linha !== null && logico(Object.values(linha)[0]);
}

const VIGENTE = (alias: string, prefixo: string) =>
  `:data BETWEEN ${alias}.${prefixo}_INICIO_VIGENCIA AND COALESCE(${alias}.${prefixo}_FIM_VIGENCIA, :data)`;

// ---------------------------------------------------------------- UF and município

/** UfRepository.existeUf */
export function existeUf(db: BancoDados, sigla: string | null): boolean {
  return existe(db, 'SELECT EXISTS (SELECT 1 FROM UF u WHERE u.UF_SIGLA = UPPER(:sigla))', { sigla });
}

/** UfRepository.consultarPorSigla */
export function consultarUfPorSigla(db: BancoDados, sigla: string | null): number | null {
  const linha = unico(db.selecionar('SELECT u.UF_CD AS codigo FROM UF u WHERE u.UF_SIGLA = UPPER(:sigla)', { sigla }));
  return linha === null ? null : inteiro(linha['codigo']);
}

/** MunicipioRepository.findById, reading `getUf().getSigla()`. */
export function buscarSiglaUfDoMunicipio(db: BancoDados, codigo: number): { encontrado: boolean; siglaUf: string | null } {
  const linha = db.selecionarUm(
    `SELECT u.UF_SIGLA AS sigla FROM MUNICIPIO m LEFT JOIN UF u ON u.UF_CD = m.MUNI_UF_CD WHERE m.MUNI_CD = :codigo`,
    { codigo },
  );
  return linha === null ? { encontrado: false, siglaUf: null } : { encontrado: true, siglaUf: texto(linha['sigla']) };
}

/** MunicipioRepository.validarMunicipio: 1 = not found, 2 = other UF, 0 = valid. */
export function validarMunicipio(db: BancoDados, codigoMunicipio: number, siglaUf: string | null): number {
  const linha = db.selecionarUm(
    `SELECT CASE
        WHEN COUNT(m.MUNI_CD) = 0 THEN 1
        WHEN COUNT(m.MUNI_CD) > 0 AND LOWER(u.UF_SIGLA) != LOWER(:siglaUf) THEN 2
        ELSE 0
      END AS resultado
      FROM MUNICIPIO m JOIN UF u ON u.UF_CD = m.MUNI_UF_CD
      WHERE m.MUNI_CD = :codigoMunicipio`,
    { codigoMunicipio, siglaUf },
  );
  return inteiro(linha?.['resultado']) ?? 1;
}

// ---------------------------------------------------------------- document type

/** A TIPO_DFE row. */
export interface TipoDfe {
  id: number;
  tipo: number;
  sigla: string;
  permiteNcmZero: boolean;
  possuiTratamento: boolean;
}

/** TipoDfeRepository.buscarPorTipo */
export function buscarTipoDfePorTipo(db: BancoDados, tipo: number, data: string): TipoDfe | null {
  const linha = unico(
    db.selecionar(`SELECT * FROM TIPO_DFE t WHERE t.TPDF_TIPO = :tipo AND ${VIGENTE('t', 'TPDF')}`, { tipo, data }),
  );
  if (linha === null) return null;
  return {
    id: Number(linha['TPDF_ID']),
    tipo: Number(linha['TPDF_TIPO']),
    sigla: String(linha['TPDF_SIGLA']),
    permiteNcmZero: logico(linha['TPDF_B_PERMITE_NCM_ZERO']),
    possuiTratamento: logico(linha['TPDF_B_POSSUI_TRATAMENTO_CALCULADORA']),
  };
}

/** TipoDfeClassificacaoRepository.buscar: the document types linked to a classification. */
export function buscarTiposDfeDaClassificacao(
  db: BancoDados,
  idClassificacaoTributaria: number,
  data: string,
): { idTipoDfe: number; sigla: string }[] {
  return db
    .selecionar(
      `SELECT td.TPDF_ID AS id, td.TPDF_SIGLA AS sigla
         FROM TIPO_DFE_CLASSIFICACAO tc JOIN TIPO_DFE td ON td.TPDF_ID = tc.TDCL_TPDF_ID
        WHERE tc.TDCL_CLTR_ID = :id
          AND (tc.TDCL_INICIO_VIGENCIA <= :data AND (tc.TDCL_FIM_VIGENCIA IS NULL OR tc.TDCL_FIM_VIGENCIA >= :data))
        ORDER BY tc.TDCL_ID`,
      { id: idClassificacaoTributaria, data },
    )
    .map((l) => ({ idTipoDfe: Number(l['id']), sigla: String(l['sigla']) }));
}

// ---------------------------------------------------------------- CST and cClassTrib

/** SituacaoTributariaRepository.existeCst */
export function existeCst(db: BancoDados, cst: string | null, idTributo: number, data: string): boolean {
  return existe(
    db,
    `SELECT EXISTS (
        SELECT 1 FROM TRIBUTO_SITUACAO_TRIBUTARIA t JOIN SITUACAO_TRIBUTARIA s ON s.SITR_ID = t.TRST_SITR_ID
         WHERE t.TRST_TBTO_ID = :idTributo AND s.SITR_CD = :cst
           AND ${VIGENTE('t', 'TRST')} AND ${VIGENTE('s', 'SITR')})`,
    { cst, idTributo, data },
  );
}

/** The SITUACAO_TRIBUTARIA flags the calculation reads. */
export interface SituacaoTributaria {
  codigo: string;
  /** SITR_IND_GIBSCBS; null when the column is null. */
  inGrupoIbsCbs: boolean | null;
}

/** SituacaoTributariaRepository.consultarSituacaoTributariaPorCodigo (native, LIMIT 1). */
export function consultarSituacaoTributariaPorCodigo(
  db: BancoDados,
  cst: string | null,
  idTributo: number | null,
  data: string,
): SituacaoTributaria | null {
  const linha = db.selecionarUm(
    `SELECT s.SITR_CD AS codigo, s.SITR_IND_GIBSCBS AS grupo
       FROM SITUACAO_TRIBUTARIA s
       JOIN TRIBUTO_SITUACAO_TRIBUTARIA tst ON tst.TRST_SITR_ID = s.SITR_ID
       JOIN TRIBUTO t ON t.TBTO_ID = tst.TRST_TBTO_ID
      WHERE COALESCE(s.SITR_CD, '') = COALESCE(:cst, '')
        AND COALESCE(t.TBTO_ID, 0) = COALESCE(:idTributo, 0)
        AND COALESCE(:data, '') BETWEEN COALESCE(tst.TRST_INICIO_VIGENCIA, '') AND COALESCE(tst.TRST_FIM_VIGENCIA, :data)
        AND COALESCE(:data, '') BETWEEN COALESCE(s.SITR_INICIO_VIGENCIA, '') AND COALESCE(s.SITR_FIM_VIGENCIA, :data)
        AND COALESCE(:data, '') BETWEEN COALESCE(t.TBTO_INICIO_VIGENCIA, '') AND COALESCE(t.TBTO_FIM_VIGENCIA, :data)
      LIMIT 1`,
    { cst, idTributo, data },
  );
  if (linha === null) return null;
  const grupo = linha['grupo'];
  return { codigo: String(linha['codigo']), inGrupoIbsCbs: grupo === null || grupo === undefined ? null : logico(grupo) };
}

/** ClassificacaoTributariaDTO */
export interface ClassificacaoTributaria {
  id: number;
  codigo: string;
  nomenclatura: string | null;
  cst: string;
}

/** ClassificacaoTributariaRepository.buscarClassificacaoTributaria */
export function buscarClassificacaoTributaria(
  db: BancoDados,
  codigo: string | null,
  idTributo: number,
  data: string,
): ClassificacaoTributaria | null {
  const linha = unico(
    db.selecionar(
      `SELECT ct.CLTR_ID AS id, ct.CLTR_CD AS codigo, ct.CLTR_NOMENCLATURA AS nomenclatura, st.SITR_CD AS cst
         FROM CLASSIFICACAO_TRIBUTARIA ct
         JOIN SITUACAO_TRIBUTARIA st ON ct.CLTR_SITR_ID = st.SITR_ID
         JOIN TRIBUTO_SITUACAO_TRIBUTARIA tst ON tst.TRST_SITR_ID = st.SITR_ID
         JOIN TRIBUTO tb ON tst.TRST_TBTO_ID = tb.TBTO_ID
        WHERE ct.CLTR_CD = :codigo AND tb.TBTO_ID = :idTributo
          AND ${VIGENTE('ct', 'CLTR')} AND ${VIGENTE('st', 'SITR')}
          AND ${VIGENTE('tst', 'TRST')} AND ${VIGENTE('tb', 'TBTO')}`,
      { codigo, idTributo, data },
    ),
  );
  if (linha === null) return null;
  return {
    id: Number(linha['id']),
    codigo: String(linha['codigo']),
    nomenclatura: texto(linha['nomenclatura']),
    cst: String(linha['cst']),
  };
}

/** ClassificacaoTributariaCalculoDTO */
export interface ClassificacaoTributariaCalculo {
  id: number;
  codigo: string;
  tipoAliquota: string | null;
  inGrupoMonofasiaPadrao: boolean;
  inGrupoMonofasiaReten: boolean;
  inGrupoMonofasiaRet: boolean;
  inGrupoMonofasiaDiferimento: boolean;
  inGrupoReducao: boolean;
}

/** ClassificacaoTributariaRepository.buscarClassificacaoTributariaCalculo */
export function buscarClassificacaoTributariaCalculo(db: BancoDados, id: number): ClassificacaoTributariaCalculo | null {
  const linha = unico(
    db.selecionar(
      `SELECT ct.CLTR_ID, ct.CLTR_CD, ct.CLTR_TIPO_ALIQUOTA, ct.CLTR_IND_GMONOPADRAO, ct.CLTR_IND_GMONORETEN,
              ct.CLTR_IND_GMONORET, ct.CLTR_IND_GMONODIF, st.SITR_IND_GRED
         FROM CLASSIFICACAO_TRIBUTARIA ct JOIN SITUACAO_TRIBUTARIA st ON st.SITR_ID = ct.CLTR_SITR_ID
        WHERE ct.CLTR_ID = :id`,
      { id },
    ),
  );
  if (linha === null) return null;
  return {
    id: Number(linha['CLTR_ID']),
    codigo: String(linha['CLTR_CD']),
    tipoAliquota: texto(linha['CLTR_TIPO_ALIQUOTA']),
    inGrupoMonofasiaPadrao: logico(linha['CLTR_IND_GMONOPADRAO']),
    inGrupoMonofasiaReten: logico(linha['CLTR_IND_GMONORETEN']),
    inGrupoMonofasiaRet: logico(linha['CLTR_IND_GMONORET']),
    inGrupoMonofasiaDiferimento: logico(linha['CLTR_IND_GMONODIF']),
    inGrupoReducao: logico(linha['SITR_IND_GRED']),
  };
}

// ---------------------------------------------------------------- treatment

/** TratamentoClassificacaoDTO */
export interface TratamentoClassificacao {
  idTratamentoTributario: number;
  idClassificacaoTributaria: number;
  inIncompativelComSuspensao: boolean;
  inExigeGrupoDesoneracao: boolean;
}

/** TratamentoClassificacaoRepository.buscarTratamentoClassificacao */
export function buscarTratamentoClassificacao(
  db: BancoDados,
  idClassificacaoTributaria: number,
  data: string,
): TratamentoClassificacao | null {
  const linha = unico(
    db.selecionar(
      `SELECT t.TRCL_TRTR_ID, t.TRCL_CLTR_ID, tt.TRTR_IN_INCOMPATIVEL_COM_SUSPENSAO, tt.TRTR_IN_EXIGE_GRUPO_DESONERACAO
         FROM TRATAMENTO_CLASSIFICACAO t JOIN TRATAMENTO_TRIBUTARIO tt ON tt.TRTR_ID = t.TRCL_TRTR_ID
        WHERE t.TRCL_CLTR_ID = :id
          AND (t.TRCL_INICIO_VIGENCIA <= :data AND (t.TRCL_FIM_VIGENCIA IS NULL OR t.TRCL_FIM_VIGENCIA >= :data))`,
      { id: idClassificacaoTributaria, data },
    ),
  );
  if (linha === null) return null;
  return {
    idTratamentoTributario: Number(linha['TRCL_TRTR_ID']),
    idClassificacaoTributaria: Number(linha['TRCL_CLTR_ID']),
    inIncompativelComSuspensao: logico(linha['TRTR_IN_INCOMPATIVEL_COM_SUSPENSAO']),
    inExigeGrupoDesoneracao: logico(linha['TRTR_IN_EXIGE_GRUPO_DESONERACAO']),
  };
}

/** TratamentoTributario entity. */
export interface TratamentoTributario {
  id: number;
  descricao: string | null;
  expressaoAliquota: string | null;
  expressaoAliquotaEfetiva: string | null;
  expressaoBaseCalculo: string | null;
  expressaoTributoCalculado: string | null;
  expressaoTributoDevido: string | null;
  expressaoPercentualDiferimento: string | null;
  expressaoValorDiferimento: string | null;
  inPossuiPercentualReducao: boolean;
  inPossuiAjuste: boolean;
  inPossuiMonofasia: boolean;
}

/** TratamentoTributarioRepository.findById */
export function buscarTratamentoTributario(db: BancoDados, id: number): TratamentoTributario | null {
  const l = db.selecionarUm('SELECT * FROM TRATAMENTO_TRIBUTARIO WHERE TRTR_ID = :id', { id });
  if (l === null) return null;
  return {
    id: Number(l['TRTR_ID']),
    descricao: texto(l['TRTR_DESCRICAO']),
    expressaoAliquota: texto(l['TRTR_EXPRESSAO_ALIQUOTA']),
    expressaoAliquotaEfetiva: texto(l['TRTR_EXPRESSAO_ALIQUOTA_EFETIVA']),
    expressaoBaseCalculo: texto(l['TRTR_EXPRESSAO_BASE_CALCULO']),
    expressaoTributoCalculado: texto(l['TRTR_EXPRESSAO_TRIBUTO_CALCULADO']),
    expressaoTributoDevido: texto(l['TRTR_EXPRESSAO_TRIBUTO_DEVIDO']),
    expressaoPercentualDiferimento: texto(l['TRTR_EXPRESSAO_PERCENTUAL_DIFERIMENTO']),
    expressaoValorDiferimento: texto(l['TRTR_EXPRESSAO_VALOR_DIFERIMENTO']),
    inPossuiPercentualReducao: logico(l['TRTR_IN_POSSUI_PERCENTUAL_REDUCAO']),
    inPossuiAjuste: logico(l['TRTR_IN_POSSUI_AJUSTE']),
    inPossuiMonofasia: logico(l['TRTR_IN_POSSUI_MONOFASIA']),
  };
}

/** FundamentacaoClassificacaoDTO */
export interface FundamentacaoClassificacao {
  textoCurto: string | null;
  memoriaCalculo: string | null;
}

/** FundamentacaoClassificacaoRepository.buscar */
export function buscarFundamentacaoClassificacao(
  db: BancoDados,
  idClassificacaoTributaria: number,
  data: string,
): FundamentacaoClassificacao | null {
  const linha = unico(
    db.selecionar(
      `SELECT fl.FDLG_TEXTO_CURTO AS textoCurto, ct.CLTR_MEMORIA_CALCULO AS memoria
         FROM FUNDAMENTACAO_CLASSIFICACAO fc
         JOIN FUNDAMENTACAO_LEGAL fl ON fl.FDLG_ID = fc.FDCL_FDLG_ID
         JOIN CLASSIFICACAO_TRIBUTARIA ct ON ct.CLTR_ID = fc.FDCL_CLTR_ID
        WHERE fc.FDCL_CLTR_ID = :id AND ${VIGENTE('fc', 'FDCL')}`,
      { id: idClassificacaoTributaria, data },
    ),
  );
  return linha === null ? null : { textoCurto: texto(linha['textoCurto']), memoriaCalculo: texto(linha['memoria']) };
}

// ---------------------------------------------------------------- rates

const D = (col: string) => `CAST(${col} AS TEXT)`;

/** PercentualReducaoRepository.buscar */
export function buscarPercentualReducao(db: BancoDados, idClassificacao: number, idTributo: number, data: string): BigDecimal | null {
  const linha = unico(
    db.selecionar(
      `SELECT ${D('PERE_VALOR')} AS valor FROM PERCENTUAL_REDUCAO
        WHERE PERE_CLTR_ID = :idCl AND PERE_TBTO_ID = :idTributo
          AND (PERE_INICIO_VIGENCIA <= :data AND (PERE_FIM_VIGENCIA IS NULL OR PERE_FIM_VIGENCIA >= :data))`,
      { idCl: idClassificacao, idTributo, data },
    ),
  );
  return decimal(linha?.['valor']);
}

/** AliquotaReferenciaRepository.buscar */
export function buscarAliquotaReferencia(db: BancoDados, idTributo: number, data: string): BigDecimal | null {
  const linha = unico(
    db.selecionar(
      `SELECT ${D('ar.ALRE_VALOR')} AS valor FROM ALIQUOTA_REFERENCIA ar WHERE ar.ALRE_TBTO_ID = :idTributo AND ${VIGENTE('ar', 'ALRE')}`,
      { idTributo, data },
    ),
  );
  return decimal(linha?.['valor']);
}

/** Row of AliquotaPadraoRepository.buscarAliquota, before AliquotaResultadoDTO's checks. */
export interface AliquotaPadraoLinha {
  valorReferencia: BigDecimal | null;
  valorPadrao: BigDecimal | null;
  formaAplicacao: string | null;
}

/** AliquotaPadraoRepository.buscarAliquota */
export function buscarAliquotaPadrao(
  db: BancoDados,
  idTributo: number,
  codigoUf: number | null,
  municipio: number | null,
  data: string,
): AliquotaPadraoLinha | null {
  const linha = unico(
    db.selecionar(
      `SELECT ${D('r.ALRE_VALOR')} AS referencia, ${D('p.ALPA_VALOR')} AS padrao, p.ALPA_FORMA_APLICACAO AS forma
         FROM ALIQUOTA_REFERENCIA r
         LEFT JOIN ALIQUOTA_PADRAO p
           ON p.ALPA_ALRE_ID = r.ALRE_ID
          AND ((:municipio IS NULL AND p.ALPA_MUNI_CD IS NULL) OR (:municipio IS NOT NULL AND p.ALPA_MUNI_CD = :municipio))
          AND ((:codigoUf IS NULL AND p.ALPA_UF_CD IS NULL) OR (:codigoUf IS NOT NULL AND p.ALPA_UF_CD = :codigoUf))
          AND p.ALPA_INICIO_VIGENCIA <= :data
          AND (p.ALPA_FIM_VIGENCIA IS NULL OR p.ALPA_FIM_VIGENCIA >= :data)
        WHERE r.ALRE_TBTO_ID = :idTributo
          AND r.ALRE_INICIO_VIGENCIA <= :data
          AND (r.ALRE_FIM_VIGENCIA IS NULL OR r.ALRE_FIM_VIGENCIA >= :data)`,
      { idTributo, codigoUf, municipio, data },
    ),
  );
  if (linha === null) return null;
  return {
    valorReferencia: decimal(linha['referencia']),
    valorPadrao: decimal(linha['padrao']),
    formaAplicacao: texto(linha['forma']),
  };
}

const EXCECAO_SERVICO = (param: string) => `NOT EXISTS (
            SELECT 1 FROM EXCECAO_AD_VALOREM_SERVICO e
             WHERE e.EAVS_NBS_CD = SUBSTR(${param}, 1, LENGTH(e.EAVS_NBS_CD))
               AND e.EAVS_AAVS_ID = a.AAVS_ID AND ${VIGENTE('e', 'EAVS')})`;

/** AliquotaAdValoremServicoRepository.buscarAliquotaAdValoremDto (single result). */
export function buscarAliquotaAdValoremServico(
  db: BancoDados,
  nbs: string | null,
  idTributo: number,
  idClassificacao: number | null,
  data: string,
): BigDecimal | null {
  const linha = unico(
    db.selecionar(
      `SELECT ${D('v.AADV_VALOR')} AS valor
         FROM ALIQUOTA_AD_VALOREM_SERVICO a JOIN ALIQUOTA_AD_VALOREM v ON v.AADV_ID = a.AAVS_AADV_ID
        WHERE EXISTS (SELECT 1 FROM NBS n WHERE n.NBS_CD = :nbs)
          AND a.AAVS_NBS_CD = SUBSTR(:nbs, 1, LENGTH(a.AAVS_NBS_CD))
          AND v.AADV_TBTO_ID = :idTributo
          AND (:idCl IS NULL OR v.AADV_CLTR_ID = :idCl)
          AND ${VIGENTE('a', 'AAVS')}
          AND ${EXCECAO_SERVICO(':nbs')}
          AND ${EXCECAO_SERVICO('a.AAVS_NBS_CD')}
        ORDER BY LENGTH(a.AAVS_NBS_CD) DESC`,
      { nbs, idTributo, idCl: idClassificacao, data },
    ),
  );
  return decimal(linha?.['valor']);
}

/** AliquotaAdValoremServicoRepository.existeNbsAdValorem */
export function existeNbsAdValorem(db: BancoDados, nbs: string | null, idTributo: number, data: string): boolean {
  return existe(
    db,
    `SELECT COUNT(1) > 0
       FROM ALIQUOTA_AD_VALOREM_SERVICO a JOIN ALIQUOTA_AD_VALOREM v ON v.AADV_ID = a.AAVS_AADV_ID
      WHERE EXISTS (SELECT 1 FROM NBS n WHERE n.NBS_CD = :nbs)
        AND a.AAVS_NBS_CD = SUBSTR(:nbs, 1, LENGTH(a.AAVS_NBS_CD))
        AND v.AADV_TBTO_ID = :idTributo
        AND ${VIGENTE('a', 'AAVS')}
        AND ${EXCECAO_SERVICO(':nbs')}
        AND ${EXCECAO_SERVICO('a.AAVS_NBS_CD')}`,
    { nbs, idTributo, data },
  );
}

/** AliquotaAdValoremServicoRepository.buscarAliquotaAdValoremPorClassificacaoTributaria (single result). */
export function buscarAliquotaAdValoremPorClassificacao(
  db: BancoDados,
  idTributo: number,
  idClassificacao: number,
  data: string,
): BigDecimal | null {
  const linha = unico(
    db.selecionar(
      `SELECT ${D('aadv.AADV_VALOR')} AS valor FROM ALIQUOTA_AD_VALOREM aadv
        WHERE aadv.AADV_TBTO_ID = :idTributo AND aadv.AADV_CLTR_ID = :idCl AND ${VIGENTE('aadv', 'AADV')}`,
      { idTributo, idCl: idClassificacao, data },
    ),
  );
  return decimal(linha?.['valor']);
}

const EXCECAO_PRODUTO = (tabela: string, prefixo: string, fk: string, param: string) => `NOT EXISTS (
            SELECT 1 FROM ${tabela} e
             WHERE e.${prefixo}_NCM_CD = SUBSTR(${param}, 1, LENGTH(e.${prefixo}_NCM_CD))
               AND e.${fk} = a.ID_PRODUTO AND ${VIGENTE('e', prefixo)})`;

function filtroProduto(tabelaExcecao: string, prefixo: string, fk: string): string {
  return `EXISTS (SELECT 1 FROM NCM n WHERE n.NCM_CD = :ncm)
          AND a.NCM = SUBSTR(:ncm, 1, LENGTH(a.NCM))
          AND :data BETWEEN a.INICIO AND COALESCE(a.FIM, :data)
          AND ${EXCECAO_PRODUTO(tabelaExcecao, prefixo, fk, ':ncm')}
          AND ${EXCECAO_PRODUTO(tabelaExcecao, prefixo, fk, 'a.NCM')}`;
}

const PRODUTO_AD_VALOREM = `(SELECT p.AAVP_ID AS ID_PRODUTO, p.AAVP_NCM_CD AS NCM, p.AAVP_INICIO_VIGENCIA AS INICIO,
        p.AAVP_FIM_VIGENCIA AS FIM, v.AADV_VALOR AS VALOR, v.AADV_TBTO_ID AS TRIBUTO
   FROM ALIQUOTA_AD_VALOREM_PRODUTO p JOIN ALIQUOTA_AD_VALOREM v ON v.AADV_ID = p.AAVP_AADV_ID) a`;

/** AliquotaAdValoremProdutoRepository.buscarAliquotaAdValorem (LIMIT 1). */
export function buscarAliquotaAdValoremProduto(db: BancoDados, ncm: string | null, idTributo: number, data: string): BigDecimal | null {
  const linha = db.selecionarUm(
    `SELECT ${D('a.VALOR')} AS valor FROM ${PRODUTO_AD_VALOREM}
      WHERE a.TRIBUTO = :idTributo AND ${filtroProduto('EXCECAO_AD_VALOREM_PRODUTO', 'EAVP', 'EAVP_AAVP_ID')}
      ORDER BY LENGTH(a.NCM) DESC LIMIT 1`,
    { ncm, idTributo, data },
  );
  return decimal(linha?.['valor']);
}

/** AliquotaAdValoremProdutoRepository.existeNcmAdValorem */
export function existeNcmAdValorem(db: BancoDados, ncm: string | null, idTributo: number, data: string): boolean {
  return existe(
    db,
    `SELECT COUNT(1) > 0 FROM ${PRODUTO_AD_VALOREM}
      WHERE a.TRIBUTO = :idTributo AND ${filtroProduto('EXCECAO_AD_VALOREM_PRODUTO', 'EAVP', 'EAVP_AAVP_ID')}`,
    { ncm, idTributo, data },
  );
}

/** AliquotaAdRemDTO */
export interface AliquotaAdRem {
  valor: BigDecimal | null;
  unidadeMedida: string | null;
}

/** AliquotaAdRemProdutoRepository.buscarAliquotaAdRem (LIMIT 1). */
export function buscarAliquotaAdRemProduto(db: BancoDados, ncm: string | null, idTributo: number, data: string): AliquotaAdRem | null {
  const linha = db.selecionarUm(
    `SELECT ${D('a.VALOR')} AS valor, a.UNIDADE AS unidade FROM
       (SELECT p.AARP_ID AS ID_PRODUTO, p.AARP_NCM_CD AS NCM, p.AARP_INICIO_VIGENCIA AS INICIO,
               p.AARP_FIM_VIGENCIA AS FIM, r.AARE_VALOR AS VALOR, r.AARE_TBTO_ID AS TRIBUTO, u.UNMD_SIGLA AS UNIDADE
          FROM ALIQUOTA_AD_REM_PRODUTO p
          JOIN ALIQUOTA_AD_REM r ON r.AARE_ID = p.AARP_AARE_ID
          JOIN UNIDADE_MEDIDA u ON u.UNMD_ID = r.AARE_UNMD_ID) a
      WHERE a.TRIBUTO = :idTributo AND ${filtroProduto('EXCECAO_AD_REM_PRODUTO', 'EARP', 'EARP_AARP_ID')}
      ORDER BY LENGTH(a.NCM) DESC LIMIT 1`,
    { ncm, idTributo, data },
  );
  return linha === null ? null : { valor: decimal(linha['valor']), unidadeMedida: texto(linha['unidade']) };
}

/** RedutorCompraGovernamentalRepository.buscarValorRedutor */
export function buscarValorRedutorCompraGov(db: BancoDados, data: string): BigDecimal | null {
  const linha = unico(
    db.selecionar(
      `SELECT ${D('RCGO_VALOR')} AS valor FROM REDUTOR_COMPRA_GOVERNAMENTAL
        WHERE RCGO_INICIO_VIGENCIA <= :data AND (RCGO_FIM_VIGENCIA IS NULL OR RCGO_FIM_VIGENCIA >= :data)`,
      { data },
    ),
  );
  return decimal(linha?.['valor']);
}

/** TransferenciaCBSRepository.getPercentualTransferencia */
export function buscarPercentualTransferenciaCbs(db: BancoDados, data: string): BigDecimal | null {
  const linha = unico(
    db.selecionar(
      `SELECT ${D('TCEG_VALOR')} AS valor FROM TRANSFERENCIA_CBS_ENTE_GOV
        WHERE TCEG_INICIO_VIGENCIA <= :data AND (TCEG_FIM_VIGENCIA IS NULL OR TCEG_FIM_VIGENCIA >= :data)`,
      { data },
    ),
  );
  return decimal(linha?.['valor']);
}

// ---------------------------------------------------------------- NCM and NBS

/** NcmRepository.existeNcm */
export function existeNcm(db: BancoDados, codigo: string | null, data: string): boolean {
  return existe(db, `SELECT EXISTS (SELECT 1 FROM NCM n WHERE n.NCM_CD = :codigo AND ${VIGENTE('n', 'NCM')})`, { codigo, data });
}

/** NbsRepository.existeNbs */
export function existeNbs(db: BancoDados, codigo: string | null, data: string): boolean {
  return existe(db, `SELECT EXISTS (SELECT 1 FROM NBS n WHERE n.NBS_CD = :codigo AND ${VIGENTE('n', 'NBS')})`, { codigo, data });
}

type Nomenclatura = 'NCM' | 'NBS';
const APLICAVEL = {
  NCM: { tabela: 'NCM_APLICAVEL', p: 'NCMA', excecao: 'EXCECAO_NCM_APLICAVEL', e: 'ENCM' },
  NBS: { tabela: 'NBS_APLICAVEL', p: 'NBSA', excecao: 'EXCECAO_NBS_APLICAVEL', e: 'ENBS' },
} as const;

/** NcmAplicavelRepository.tem / NbsAplicavelRepository.tem */
export function temAplicavel(db: BancoDados, tipo: Nomenclatura, idClassificacao: number, data: string): boolean {
  const { tabela, p } = APLICAVEL[tipo];
  return existe(
    db,
    `SELECT EXISTS (SELECT 1 FROM ${tabela} n WHERE n.${p}_CLTR_ID = :id AND ${VIGENTE('n', p)})`,
    { id: idClassificacao, data },
  );
}

/** NcmAplicavelRepository.temNcmAplicavel / NbsAplicavelRepository.temNbsAplicavel */
export function temCodigoAplicavel(db: BancoDados, tipo: Nomenclatura, codigo: string, idClassificacao: number, data: string): boolean {
  const { tabela, p } = APLICAVEL[tipo];
  return existe(
    db,
    `SELECT EXISTS (SELECT 1 FROM ${tabela} n
        WHERE n.${p}_${tipo}_CD = SUBSTR(:codigo, 1, LENGTH(n.${p}_${tipo}_CD))
          AND n.${p}_CLTR_ID = :id AND ${VIGENTE('n', p)})`,
    { codigo, id: idClassificacao, data },
  );
}

/** NcmAplicavelRepository.temExcecaoNcmAplicavel / NbsAplicavelRepository.temExcecaoNbsAplicavel */
export function temExcecaoAplicavel(db: BancoDados, tipo: Nomenclatura, codigo: string, idClassificacao: number, data: string): boolean {
  const { tabela, p, excecao, e } = APLICAVEL[tipo];
  return existe(
    db,
    `SELECT EXISTS (SELECT 1 FROM ${excecao} e JOIN ${tabela} n ON n.${p}_ID = e.${e}_${p}_ID
        WHERE n.${p}_${tipo}_CD = SUBSTR(:codigo, 1, LENGTH(n.${p}_${tipo}_CD))
          AND e.${e}_${tipo}_CD = SUBSTR(:codigo, 1, LENGTH(e.${e}_${tipo}_CD))
          AND n.${p}_CLTR_ID = :id AND ${VIGENTE('e', e)})`,
    { codigo, id: idClassificacao, data },
  );
}

/** NcmAplicavelRepository.temNcmAplicavelSemExcecao / NbsAplicavelRepository.temNbsAplicavelSemExcecao */
export function temAplicavelSemExcecao(db: BancoDados, tipo: Nomenclatura, codigo: string, idClassificacao: number, data: string): boolean {
  const { tabela, p, excecao, e } = APLICAVEL[tipo];
  return existe(
    db,
    `SELECT EXISTS (SELECT 1 FROM ${tabela} n LEFT JOIN ${excecao} e ON e.${e}_${p}_ID = n.${p}_ID
        WHERE n.${p}_${tipo}_CD = SUBSTR(:codigo, 1, LENGTH(n.${p}_${tipo}_CD))
          AND n.${p}_CLTR_ID = :id AND ${VIGENTE('n', p)}
          AND (e.${e}_ID IS NULL OR :data NOT BETWEEN e.${e}_INICIO_VIGENCIA AND COALESCE(e.${e}_FIM_VIGENCIA, :data)))`,
    { codigo, id: idClassificacao, data },
  );
}

// ---------------------------------------------------------------- versions

/** VersaoBaseDadosRepository.findTopByOrderByIdDesc: the database version label, e.g. `V0074`. */
export function buscarUltimaVersaoBaseDados(db: BancoDados): string | null {
  const linha = db.selecionarUm('SELECT VRBD_VERSAO_BASE_DADO AS versao FROM VERSAO_BASE_DADO ORDER BY VRBD_ID DESC LIMIT 1');
  return texto(linha?.['versao']);
}
