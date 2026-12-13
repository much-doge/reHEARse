#!/usr/bin/env node
/**
 * Refresh a package manifest's sourceFiles list from the package directory.
 * Use only before publication; published package manifests are immutable.
 *
 * Usage:
 *   pnpm package:manifest -- apps/protefl-center/content/<package-directory> [--write]
 */
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";

const args = process.argv.slice(2).filter((value) => value !== "--");
const target = args.find((value) => !value.startsWith("--"));
const write = args.includes("--write");
if (!target) {
  console.error("usage: pnpm package:manifest -- <package-directory> [--write]");
  process.exit(2);
}

const directory = resolve(process.cwd(), target);
const manifestPath = join(directory, "package-manifest.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));

async function files(root, current = root) {
  const entries = await readdir(current, { withFileTypes: true });
  const found = [];
  for (const entry of entries) {
    if (entry.name === "package-manifest.json" || entry.name === ".gitkeep") continue;
    const path = join(current, entry.name);
    if (entry.isDirectory()) found.push(...(await files(root, path)));
    else if (entry.isFile()) found.push(relative(root, path));
  }
  return found.sort();
}

const paths = await files(directory);
const sourceFiles = [];
for (const path of paths) {
  const bytes = await readFile(join(directory, path));
  sourceFiles.push({
    path,
    bytes: bytes.byteLength,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  });
}

const current = JSON.stringify(manifest.sourceFiles ?? []);
const next = JSON.stringify(sourceFiles);
if (current === next) {
  console.log(`package:manifest: ${manifest.package} already current (${sourceFiles.length} files)`);
  process.exit(0);
}

console.log(`package:manifest: ${manifest.package} sourceFiles differ`);
if (!write) {
  console.error("package:manifest: rerun with --write after confirming this is a pre-publication package");
  process.exit(1);
}
manifest.sourceFiles = sourceFiles;
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`package:manifest: wrote ${sourceFiles.length} files to ${manifestPath}`);
