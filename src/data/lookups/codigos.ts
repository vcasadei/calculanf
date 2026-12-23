/**
 * Official code lists valid on a date, ported from the open-data endpoints of the official API
 * (`DadosAbertosController` / `DadosAbertosService`). Each function returns the body the
 * endpoint returns, with the same SQL, so the lists can be held to parity against the API.
 * Fields that are null are left out, as the API's Jackson setting (`NON_NULL`) does.
 */
import type { BancoDados, Linha } from '../db.ts';

/** `GET /ncm/vigentes`: an 8-digit NCM and its description. */
export interface NcmVigente {
  ncm: string;
  descricao: string;
}

/** `GET /nbs/lista`: a 9-digit NBS and its description. */
export interface NbsDaLista {
  codigo: string;
  descricao: string;
}

/** A document type linked to a classification. */
export interface TipoDfeDaClassificacao {
  tipo: number;
  sigla: string;
  descricao: string;
}

/** `GET /classificacoes-tributarias/cbs-ibs`: one cClassTrib with what it implies. */
export interface ClassificacaoCbsIbs {
  codigo: string;
  descricao: string;
  tipoAliquota: string;
  nomenclatura?: string;
  descricaoTratamentoTributario: string;
  incompativelComSuspensao: boolean;
  exigeGrupoDesoneracao: boolean;
  possuiPercentualReducao: boolean;
  indicaApropriacaoCreditoAdquirenteCbs: boolean;
  indicaApropriacaoCreditoAdquirenteIbs: boolean;
  indicaCreditoPresumidoFornecedor: boolean;
  indicaCreditoPresumidoAdquirente: boolean;
  creditoOperacaoAntecedente?: string;
  percentualReducaoCbs?: number;
  percentualReducaoIbsUf?: number;
  percentualReducaoIbsMun?: number;
  tiposDfeClassificacao: TipoDfeDaClassificacao[];
  dataAtualizacao?: string;
}

/** `GET /situacoes-tributarias/cbs-ibs`: a CST with its classifications. */
export interface CstComClassificacoes {
  id?: number;
  codigo: string;
  descricao: string;
  classificacoesTributarias: { codigo: string; descricao: string }[];
}

/** `GET /fundamentacoes-legais`: the legal basis of a classification. */
export interface FundamentacaoLegalAberta {
  codigoClassificacaoTributaria: string;
  descricaoClassificacaoTributaria: string;
  codigoSituacaoTributaria: string;
  descricaoSituacaoTributaria: string;
  conjuntoTributo: string;
  texto?: string;
  textoCurto?: string;
  referenciaNormativa?: string;
}

const vigente = (prefixo: string): string => `:data BETWEEN ${prefixo}_INICIO_VIGENCIA AND COALESCE(${prefixo}_FIM_VIGENCIA, :data)`;
type Valor = Linha[string] | undefined;
const texto = (v: Valor): string => (v === null || v === undefined ? '' : String(v));
const sim = (v: Valor): boolean => v !== null && v !== undefined && v !== 0;
/** Copies the non-null fields, as Jackson's NON_NULL does. */
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- the caller names the output shape
function semNulos<T extends object>(o: Record<string, unknown>): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined)) as T;
}

/**
 * NcmRepository.buscarTodosNcmsVigentes: 8-digit NCM codes valid on the date, by code.
 * @param db - Official database.
 * @param data - ISO date.
 * @returns The `ncm/vigentes` body.
 */
export function listarNcmsVigentes(db: BancoDados, data: string): NcmVigente[] {
  return db
    .selecionar(`SELECT DISTINCT NCM_CD AS c, NCM_DESCRICAO AS d FROM NCM n WHERE ${vigente('n.NCM')} AND LENGTH(NCM_CD) = 8 ORDER BY NCM_CD`, { data })
    .map((l) => ({ ncm: texto(l['c']), descricao: texto(l['d']) }));
}

/**
 * NbsRepository.listarNbs: 9-digit NBS codes valid on the date, by code.
 * @param db - Official database.
 * @param data - ISO date.
 * @returns The `nbs/lista` body.
 */
export function listarNbs(db: BancoDados, data: string): NbsDaLista[] {
  return db
    .selecionar(`SELECT NBS_CD AS c, NBS_DESCRICAO AS d FROM NBS n WHERE ${vigente('n.NBS')} AND LENGTH(NBS_CD) = 9 ORDER BY NBS_CD`, { data })
    .map((l) => ({ codigo: texto(l['c']), descricao: texto(l['d']) }));
}

