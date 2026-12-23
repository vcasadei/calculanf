/**
 * The README badges that change with each deploy: coverage, parity with the official API and the
 * deployed version. CI writes them as shields.io endpoint files under `/badges/` on the site, so
 * no outside service keeps any data.
 */

/** A shields.io endpoint badge (https://shields.io/badges/endpoint-badge). */
export interface Badge {
  schemaVersion: 1;
  label: string;
  message: string;
  color: string;
}

/** The totals of a Vitest/Istanbul `coverage-summary.json`. */
export interface ResumoCobertura {
  total: { lines: { pct: number }; branches: { pct: number } };
}

/** The coverage the project requires (vitest.config.ts). */
export const COBERTURA_MINIMA = 90;

const pct = (v: number): string => `${v.toFixed(1).replace('.', ',')}%`;

/**
 * Coverage badge: lines and branches, green when both reach the minimum.
 * @param resumo - The coverage summary.
 * @returns The badge.
 */
export function badgeCobertura(resumo: ResumoCobertura): Badge {
  const { lines, branches } = resumo.total;
  const ok = lines.pct >= COBERTURA_MINIMA && branches.pct >= COBERTURA_MINIMA;
  return { schemaVersion: 1, label: 'cobertura', message: `${pct(lines.pct)} linhas · ${pct(branches.pct)} ramos`, color: ok ? 'brightgreen' : 'red' };
}

/**
 * Parity badge from the last line of `scripts/check-parity.ts` ("553/553 respostas iguais ...").
 * @param saida - The script's output.
 * @returns The badge; "sem dados" in grey when the output has no count.
 */
export function badgeParidade(saida: string): Badge {
  const m = /(\d+)\/(\d+) respostas iguais/.exec(saida);
  if (m === null) return { schemaVersion: 1, label: 'paridade com a Receita', message: 'sem dados', color: 'lightgrey' };
  const [, iguais = '', total = ''] = m;
  return { schemaVersion: 1, label: 'paridade com a Receita', message: `${iguais}/${total}`, color: iguais === total ? 'brightgreen' : 'red' };
}

/**
 * Deployed-version badge: short commit and the deploy date in Brazilian format.
 * @param commit - The commit SHA.
 * @param data - Deploy date, ISO (YYYY-MM-DD...).
 * @returns The badge.
 * @throws {RangeError} When the commit or the date are malformed.
 */
export function badgeVersao(commit: string, data: string): Badge {
  if (!/^[0-9a-f]{7,40}$/.test(commit)) throw new RangeError(`commit inválido: ${commit}`);
  const d = /^(\d{4})-(\d{2})-(\d{2})/.exec(data);
  if (d === null) throw new RangeError(`data inválida: ${data}`);
  return { schemaVersion: 1, label: 'deploy', message: `${commit.slice(0, 7)} · ${d[3] ?? ''}/${d[2] ?? ''}/${d[1] ?? ''}`, color: 'blue' };
}
