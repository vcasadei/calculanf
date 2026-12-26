/**
 * The new system (CBS and IBS) of a year, calculated by the official engine (design decision 2).
 * The amount is one operation; the legacy taxes still charged that year go in `gComponentesBC`,
 * so the engine applies the official base rules (LC 214/2025, art. 12, § 2º) itself.
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import type { Engine } from '../engine/index.ts';
import listaAtividades from './atividades.json' with { type: 'json' };
import type { AnoTransicao } from './transicao.ts';

/** A plain-language activity mapped to an official classification. */
export interface Atividade {
  id: string;
  rotulo: string;
  tipo: 'mercadorias' | 'servicos';
  /** Official classification code (`cClassTrib`). */
  cClassTrib: string;
  /** A representative NCM (goods) or NBS (services) of the classification. */
  ncm?: string;
  nbs?: string;
  /** The law forbids the customer's CBS/IBS credit (restaurants: LC 214/2025, art. 276). */
  semCreditoCliente?: boolean;
}

/** The activities offered to the visitor (design decision 4). */
export const ATIVIDADES: readonly Atividade[] = listaAtividades.atividades as Atividade[];

/**
 * Finds an activity by id.
 * @param id - Activity id.
 * @returns The activity.
 * @throws {RangeError} When the id is unknown.
 */
export function atividadePorId(id: string): Atividade {
  const a = ATIVIDADES.find((x) => x.id === id);
  if (a === undefined) throw new RangeError(`atividade desconhecida: ${id}`);
  return a;
}

/** Legacy taxes inside the amount that year, excluded from the CBS/IBS base by the engine. */
export interface ComponentesLegado {
  icms: BigDecimal;
  iss: BigDecimal;
  pis: BigDecimal;
  cofins: BigDecimal;
}

/** Inputs of one new-system calculation. */
export interface EntradaNovo {
  ano: AnoTransicao;
  /** IBGE code of the municipality. */
  municipio: number;
  uf: string;
  atividade: Atividade;
  /** Amount of the operation, legacy taxes included. */
  valor: BigDecimal;
  componentes: ComponentesLegado;
  /** Rates edited by the visitor (percentage points), replacing the year's rates. */
  aliquotasEditadas?: { cbs?: BigDecimal; ibsEstadual?: BigDecimal; ibsMunicipal?: BigDecimal };
}

/** CBS and IBS of one operation, from the engine. */
export interface ResultadoNovo {
  base: BigDecimal;
  cbs: BigDecimal;
  ibsUf: BigDecimal;
  ibsMun: BigDecimal;
  /** CBS + IBS. */
  total: BigDecimal;
  /** Rates applied, percentage points. */
  aliquotas: { cbs: BigDecimal; ibsUf: BigDecimal; ibsMun: BigDecimal };
  /** The engine's own step-by-step text for each tax. */
  memoria: { cbs: string; ibsUF: string; ibsMun: string };
  /** The rates were given to the engine (from 2027), not read from the official tables. */
  simulado: boolean;
}

/** Calculates the new system of one operation; injected into the comparison so tests can replace it. */
export type CalcularNovo = (e: EntradaNovo) => ResultadoNovo;

/** Thrown when the engine refuses an operation. */
export class MotorRecusouError extends Error {
  /**
   * @param status - HTTP-like status of the engine's answer.
   * @param detalhe - The engine's message.
   */
  readonly status: number;
  constructor(status: number, detalhe: string) {
    super(`o motor recusou o cálculo (${String(status)}): ${detalhe}`);
    this.name = 'MotorRecusouError';
    this.status = status;
  }
}

const CEM = Big(100);

/** A number written into the engine's JSON text exactly, without passing through floating point. */
function num(v: BigDecimal): string {
  return `__num:${v.toPlainString()}__`;
}

function percentual(fracao: BigDecimal): BigDecimal {
  return fracao.multiply(CEM).stripTrailingZeros();
}