/** TipoDfeClassificacaoRepository.buscar, with the fields the open data shows. */
function tiposDfe(db: BancoDados, idClassificacao: number, data: string): TipoDfeDaClassificacao[] {
  return db
    .selecionar(
      `SELECT td.TPDF_TIPO AS tipo, td.TPDF_SIGLA AS sigla, td.TPDF_DESCRICAO AS descricao
         FROM TIPO_DFE_CLASSIFICACAO tc JOIN TIPO_DFE td ON td.TPDF_ID = tc.TDCL_TPDF_ID
        WHERE tc.TDCL_CLTR_ID = :id
          AND (tc.TDCL_INICIO_VIGENCIA <= :data AND (tc.TDCL_FIM_VIGENCIA IS NULL OR tc.TDCL_FIM_VIGENCIA >= :data))
        ORDER BY tc.TDCL_ID`,
      { id: idClassificacao, data },
    )
    .map((l) => semNulos<TipoDfeDaClassificacao>({ tipo: l['tipo'], sigla: l['sigla'], descricao: l['descricao'] }));
}

/**
 * DadosAbertosService.consultarClassificacoesTributariasCbsIbs: every CBS/IBS classification
 * valid on the date, with its treatment, credit flags, reductions and document types.
 * @param db - Official database.
 * @param data - ISO date.
 * @param codigo - Only this cClassTrib, as `class-trib/{cClassTrib}` does; all when omitted.
 * @returns The `classificacoes-tributarias/cbs-ibs` body.
 */
export function listarClassificacoesCbsIbs(db: BancoDados, data: string, codigo: string | null = null): ClassificacaoCbsIbs[] {
  const linhas = db.selecionar(
    `SELECT ct.CLTR_ID AS id, ct.CLTR_CD AS codigo, ct.CLTR_DESCRICAO AS descricao, ct.CLTR_TIPO_ALIQUOTA AS tipoAliquota,
            ct.CLTR_NOMENCLATURA AS nomenclatura, tt.TRTR_DESCRICAO AS tratamento,
            tt.TRTR_IN_INCOMPATIVEL_COM_SUSPENSAO AS suspensao, tt.TRTR_IN_EXIGE_GRUPO_DESONERACAO AS desoneracao,
            st.SITR_IND_GRED AS reducao,
            ct.CLTR_IN_APROPRIACAO_CREDITOS_ADQUIRENTES_CBS AS credCbs, ct.CLTR_IN_APROPRIACAO_CREDITOS_ADQUIRENTES_IBS AS credIbs,
            ct.CLTR_IN_CREDITO_PRESUMIDO_FORNECEDOR AS presFornecedor, ct.CLTR_IN_CREDITO_PRESUMIDO_ADQUIRENTE AS presAdquirente,
            ct.CLTR_CREDITO_OPERACAO_ANTECEDENTE AS antecedente,
            pr_cbs.PERE_VALOR AS pCbs, pr_ibsuf.PERE_VALOR AS pIbsUf, pr_ibsmun.PERE_VALOR AS pIbsMun,
            ct.CLTR_DATA_ATUALIZACAO AS atualizacao
       FROM TRATAMENTO_CLASSIFICACAO tc
       JOIN CLASSIFICACAO_TRIBUTARIA ct ON tc.TRCL_CLTR_ID = ct.CLTR_ID
       JOIN SITUACAO_TRIBUTARIA st ON st.SITR_ID = ct.CLTR_SITR_ID
       JOIN TRATAMENTO_TRIBUTARIO tt ON tt.TRTR_ID = tc.TRCL_TRTR_ID
       JOIN TRIBUTO_SITUACAO_TRIBUTARIA tst ON tst.TRST_SITR_ID = ct.CLTR_SITR_ID
       LEFT JOIN PERCENTUAL_REDUCAO pr_cbs ON pr_cbs.PERE_CLTR_ID = ct.CLTR_ID AND pr_cbs.PERE_TBTO_ID = 2 AND ${vigente('pr_cbs.PERE')}
       LEFT JOIN PERCENTUAL_REDUCAO pr_ibsuf ON pr_ibsuf.PERE_CLTR_ID = ct.CLTR_ID AND pr_ibsuf.PERE_TBTO_ID = 3 AND ${vigente('pr_ibsuf.PERE')}
       LEFT JOIN PERCENTUAL_REDUCAO pr_ibsmun ON pr_ibsmun.PERE_CLTR_ID = ct.CLTR_ID AND pr_ibsmun.PERE_TBTO_ID = 4 AND ${vigente('pr_ibsmun.PERE')}
      WHERE ${vigente('tc.TRCL')} AND ${vigente('ct.CLTR')} AND ${vigente('tt.TRTR')} AND ${vigente('tst.TRST')}
        AND tst.TRST_TBTO_ID == 2
        AND (:codigo IS NULL OR ct.CLTR_CD = :codigo)
      ORDER BY ct.CLTR_CD`,
    { data, codigo },
  );
  return linhas.map((m) =>
    semNulos<ClassificacaoCbsIbs>({
      codigo: m['codigo'],
      descricao: m['descricao'],
      tipoAliquota: m['tipoAliquota'],
      nomenclatura: m['nomenclatura'],
      descricaoTratamentoTributario: m['tratamento'],
      incompativelComSuspensao: sim(m['suspensao']),
      exigeGrupoDesoneracao: sim(m['desoneracao']),
      possuiPercentualReducao: sim(m['reducao']),
      indicaApropriacaoCreditoAdquirenteCbs: sim(m['credCbs']),
      indicaApropriacaoCreditoAdquirenteIbs: sim(m['credIbs']),
      indicaCreditoPresumidoFornecedor: sim(m['presFornecedor']),
      indicaCreditoPresumidoAdquirente: sim(m['presAdquirente']),
      creditoOperacaoAntecedente: m['antecedente'],
      percentualReducaoCbs: m['pCbs'],
      percentualReducaoIbsUf: m['pIbsUf'],
      percentualReducaoIbsMun: m['pIbsMun'],
      tiposDfeClassificacao: tiposDfe(db, Number.parseInt(texto(m['id']), 10), data),
      dataAtualizacao: m['atualizacao'],
    }),
  );
}

