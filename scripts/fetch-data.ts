#!/usr/bin/env node

// Downloads the latest data-* GitHub Release and extracts the database,
// version record, references and licenses into the local data/ directory.
//
// Usage: node scripts/fetch-data.ts [commit]
//
// If a commit argument is given, downloads that specific data-<commit> release.
// Otherwise downloads the latest data-* release.

import {
  copyFileSync,
  cpSync,
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { execSync } from "node:child_process";

// ── Types ──────────────────────────────────────────────────────────────────

interface ReleaseAsset {
  name: string;
  url: string;
}

// ── Helpers ────────────────────────────────────────────────────────────────

/** Run a shell command and return its stdout (trimmed). */
function run(cmd: string): string {
  return execSync(cmd, { encoding: "utf-8" }).trim();
}

/** Extract a ZIP file: .NET ZipFile via PowerShell on Windows, the system unzip elsewhere. */
function unzip(zipPath: string, destDir: string): void {
  // Remove destination first (ExtractToDirectory fails if files exist).
  rmSync(destDir, { recursive: true, force: true });
  mkdirSync(destDir, { recursive: true });
  const comando = process.platform === 'win32'
    ? `powershell -NoProfile -Command "Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::ExtractToDirectory('${zipPath.replace(/'/g, "''")}', '${destDir.replace(/'/g, "''")}')"`
    : `unzip -q -o '${zipPath.replace(/'/g, "'\\''")}' -d '${destDir.replace(/'/g, "'\\''")}'`;
  const result = run(comando);
  if (result.trim()) {
    console.log("unzip output:", result);
  }
}

/** Download a URL to a local file using fetch + stream. */
async function downloadUrl(url: string, dest: string): Promise<void> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN ?? ""}` },
  });
  if (!res.ok || !res.body) {
    throw new Error(`HTTP ${String(res.status)} for ${url}`);
  }
  const ws = createWriteStream(dest);
  await pipeline(res.body as unknown as NodeJS.ReadableStream, ws);
}

// ── Main ───────────────────────────────────────────────────────────────────

const targetCommit = process.argv[2] ?? null;
const repo = process.env.GITHUB_REPOSITORY ?? "vcasadei/calculanf";

// Resolve the release tag.
let releaseTag: string;
if (targetCommit) {
  releaseTag = `data-${targetCommit}`;
} else {
  const latest = run('gh release list --limit 1 --json tagName -q ".[0].tagName"');
  if (!latest || !latest.startsWith("data-")) {
    console.error("No data-* release found.");
    process.exit(1);
  }
  releaseTag = latest;
}

console.log(`Fetching release: ${releaseTag}`);

// Create a temp directory for downloads.
const tmpDir = join(process.cwd(), ".tmp-fetch");
if (existsSync(tmpDir)) rmSync(tmpDir, { recursive: true, force: true });
mkdirSync(tmpDir, { recursive: true });

try {
  // Get asset info via gh CLI.
  const releaseJson = run(
    `gh release view "${releaseTag}" --repo "${repo}" --json assets`
  );
  const parsed = JSON.parse(releaseJson) as { assets: ReleaseAsset[] };
  const assetsRaw = parsed.assets;

  const assetsMap = new Map<string, string>();
  for (const a of assetsRaw) {
    assetsMap.set(a.name, a.url);
  }

  const expectedAssets = [
    "calculadora.db.zip",
    "references.zip",
    "licenses.zip",
    "version.json",
  ];
  for (const name of expectedAssets) {
    if (!assetsMap.has(name)) {
      console.error(
        `Asset "${name}" not found in release ${releaseTag}.`
      );
      process.exit(1);
    }
  }

  // Download each asset.
  for (const [name, url] of assetsMap) {
    if (!expectedAssets.includes(name)) continue;
    const dest = join(tmpDir, name);
    if (!existsSync(dest)) {
      console.log(`Downloading ${name}...`);
      await downloadUrl(url, dest);
    }
  }

  // Create the data/ directory.
  const dataDir = join(process.cwd(), "data");
  mkdirSync(dataDir, { recursive: true });

  // Extract calculadora.db (to a temp dir, then move).
  const dbZip = join(tmpDir, "calculadora.db.zip");
  if (existsSync(dbZip)) {
    const dbExtract = join(tmpDir, "extract-db");
    unzip(dbZip, dbExtract);
    for (const f of readdirSync(dbExtract)) {
      copyFileSync(join(dbExtract, f), join(dataDir, f));
    }
    rmSync(dbExtract, { recursive: true, force: true });
    console.log("Extracted calculadora.db");
  }

  // Copy version.json.
  const versionJson = join(tmpDir, "version.json");
  if (existsSync(versionJson)) {
    writeFileSync(join(dataDir, "version.json"), readFileSync(versionJson, "utf-8"));
    console.log("Extracted version.json");
  }

  // Extract references (to a temp dir, then move, flattening one level).
  const refsZip = join(tmpDir, "references.zip");
  if (existsSync(refsZip)) {
    const refsExtract = join(tmpDir, "extract-refs");
    unzip(refsZip, refsExtract);
    const refsDest = join(dataDir, "references");
    if (existsSync(refsDest)) rmSync(refsDest, { recursive: true, force: true });
    mkdirSync(refsDest, { recursive: true });
    // The zip may contain a top-level "references/" dir; flatten it.
    const entries = readdirSync(refsExtract);
    const firstEntry = entries[0];
    const sourceDir =
      entries.length === 1 && firstEntry && readdirSync(join(refsExtract, firstEntry)).length > 0
        ? join(refsExtract, firstEntry)
        : refsExtract;
    for (const f of readdirSync(sourceDir)) {
      cpSync(join(sourceDir, f), join(refsDest, f), { recursive: true });
    }
    rmSync(refsExtract, { recursive: true, force: true });
    console.log("Extracted references");
  }

  // Extract licenses (to a temp dir, then move).
  const licZip = join(tmpDir, "licenses.zip");
  if (existsSync(licZip)) {
    const licExtract = join(tmpDir, "extract-lic");
    unzip(licZip, licExtract);
    const licDest = join(dataDir, "LICENSES");
    if (existsSync(licDest)) rmSync(licDest, { recursive: true, force: true });
    for (const f of readdirSync(licExtract)) {
      cpSync(join(licExtract, f), join(licDest, f), { recursive: true });
    }
    rmSync(licExtract, { recursive: true, force: true });
    console.log("Extracted licenses");
  }

  console.log(`Done. Release ${releaseTag} extracted to data/`);
} finally {
  // Clean up temp directory.
  if (existsSync(tmpDir)) rmSync(tmpDir, { recursive: true, force: true });
}