type No = Record<string, unknown>;
function campo(o: unknown, ...caminho: string[]): unknown {
  return caminho.reduce<unknown>((acc, k) => (acc === null || typeof acc !== 'object' ? undefined : (acc as No)[k]), o);
}
function texto(v: unknown): string {
  return typeof v === 'string' ? v : '';
}
function decimal(o: unknown, ...caminho: string[]): BigDecimal {
  const v = campo(o, ...caminho);
  return typeof v === 'string' ? Big(v) : Big(0);
}

/**
 * Builds the engine input of one operation as JSON text, numbers written exactly.
 * @param e - The inputs.
 * @returns The `POST /regime-geral` body.
 */
export function montarEntradaMotor(e: EntradaNovo): string {
  const a = e.ano.aliquotas;
  const ed = e.aliquotasEditadas ?? {};
  const item: No = {
    numero: 1,
    ...(e.atividade.ncm === undefined ? {} : { ncm: e.atividade.ncm }),
    ...(e.atividade.nbs === undefined ? {} : { nbs: e.atividade.nbs }),
    cst: e.atividade.cClassTrib.slice(0, 3),
    cClassTrib: e.atividade.cClassTrib,
    quantidade: 1,
    unidade: 'UN',
  };
  const c = e.componentes;
  const mercadoria = e.atividade.tipo === 'mercadorias';
  if (mercadoria) {
    // NF-e: the engine takes the legacy taxes as components and builds the base itself.
    item.gComponentesBC = { vProd: num(e.valor), vICMS: num(c.icms), vISSQN: num(c.iss), vPIS: num(c.pis), vCOFINS: num(c.cofins) };
  } else {
    // Services have no NF-e and the engine takes components only from NF-e/NFC-e, so the same
    // rule (LC 214/2025, art. 12, § 2º, V) is applied here: legacy taxes leave the base.
    item.baseCalculo = num(e.valor.subtract(c.icms).subtract(c.iss).subtract(c.pis).subtract(c.cofins));
  }
  if (a !== null) {
    item.aliquotasNominais = {
      cbs: num(ed.cbs ?? percentual(a.cbs.valor)),
      ibsEstadual: num(ed.ibsEstadual ?? percentual(a.ibsEstadual.valor)),
      ibsMunicipal: num(ed.ibsMunicipal ?? percentual(a.ibsMunicipal.valor)),
    };
  }
  const corpo = {
    id: 'calculanf-comparativo', versao: '0.0.1', dhFatoGerador: `${String(e.ano.anoRegras)}-07-01T12:00:00-03:00`,
    municipio: e.municipio, uf: e.uf, ...(mercadoria ? { tpDoc: 55 } : {}), itens: [item],
  };
  return JSON.stringify(corpo).replace(/"__num:([-0-9.]+)__"/g, '$1');
}

/**
 * The new-system calculation over an engine.
 * @param motor - The official engine.
 * @returns A {@link CalcularNovo}.
 */
export function criarCalculoNovo(motor: Engine): CalcularNovo {
  return (e) => {
    const r = motor.calcularRegimeGeral(montarEntradaMotor(e));
    if (r.status !== 200) throw new MotorRecusouError(r.status, texto(r.body.detail));
    const objeto = (r.body.objetos as unknown[])[0];
    const g = campo(objeto, 'tribCalc', 'IBSCBS', 'gIBSCBS');
    const memoria = campo(objeto, 'tribCalc', 'IBSCBS', 'memoriaCalculo');
    const cbs = decimal(g, 'gCBS', 'vCBS');
    const ibsUf = decimal(g, 'gIBSUF', 'vIBSUF');
    const ibsMun = decimal(g, 'gIBSMun', 'vIBSMun');
    return {
      base: decimal(g, 'vBC'), cbs, ibsUf, ibsMun, total: cbs.add(ibsUf).add(ibsMun),
      aliquotas: { cbs: decimal(g, 'gCBS', 'pCBS'), ibsUf: decimal(g, 'gIBSUF', 'pIBSUF'), ibsMun: decimal(g, 'gIBSMun', 'pIBSMun') },
      memoria: {
        cbs: texto(campo(memoria, 'cbs')), ibsUF: texto(campo(memoria, 'ibsUF')), ibsMun: texto(campo(memoria, 'ibsMun')),
      },
      simulado: campo(objeto, 'calculoSimulado') === true,
    };
  };
}