/**
 * DadosAbertosService.consultarCstsComClassificacoesCbsIbs without a document type: each CBS/IBS
 * CST with its classifications. Upstream's query filters only the tax link by date.
 * @param db - Official database.
 * @param data - ISO date.
 * @returns The `situacoes-tributarias/cbs-ibs` body.
 */
export function listarCstsCbsIbs(db: BancoDados, data: string): CstComClassificacoes[] {
  const linhas = db.selecionar(
    `SELECT DISTINCT st.SITR_ID AS id, st.SITR_CD AS cst, st.SITR_DESCRICAO AS dcst, ct.CLTR_CD AS cct, ct.CLTR_DESCRICAO AS dcct
       FROM CLASSIFICACAO_TRIBUTARIA ct
       JOIN SITUACAO_TRIBUTARIA st ON ct.CLTR_SITR_ID = st.SITR_ID
       JOIN TRIBUTO_SITUACAO_TRIBUTARIA tst ON tst.TRST_SITR_ID = st.SITR_ID AND tst.TRST_TBTO_ID != 1 AND ${vigente('tst.TRST')}
      ORDER BY st.SITR_CD ASC, ct.CLTR_CD ASC`,
    { data },
  );
  const porCst = new Map<string, CstComClassificacoes>();
  for (const l of linhas) {
    const cst = texto(l['cst']);
    let grupo = porCst.get(cst);
    if (grupo === undefined) {
      grupo = semNulos<CstComClassificacoes>({ id: l['id'], codigo: cst, descricao: l['dcst'], classificacoesTributarias: [] });
      porCst.set(cst, grupo);
    }
    grupo.classificacoesTributarias.push({ codigo: texto(l['cct']), descricao: texto(l['dcct']) });
  }
  return [...porCst.values()];
}

/**
 * DadosAbertosService.consultarFundamentacoesLegais: the legal basis of each CBS/IBS
 * classification valid on the date (the Imposto Seletivo ones are left out, as upstream does).
 * @param db - Official database.
 * @param data - ISO date.
 * @returns The `fundamentacoes-legais` body.
 */
