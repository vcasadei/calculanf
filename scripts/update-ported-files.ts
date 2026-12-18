import { writeFileSync } from 'node:fs';
import { collectPortedFiles, PORTED_FOLDERS } from './lib/ported-files.ts';

/**
 * Rewrites `scripts/ported-files.json` from the "Ports:" headers of the sources.
 * Usage: npm run ported:update
 */
writeFileSync('scripts/ported-files.json', `${JSON.stringify(collectPortedFiles(PORTED_FOLDERS), null, 2)}\n`);
console.log('scripts/ported-files.json atualizado.');
