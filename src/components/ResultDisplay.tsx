/**
 * ResultDisplay — renders the engine's JSON output as a human-readable result.
 *
 * Shows result summary, step-by-step calculation per item, legal basis
 * citations, educational disclaimer, and version info.
 *
 * Task 8.6.
 */

import type { JSX } from 'preact';
import './ResultDisplay.css';

/**
 * A decimal value from the engine output.
 */
type DecValue = number | string | null;

/**
 * Reduction group from the engine.
 */
interface ReducaoAliquota {
  pRedAliq: DecValue;
  pAliqEfet: DecValue;
}

/**
 * Deferral from the engine.
 */
interface Diferimento {
  pDif: DecValue;
  vDif: DecValue;
}

/**
 * Monophase group from the engine.
 */
interface GrupoMonofasia {
  tributoMonofasico: { quantidade: DecValue; aliquotaAdRem: DecValue; valor: DecValue } | null;
  tributoSujeitoRetencao: { quantidade: DecValue; aliquotaAdRem: DecValue; valor: DecValue } | null;
  tributoRetido: { quantidade: DecValue; aliquotaAdRem: DecValue; valor: DecValue } | null;
  tributoDiferido: { valorDiferimento: DecValue; percentualDiferimento: DecValue } | null;
}

/**
 * Regular taxation from the engine.
 */
interface TributacaoRegular {
  cst: string | null;
  cClassTrib: string | null;
  baseCalculo: DecValue;
  aliquotaEfetiva: DecValue;
  tributoDevido: DecValue;
}

/**
 * Government purchase taxation.
 */
interface TributacaoGov {
  pAliqIBSUF: DecValue;
  vTribIBSUF: DecValue;
  pAliqIBSMun: DecValue;
  vTribIBSMun: DecValue;
  pAliqCBS: DecValue;
  vTribCBS: DecValue;
}

/**
 * A single CBS/IBS calculation result.
 */
interface CalculoTributario {
  aliquota: DecValue;
  baseCalculo: DecValue;
  quantidade: DecValue;
  tributoCalculado: DecValue;
  tributoDevido: DecValue;
  grupoReducao: ReducaoAliquota | null;
  tributacaoRegular: TributacaoRegular | null;
  compraGovernamental: TributacaoGov | null;
  grupoDiferimento: Diferimento | null;
  grupoMonofasia: GrupoMonofasia | null;
}

/**
 * A single item in the engine output.
 */
interface ItemResultado {
  numero: number;
  descricao: string;
  tributacaoCBS: CalculoTributario;
  tributacaoIBSUF: CalculoTributario;
  tributacaoIBSMun: CalculoTributario;
  tributacaoIS?: CalculoTributario;
}

/**
 * Government purchase operation info.
 */
interface OperGov {
  tpEnteGov: string;
  pRedutor: DecValue;
  tpOperGov: string;
}

/**
 * The engine's ROC output, shaped for display.
 */
export interface ResultadoCalculo {
  /** Array of calculated items. */
  objetos: ItemResultado[];
  /** Government purchase info, if applicable. */
  oper?: OperGov | null;
  /** Total CBS. */
  totalCBS: string;
  /** Total IBS UF. */
  totalIBSUF: string;
  /** Total IBS Mun. */
  totalIBSMun: string;
  /** Total IS. */
  totalIS?: string;
}

/**
 * Engine response headers.
 */
export interface HeaderVersao {
  appVersion: string;
  dbVersion: string;
  warningDadosSimulados?: number;
}

interface Props {
  /** The calculated result. */
  resultado: ResultadoCalculo;
  /** Version headers from the engine. */
  headers: HeaderVersao;
}

/**
 * Format a percentage value.
 * @param value - The percentage value.
 * @returns Formatted percentage string.
 */
function formatPerc(value: DecValue): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'number') {
    return `${(value * 100).toFixed(4)}%`;
  }
  return `${value}%`;
}