export function listarFundamentacoesLegais(db: BancoDados, data: string): FundamentacaoLegalAberta[] {
  const linhas = db.selecionar(
    `SELECT ct.CLTR_CD AS cct, ct.CLTR_DESCRICAO AS dcct, st.SITR_CD AS cst, st.SITR_DESCRICAO AS dcst,
            (SELECT t.TRST_TBTO_ID FROM TRIBUTO_SITUACAO_TRIBUTARIA t JOIN SITUACAO_TRIBUTARIA s ON t.TRST_SITR_ID = s.SITR_ID
              WHERE t.TRST_SITR_ID = st.SITR_ID AND ${vigente('t.TRST')} LIMIT 1) AS tributo,
            fl.FDLG_TEXTO AS texto, fl.FDLG_TEXTO_CURTO AS curto, fl.FDLG_REFERENCIA_NORMATIVA AS referencia
       FROM FUNDAMENTACAO_CLASSIFICACAO fc
       JOIN CLASSIFICACAO_TRIBUTARIA ct ON ct.CLTR_ID = fc.FDCL_CLTR_ID
       JOIN SITUACAO_TRIBUTARIA st ON st.SITR_ID = ct.CLTR_SITR_ID
       JOIN FUNDAMENTACAO_LEGAL fl ON fl.FDLG_ID = fc.FDCL_FDLG_ID
      WHERE ${vigente('fc.FDCL')}
      ORDER BY ct.CLTR_CD`,
    { data },
  );
  return linhas
    .filter((l) => l['tributo'] !== 1)
    .map((l) =>
      semNulos<FundamentacaoLegalAberta>({
        codigoClassificacaoTributaria: l['cct'],
        descricaoClassificacaoTributaria: l['dcct'],
        codigoSituacaoTributaria: l['cst'],
        descricaoSituacaoTributaria: l['dcst'],
        conjuntoTributo: 'CBS e IBS',
        texto: l['texto'],
        textoCurto: l['curto'],
        referenciaNormativa: l['referencia'],
      }),
    );
}

/**
 * DadosAbertosService.listarClassificacaoAplicavelPorNbs: the cClassTrib codes linked to an NBS,
 * then the service classifications linked to no NBS.
 * @param db - Official database.
 * @param nbs - The NBS code.
 * @param data - ISO date.
 * @returns The `classificacoes-tributarias/nbs` body, or null when the NBS is not valid on the
 *   date (upstream answers 404).
 */
export function listarClassificacoesDaNbs(db: BancoDados, nbs: string, data: string): string[] | null {
  const existe = db.selecionarUm(`SELECT 1 AS ok FROM NBS n WHERE n.NBS_CD = :nbs AND ${vigente('n.NBS')}`, { nbs, data });
  if (existe === null) return null;
  const vinculados = db.selecionar(
    `SELECT ct.CLTR_CD AS c FROM NBS_APLICAVEL n
       JOIN CLASSIFICACAO_TRIBUTARIA ct ON ct.CLTR_ID = n.NBSA_CLTR_ID
       LEFT JOIN EXCECAO_NBS_APLICAVEL e ON e.ENBS_NBSA_ID = n.NBSA_ID AND ${vigente('e.ENBS')}
      WHERE n.NBSA_NBS_CD = :nbs AND ${vigente('n.NBSA')} AND ${vigente('ct.CLTR')} AND e.ENBS_ID IS NULL`,
    { nbs, data },
  );
  const semVinculo = db.selecionar(
    `SELECT ct.CLTR_CD AS c FROM CLASSIFICACAO_TRIBUTARIA ct
      WHERE (ct.CLTR_NOMENCLATURA LIKE '%NBS%') AND ${vigente('ct.CLTR')}
        AND ct.CLTR_ID NOT IN (SELECT n.NBSA_CLTR_ID FROM NBS_APLICAVEL n WHERE ${vigente('n.NBSA')})`,
    { data },
  );
  return [...vinculados, ...semVinculo].map((l) => texto(l['c']));
}

/**
 * The cClassTrib codes the official tables link to an NCM: `NCM_APLICAVEL` rows whose code is a
 * prefix of the NCM, minus those with an exception (also by prefix) valid on the date, as the
 * engine's `temAplicavelSemExcecao` reads them. The API has no open-data endpoint for this; the
 * screen only uses it to list these classifications first.
 * @param db - Official database.
 * @param ncm - The NCM code.
 * @param data - ISO date.
 * @returns The linked codes, by code.
 */
export function listarClassificacoesDoNcm(db: BancoDados, ncm: string, data: string): string[] {
  return db
    .selecionar(
      `SELECT DISTINCT ct.CLTR_CD AS c FROM NCM_APLICAVEL n
         JOIN CLASSIFICACAO_TRIBUTARIA ct ON ct.CLTR_ID = n.NCMA_CLTR_ID
        WHERE n.NCMA_NCM_CD = SUBSTR(:ncm, 1, LENGTH(n.NCMA_NCM_CD)) AND ${vigente('n.NCMA')} AND ${vigente('ct.CLTR')}
          AND NOT EXISTS (SELECT 1 FROM EXCECAO_NCM_APLICAVEL e
                           WHERE e.ENCM_NCMA_ID = n.NCMA_ID AND e.ENCM_NCM_CD = SUBSTR(:ncm, 1, LENGTH(e.ENCM_NCM_CD))
                             AND ${vigente('e.ENCM')})
        ORDER BY ct.CLTR_CD`,
      { ncm, data },
    )
    .map((l) => texto(l['c']));
}
