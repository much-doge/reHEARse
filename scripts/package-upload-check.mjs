#!/usr/bin/env node
/**
 * Package upload structural gate. Run for the package being uploaded, not for
 * historical packages whose manifests may predate the current importer.
 *
 * Usage:
 *   pnpm package:check -- apps/protefl-center/content/<package-directory>
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";

const args = process.argv.slice(2).filter((value) => value !== "--");
const target = args[0];
if (!target) {
  console.error("usage: pnpm package:check -- apps/protefl-center/content/<package-directory>");
  process.exit(2);
}

const directory = resolve(process.cwd(), target);
const manifestPath = resolve(directory, "package-manifest.json");
const verifier = resolve(process.cwd(), "apps/protefl-center/scripts/verify-diagnostic-package.py");

let manifest;
try {
  manifest = JSON.parse(await readFile(manifestPath, "utf8"));
} catch (error) {
  console.error(`package:check: cannot read ${manifestPath}: ${error.message}`);
  process.exit(1);
}

const verified = spawnSync("python3", [verifier, directory], { encoding: "utf8" });
if (verified.status !== 0) {
  process.stdout.write(verified.stdout ?? "");
  process.stderr.write(verified.stderr ?? "");
  console.error("package:check: structural verifier failed");
  process.exit(verified.status ?? 1);
}
process.stdout.write(verified.stdout ?? "");

const sourceFiles = Array.isArray(manifest.sourceFiles) ? manifest.sourceFiles : [];
const audioFiles = sourceFiles.filter((file) => /\.(mp3|m4a|ogg|wav)$/i.test(file.path ?? ""));
if (audioFiles.length === 0) {
  console.error("package:check: no audio source file in package-manifest.json sourceFiles");
  process.exit(1);
}

for (const file of audioFiles) {
  const path = resolve(directory, file.path);
  let bytes;
  try {
    bytes = await readFile(path);
  } catch (error) {
    console.error(`package:check: missing audio source ${file.path}: ${error.message}`);
    process.exit(1);
  }
  const digest = createHash("sha256").update(bytes).digest("hex");
  if (bytes.byteLength !== file.bytes || digest !== file.sha256) {
    console.error(
      `package:check: manifest mismatch for ${file.path}: ` +
        `manifest=${file.bytes}/${file.sha256} actual=${bytes.byteLength}/${digest}`,
    );
    process.exit(1);
  }
  const info = await stat(path);
  console.log(
    `package:check: audio ${file.path} ${info.size} bytes sha256=${digest}`,
  );
}

console.log(
  `package:check: ${manifest.package} v${manifest.version} passed structural and local audio checks`,
);
