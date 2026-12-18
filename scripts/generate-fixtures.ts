import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import initSqlJs from 'sql.js';
import { abrirBanco, type BancoDados } from '../src/data/db.ts';

/**
 * Writes one regime-geral fixture per tax classification (cClassTrib) valid on each date,
 * with a document type, NCM or NBS and CST the classification accepts, so the reference
 * workflow records the official answer for every classification and the parity suite
 * covers the calculation paths the Receita fixtures leave out (fuel monophase, fixed and
 * sector rates, reductions, deferral...). Error answers are kept too: they are compared.
 * Usage: node scripts/generate-fixtures.ts [database]
 */
const DATAS = ['2026-06-01', '2027-06-01'] as const;
const PASTA = join('tests', 'parity', 'fixtures', 'classificacoes');
const NCM_GENERICO = '10063011';
const NBS_GENERICO = '115022000';
/** Gasoline, for the fuel (monophase, CST 620) classifications that list no NCM. */
const NCM_COMBUSTIVEL = '27101259';
/** NFS-e: services are described by NBS there. */
const NFSE = 91;

function primeiro(db: BancoDados, sql: string, p: Record<string, string | number>): string | null {
  const linha = db.selecionarUm(sql, p);
  const v = linha === null ? null : Object.values(linha)[0];
  return v === null || v === undefined ? null : String(v);
}

/** A full code of the given table that starts with an applicable prefix of the classification. */
function codigoAplicavel(db: BancoDados, tipo: 'NCM' | 'NBS', idCl: number, data: string): string | null {
  const [tabela, p] = tipo === 'NCM' ? ['NCM_APLICAVEL', 'NCMA'] : ['NBS_APLICAVEL', 'NBSA'];
  return primeiro(
    db,
    `SELECT c.${tipo}_CD FROM ${tabela} a JOIN ${tipo} c ON c.${tipo}_CD LIKE a.${p}_${tipo}_CD || '%'
      WHERE a.${p}_CLTR_ID = :id AND :data BETWEEN a.${p}_INICIO_VIGENCIA AND COALESCE(a.${p}_FIM_VIGENCIA, :data)
        AND :data BETWEEN c.${tipo}_INICIO_VIGENCIA AND COALESCE(c.${tipo}_FIM_VIGENCIA, :data)
        AND LENGTH(c.${tipo}_CD) = ${tipo === 'NCM' ? '8' : '9'}
      ORDER BY a.${p}_ID, c.${tipo}_CD LIMIT 1`,
    { id: idCl, data },
  );
}

const db = abrirBanco(await initSqlJs(), readFileSync(process.argv[2] ?? join('data', 'calculadora.db')));
rmSync(PASTA, { recursive: true, force: true });
let total = 0;
for (const data of DATAS) {
  const classificacoes = db.selecionar(
    `SELECT ct.CLTR_ID AS id, ct.CLTR_CD AS codigo, ct.CLTR_NOMENCLATURA AS nomenclatura, st.SITR_CD AS cst
       FROM CLASSIFICACAO_TRIBUTARIA ct JOIN SITUACAO_TRIBUTARIA st ON st.SITR_ID = ct.CLTR_SITR_ID
      WHERE :data BETWEEN ct.CLTR_INICIO_VIGENCIA AND COALESCE(ct.CLTR_FIM_VIGENCIA, :data)
        AND EXISTS (SELECT 1 FROM TRIBUTO_SITUACAO_TRIBUTARIA t WHERE t.TRST_SITR_ID = st.SITR_ID AND t.TRST_TBTO_ID = 2)
      ORDER BY ct.CLTR_CD`,
    { data },
  );
  for (const c of classificacoes) {
    const id = Number(c['id']);
    const nomenclatura = String(c['nomenclatura'] ?? '');
    const tipos = db
      .selecionar(
        `SELECT td.TPDF_TIPO AS tipo FROM TIPO_DFE_CLASSIFICACAO tc JOIN TIPO_DFE td ON td.TPDF_ID = tc.TDCL_TPDF_ID
          WHERE tc.TDCL_CLTR_ID = :id AND td.TPDF_B_POSSUI_TRATAMENTO_CALCULADORA = 1
            AND :data BETWEEN tc.TDCL_INICIO_VIGENCIA AND COALESCE(tc.TDCL_FIM_VIGENCIA, :data)
          ORDER BY td.TPDF_TIPO`,
        { id, data },
      )
      .map((l) => Number(l['tipo']));
    const tpDoc = tipos.includes(55) ? 55 : tipos[0];
    const item: Record<string, unknown> = { numero: 1 };
    const cst = String(c['cst']);
    const usaNbs = nomenclatura.includes('NBS') && (!nomenclatura.includes('NCM') || tpDoc === NFSE);
    if (usaNbs) item['nbs'] = codigoAplicavel(db, 'NBS', id, data) ?? NBS_GENERICO;
    else if (nomenclatura.includes('NCM')) item['ncm'] = codigoAplicavel(db, 'NCM', id, data) ?? (cst === '620' ? NCM_COMBUSTIVEL : NCM_GENERICO);
    Object.assign(item, { cst, cClassTrib: String(c['codigo']), baseCalculo: 1000, quantidade: 10, unidade: 'UN' });
    // Suspension and deferral (CST 5xx) require the regular taxation the operation would have.
    if (cst.startsWith('5')) item['tributacaoRegular'] = { cst: '000', cClassTrib: '000001' };
    if (data >= '2027-01-01') item['aliquotasNominais'] = { cbs: 8.8, ibsEstadual: 0.1, ibsMunicipal: 0.05 };
    const operacao = {
      id: `calculanf-${String(c['codigo'])}`,
      versao: '0.0.1',
      dhFatoGerador: `${data}T10:00:00-03:00`,
      municipio: 3550308,
      uf: 'SP',
      ...(tpDoc === undefined ? {} : { tpDoc }),
      itens: [item],
    };
    const arquivo = join(PASTA, data.slice(0, 4), `${String(c['codigo'])}.json`);
    mkdirSync(join(PASTA, data.slice(0, 4)), { recursive: true });
    writeFileSync(arquivo, `${JSON.stringify(operacao, null, 2)}\n`);
    total++;
  }
}
db.fechar();
console.log(`${String(total)} fixtures gravadas em ${PASTA}.`);
