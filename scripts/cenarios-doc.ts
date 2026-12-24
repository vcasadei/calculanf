/**
 * `node scripts/cenarios-doc.ts` writes docs/assistente-cenarios.md from e2e/cenarios-continha.ts.
 * Retake the screenshots first with `CAPTURAR=1 npx playwright test e2e/cenarios-continha.spec.ts --project=desktop`.
 */
import { writeFileSync } from 'node:fs';
import { CENARIOS } from '../e2e/cenarios-continha.ts';
import { paginaCenarios } from './lib/cenarios-doc.ts';

writeFileSync('docs/assistente-cenarios.md', paginaCenarios(CENARIOS));
