/**
 * Year-by-year chart: one stacked bar per year, split into today's taxes and CBS/IBS, as plain SVG
 * (design decision 8). Taxes differ by color and by pattern, so the chart does not rely on color
 * alone, and the table that follows lists the same numbers.
 */
import type { JSX } from 'preact';
import { Big, type BigDecimal } from 'bigdecimal.js';
import { dividir } from '../../engine/arredondamento.ts';
import type { AnoComparado } from '../../comparativo/comparar.ts';
import { moeda } from '../../comparativo/texto.ts';

interface Props {
  anos: readonly AnoComparado[];
}

const LARGURA = 640;
const ALTURA = 260;
const MARGEM = { topo: 16, base: 36, esquerda: 8, direita: 8 };

/** Pixels of an amount on a scale whose maximum is `max` (display only). */
function escala(v: BigDecimal, max: BigDecimal): number {
  if (max.signum() === 0) return 0;
  const altura = ALTURA - MARGEM.topo - MARGEM.base;
  return Number.parseFloat((dividir(v.multiply(Big(altura)), max) as BigDecimal).toPlainString());
}

/** The chart. */
export default function Grafico({ anos }: Props): JSX.Element {
  const totais = anos.map((a) => a.mesmoPreco.totalImpostos);
  const max = totais.reduce((m, v) => (v.compareTo(m) > 0 ? v : m), Big(0));
  const largura = (LARGURA - MARGEM.esquerda - MARGEM.direita) / Math.max(anos.length, 1);
  const resumo = `Imposto sobre o consumo por mês, de ${String(anos[0]?.ano ?? '')} a ${String(anos[anos.length - 1]?.ano ?? '')}: ${anos.map((a) => `${String(a.ano)}, ${moeda(a.mesmoPreco.totalImpostos)}`).join('; ')}. A tabela abaixo traz os mesmos números.`;
  return (
    <figure class="grafico">
      <svg viewBox={`0 0 ${String(LARGURA)} ${String(ALTURA)}`} role="img" aria-label={resumo}>
        <defs>
          <pattern id="padrao-novo" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" class="grafico__novo" />
            <line x1="0" y1="0" x2="0" y2="6" class="grafico__risco" />
          </pattern>
        </defs>
        {anos.map((a, i) => {
          const t = a.mesmoPreco;
          const antigo = escala(t.impostosAntigos, max);
          const novo = escala(t.totalImpostos.subtract(t.impostosAntigos), max);
          const x = MARGEM.esquerda + i * largura + largura * 0.15;
          const w = largura * 0.7;
          const base = ALTURA - MARGEM.base;
          return (
            <g key={a.ano}>
              <rect x={x} y={base - antigo} width={w} height={antigo} class="grafico__antigo" />
              <rect x={x} y={base - antigo - novo} width={w} height={novo} fill="url(#padrao-novo)" />
              <text x={x + w / 2} y={ALTURA - 14} text-anchor="middle" class="grafico__ano">{a.ano}</text>
            </g>
          );
        })}
        <line x1={MARGEM.esquerda} y1={ALTURA - MARGEM.base} x2={LARGURA - MARGEM.direita} y2={ALTURA - MARGEM.base} class="grafico__eixo" />
      </svg>
      <figcaption class="grafico__legenda">
        <span><i class="grafico__chave grafico__antigo" aria-hidden="true" /> Impostos de hoje (PIS, Cofins, ICMS, ISS, IPI ou DAS)</span>
        <span><i class="grafico__chave grafico__chave--novo" aria-hidden="true" /> CBS e IBS (listrado)</span>
      </figcaption>
    </figure>
  );
}
