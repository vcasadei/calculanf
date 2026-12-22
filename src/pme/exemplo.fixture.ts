/** Inputs and a fake engine for the tests of `src/pme`. */
import { Big } from 'bigdecimal.js';
import { centavos } from '../comparativo/dados.ts';
import { dadosOficiais } from '../comparativo/dados/index.ts';
import { atividadePorId, type CalcularNovo } from '../comparativo/novo.ts';
import { dadosPmeOficiais } from './dados/index.ts';
import { criarContexto, type Contexto, type EntradaPme } from './opcoes.ts';

const ZERO = Big(0);

/**
 * A fake engine: CBS/IBS at the year's rates on the value minus the legacy taxes; 0.9% + 0.1% in
 * 2026, when the official tables are used. Reduced-rate activities are not reduced.
 */
export const novoFalso: CalcularNovo = (e) => {
  const a = e.ano.aliquotas;
  const cbsP = a === null ? Big('0.009') : a.cbs.valor;
  const ibsP = a === null ? Big('0.001') : a.ibsEstadual.valor.add(a.ibsMunicipal.valor);
  const c = e.componentes;
  const base = e.valor.subtract(c.icms).subtract(c.iss).subtract(c.pis).subtract(c.cofins);
  const cbs = centavos(base.multiply(cbsP));
  const ibs = centavos(base.multiply(ibsP));
  return { base, cbs, ibsUf: ibs, ibsMun: ZERO, total: cbs.add(ibs), aliquotas: { cbs: cbsP, ibsUf: ibsP, ibsMun: ZERO }, memoria: { cbs: '', ibsUF: '', ibsMun: '' }, simulado: a !== null };
};

/**
 * A fresh context with the approved data and the fake engine.
 * @returns The context.
 */
export function contextoExemplo(): Contexto {
  return criarContexto(dadosOficiais(), dadosPmeOficiais(), novoFalso);
}

/**
 * A tech PJ in São Paulo: software services, R$ 20.000,00 a month, all to companies, Annex V with
 * the fator R, no employees, no costs. Override case by case.
 * @param m - Fields to override.
 * @returns The input.
 */
export function entradaExemplo(m: Partial<EntradaPme> = {}): EntradaPme {
  return {
    atividade: atividadePorId('servicos-geral'), profissaoRegulamentada: false, uf: 'SP', municipio: 3550308,
    receitaMes: Big('20000'), rbt12: null, folhaMes: ZERO, custosMes: ZERO, comprasMes: ZERO,
    anexo: 'V', fatorR: true, aliquotaIss: Big('0.02'), aliquotaIcms: null, issFixoMensal: null,
    clientes: 'empresas', parteEmpresas: Big(1), regimeCliente: 'presumido', dependentes: 0,
    prolaboreAtual: null, opcaoAtual: null, podeMei: false, ...m,
  };
}
