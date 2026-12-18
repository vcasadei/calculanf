/**
 * Reads the "Ports:" header comments of the engine and data sources, which name the upstream
 * Java files each TypeScript file reproduces. The list feeds `scripts/ported-files.json`,
 * which the refresh workflow uses to tell the owner when a ported file changed upstream.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, posix, relative, sep } from 'node:path';

/** One TypeScript source and the upstream files it ports. */
export interface PortedFile {
  /** Source path with `/`, e.g. `src/engine/calculo.ts`. */
  source: string;
  /** Upstream paths from the repository root; may contain `*` globs. */
  ports: string[];
}

const UPSTREAM_ROOT = 'src/main/java/';

/**
 * Extracts the upstream paths of one source's "Ports:" header. Entries are separated by
 * commas or line breaks; text in parentheses is a note. A name without the
 * `src/main/java/` prefix is relative to the folder of the previous full path.
 * @param text - The TypeScript source.
 * @returns The paths in order, or an empty list when there is no header.
 */
export function parsePorts(text: string): string[] {
  const match = /\* Ports: ([\s\S]*?)\*\//.exec(text);
  if (match?.[1] === undefined) return [];
  const block = match[1]
    .split('\n')
    .map((line) => line.replace(/^\s*\*\s?/, ''))
    .join(' ')
    .replace(/\([^)]*\)/g, ' ');
  const paths: string[] = [];
  let folder = '';
  for (const raw of block.split(/[,\s]+/)) {
    const entry = raw.trim();
    if (!entry.endsWith('.java')) continue;
    const full = entry.startsWith(UPSTREAM_ROOT) ? entry : posix.join(folder, entry);
    if (entry.startsWith(UPSTREAM_ROOT)) folder = posix.dirname(entry);
    paths.push(full);
  }
  return paths;
}

/**
 * Lists every non-test `.ts` source under the given folders with its ported files.
 * @param folders - Folders such as `src/engine` and `src/data`.
 * @returns Sources that have a "Ports:" header, sorted by path.
 */
export function collectPortedFiles(folders: readonly string[]): PortedFile[] {
  const found: PortedFile[] = [];
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (name.endsWith('.ts') && !name.endsWith('.test.ts')) {
        const ports = parsePorts(readFileSync(full, 'utf8'));
        if (ports.length > 0) found.push({ source: relative('.', full).split(sep).join('/'), ports });
      }
    }
  };
  for (const folder of folders) walk(folder);
  return found.sort((a, b) => a.source.localeCompare(b.source));
}

/** Folders whose sources are ports of upstream code. */
export const PORTED_FOLDERS = ['src/engine', 'src/data'] as const;
