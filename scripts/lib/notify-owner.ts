import { readFileSync } from 'node:fs';

/** One TypeScript source and the upstream files it ports. */
export interface PortedFile {
  source: string;
  ports: string[];
}

/**
 * Checks whether any changed upstream file matches a ported-file pattern.
 * Uses simple glob matching: `*` matches any segment, `**` matches all.
 */
export function globMatch(pattern: string, path: string): boolean {
  // Escape regex special chars except * and ?
  const regex = pattern
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*/g, '___STARSTAR___')
    .replace(/\*/g, '[^/]*')
    .replace(/___STARSTAR___/g, '.*');
  return new RegExp(`^${regex}$`).test(path);
}

/**
 * Reads `scripts/ported-files.json` and returns the list of
 * upstream Java file patterns.
 */
export function getPortedPatterns(): PortedFile[] {
  return JSON.parse(readFileSync('scripts/ported-files.json', 'utf8')) as PortedFile[];
}

/**
 * Finds ported Java files that changed between the last published commit
 * and the current one.
 * @param changedFiles - List of changed file paths (from git diff or API).
 * @param lastCommit - The older commit (exclusive), or `null` to skip.
 * @returns Ported files that match the changed ones.
 */
export function findChangedPortedFiles(
  changedFiles: string[],
  lastCommit: string | null
): string[] {
  if (lastCommit === null) return [];
  const patterns = getPortedPatterns().flatMap((f) => f.ports);
  return changedFiles.filter((file) => patterns.some((p) => globMatch(p, file)));
}
