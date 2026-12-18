import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import initSqlJs from 'sql.js';
import { buildDatabase } from './lib/build-database.ts';

/** Upstream repository and commit the data is built from. */
interface DataSource {
  repository: string;
  commit: string;
}

/** Version record published next to the database. */
export interface DataVersion {
  upstreamRepository: string;
  upstreamCommit: string;
  versaoBaseDado: string;
  buildDate: string;
  sha256: string;
}

const source = JSON.parse(readFileSync('data-source.json', 'utf8')) as DataSource;
const commit = process.argv[2] ?? source.commit;
const outDir = 'data';
const checkout = mkdtempSync(join(tmpdir(), 'calculanf-upstream-'));

try {
  console.log(`Baixando ${source.repository} no commit ${commit}...`);
  execFileSync('git', ['init', '-q', checkout]);
  execFileSync('git', ['-C', checkout, 'fetch', '-q', '--depth', '1', source.repository, commit]);
  execFileSync('git', ['-C', checkout, 'checkout', '-q', 'FETCH_HEAD']);

  const built = buildDatabase(join(checkout, 'flyway', 'sql'), await initSqlJs());
  mkdirSync(outDir, { recursive: true });
  const version: DataVersion = {
    upstreamRepository: source.repository,
    upstreamCommit: commit,
    versaoBaseDado: built.versaoBaseDado,
    buildDate: new Date().toISOString(),
    sha256: createHash('sha256').update(built.bytes).digest('hex'),
  };
  writeFileSync(join(outDir, 'calculadora.db.tmp'), built.bytes);
  renameSync(join(outDir, 'calculadora.db.tmp'), join(outDir, 'calculadora.db'));
  writeFileSync(join(outDir, 'version.json'), `${JSON.stringify(version, null, 2)}\n`);
  console.log(`${String(built.scripts.length)} scripts aplicados; versão ${built.versaoBaseDado}; ${String(built.bytes.length)} bytes.`);
} catch (error) {
  rmSync(join(outDir, 'calculadora.db.tmp'), { force: true });
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  rmSync(checkout, { recursive: true, force: true });
}
