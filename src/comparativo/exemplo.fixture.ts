/**
 * Example data for the tests of `src/comparativo`. The values are illustrative and fixed here on
 * purpose, so the tests do not change when the real data changes; the real files have their own
 * tests.
 */
import { validarDados, type DadosComparativo } from './dados.ts';

const fonte = (norma: string) => ({ norma, artigo: 'art. 1º', url: 'https://exemplo.test/' + encodeURIComponent(norma) });
const valor = (v: string, inicio = '2000-01-01', fim: string | null = null, norma = 'Lei de exemplo') => ({ valor: v, inicio, fim, fonte: fonte(norma) });
const estimativa = (v: string, ano: number) => ({
  valor: v, inicio: `${String(ano)}-01-01`, fim: `${String(ano)}-12-31`, tipo: 'estimativa',
  fonte: { ...fonte('Nota de exemplo'), publicador: 'Ministério de exemplo', data: '2026-12-08' },
});

function ano(a: number, fator: string, cbs: string | null, ibsE: string | null, ibsM: string | null) {
  return {
    ano: a,
    pisCofins: a <= 2026,
    ipi: a <= 2026,
    fatorIcmsIss: valor(fator, `${String(a)}-01-01`, `${String(a)}-12-31`, 'ADCT de exemplo'),
    cbs: cbs === null ? null : estimativa(cbs, a),
    ibsEstadual: ibsE === null ? null : estimativa(ibsE, a),
    ibsMunicipal: ibsM === null ? null : estimativa(ibsM, a),
    testeInformativo: a === 2026,
    fundamentos: [fonte('EC de exemplo')],
  };
}

const faixa = (ate: string, nominal: string, deducao: string, percentuais: Record<string, string>) => ({ ate, nominal, deducao, percentuais: { ...percentuais } });
const versao = (faixas: ReturnType<typeof faixa>[]) => [{ inicio: '2018-01-01', fim: null, fonte: fonte('LC 123 de exemplo'), faixas }];
const REP_III = { IRPJ: '0.04', CSLL: '0.035', COFINS: '0.1282', PIS: '0.0278', CPP: '0.434', ISS: '0.335' };
const REP_V = { IRPJ: '0.25', CSLL: '0.15', COFINS: '0.141', PIS: '0.0305', CPP: '0.2885', ISS: '0.14' };

/**
 * The raw example data, shaped like the JSON files.
 * @returns A fresh object each call, so a test can change it.
 */
export function dadosBrutosExemplo(): Record<string, unknown> {
  return {
    versao: 'exemplo-1',
    transicao: [
      ano(2026, '1', null, null, null),
      ano(2027, '1', '0.087', '0.0005', '0.0005'),
      ano(2028, '1', '0.087', '0.0005', '0.0005'),
      ano(2029, '0.9', '0.088', '0.0177', '0.0177'),
      ano(2030, '0.8', '0.088', '0.0354', '0.0354'),
      ano(2031, '0.7', '0.088', '0.0531', '0.0531'),
      ano(2032, '0.6', '0.088', '0.0708', '0.0708'),
      ano(2033, '0', '0.088', '0.0885', '0.0885'),
    ],
    legado: {
      pisCumulativo: [valor('0.0065')],
      cofinsCumulativo: [valor('0.03')],
      pisNaoCumulativo: [valor('0.0165')],
      cofinsNaoCumulativo: [valor('0.076')],
      issMinimo: [valor('0.02')],
      issMaximo: [valor('0.05')],
    },
    icms: { SP: [valor('0.18')], MG: [valor('0.18', '2000-01-01', '2025-12-31'), valor('0.19', '2026-01-01', '2026-12-31')] },
    simples: {
      anexos: [
        {
          nome: 'III',
          versoes: versao([
            faixa('180000', '0.06', '0', REP_III),
            faixa('360000', '0.112', '9360', REP_III),
            faixa('4800000', '0.33', '648000', REP_III),
          ]),
        },
        {
          nome: 'V',
          versoes: versao([
            faixa('180000', '0.155', '0', REP_V),
            faixa('360000', '0.18', '4500', REP_V),
            faixa('4800000', '0.305', '540000', REP_V),
          ]),
        },
      ],
      limite: [valor('4800000')],
      fatorR: [valor('0.28')],
      sublimite: [valor('3600000')],
      cppAnexoIV: [valor('0.20')],
      rbt12MesesDeslocados: [valor('0', '2000-01-01', '2026-12-31'), valor('1', '2027-01-01')],
      mei: {
        limite: [valor('81000')],
        inss: [valor('0.05')],
        icms: [valor('1')],
        iss: [valor('5')],
        cbs: [valor('0.5', '2027-01-01')],
        ibs: [valor('0.25', '2027-01-01')],
        salarioMinimo: [valor('1518', '2025-01-01', '2025-12-31'), valor('1600', '2026-01-01', '2026-12-31')],
      },
    },
  };
}

/**
 * The example data, validated.
 * @returns Typed example data.
 */
export function dadosExemplo(): DadosComparativo {
  return validarDados(dadosBrutosExemplo());
}