/**
 * Format a currency value.
 * @param value - The currency value.
 * @returns Formatted currency string.
 */
function formatCurrency(value: DecValue): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'number') {
    return `R$ ${value.toFixed(2)}`;
  }
  return `R$ ${value}`;
}

/**
 * Get the legal basis text for a given tax type.
 * @param taxType - The tax type.
 * @returns Legal basis text.
 */
function getLegalBasis(taxType: string): string {
  const basis: Record<string, string> = {
    cbs: 'Art. 180-A e 180-B da CF/88 (EC 132/2023) — Contribuição sobre Bens e Serviços, de competência federal.',
    ibs_uf: 'Art. 156-A da CF/88 (EC 132/2023) — Imposto sobre Bens e Serviços, de competência estadual.',
    ibs_mun: 'Art. 156-B da CF/88 (EC 132/2023) — Imposto sobre Bens e Serviços, de competência municipal.',
    ist: 'Art. 153, VI, §1º da CF/88 (EC 132/2023) — Imposto Seletivo, incide sobre produtos prejudiciais à saúde e ao meio ambiente.',
  };
  return basis[taxType] || 'Base legal conforme legislação vigente.';
}

/**
 * ResultDisplay — renders the engine's JSON output as a human-readable result.
 */
export default function ResultDisplay({ resultado, headers }: Props): JSX.Element {
  const { objetos, totalCBS, totalIBSUF, totalIBSMun, totalIS } = resultado;

  /**
   * Render a single tax calculation table.
   * @param calc - The calculation result.
   * @param label - The tax type label.
   * @returns JSX element.
   */
  const renderTaxCalc = (calc: CalculoTributario, label: string) => {
    if (calc.tributoDevido === null || calc.tributoDevido === undefined) return null;

    return (
      <div class="result-item">
        <h4>{label}</h4>
        <table class="result-table">
          <thead>
            <tr>
              <th>Base de Cálculo</th>
              <th>Alíquota</th>
              <th>Valor</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{formatCurrency(calc.baseCalculo)}</td>
              <td>{formatPerc(calc.aliquota)}</td>
              <td>{formatCurrency(calc.tributoDevido)}</td>
            </tr>
          </tbody>
        </table>
        <div class="result-legal">
          <p>{getLegalBasis(label.toLowerCase().replace(/[^a-z]/g, '_'))}</p>
        </div>
      </div>
    );
  };

  return (
    <div class="result-display">
      <div class="result-summary">
        <h3>Resultado da Simulação</h3>
        <div class="result-total">
          Total estimado: {formatCurrency(totalCBS)} + {formatCurrency(totalIBSUF)} +{' '}
          {formatCurrency(totalIBSMun)}
          {totalIS !== undefined && ` + ${formatCurrency(totalIS)}`}
        </div>
      </div>

      {objetos.map((item) => (
        <div class="result-item">
          <h4>
            Item {item.numero}: {item.descricao || 'Sem descrição'}
          </h4>
          {renderTaxCalc(item.tributacaoCBS, 'CBS')}
          {renderTaxCalc(item.tributacaoIBSUF, 'IBS UF')}
          {renderTaxCalc(item.tributacaoIBSMun, 'IBS Municipal')}
          {item.tributacaoIS && renderTaxCalc(item.tributacaoIS, 'IS')}
        </div>
      ))}

      <div class="result-disclaimer">
        <strong>Conteúdo educativo.</strong> Este resultado é uma simulação baseada nos dados
        informados e não constitui aconselhamento tributário, jurídico ou financeiro. Consulte
        sempre um profissional qualificado para orientações específicas.
      </div>

      <div class="result-version">
        Motor: {headers.appVersion} · Banco: {headers.dbVersion}
        {headers.warningDadosSimulados !== undefined && (
          <span> · Aviso de dados simulados: {headers.warningDadosSimulados}</span>
        )}
      </div>
    </div>
  );
}
