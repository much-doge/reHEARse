/**
 * LFL-160 option-B acceptance harness for Test Center listening audio.
 *
 * Proves, against a real S3-compatible endpoint supplied through the
 * TEST_CENTER_AUDIO_* environment variables (a private bucket), that:
 *   - the object is streamed by byte range,
 *   - head, mid-file seek, open-ended tail and single-byte ranges answer 206
 *     with the expected Content-Range and length,
 *   - a full request answers 200 with the object length,
 *   - a missing object fails closed instead of falling back to a bundled copy,
 *   - the bundled path (packages without `listeningAudioObject`) streams by
 *     range from disk instead of reading the whole asset.
 *
 * Usage:
 *   TEST_CENTER_AUDIO_*=<private bucket> pnpm exec tsx scripts/verify-diagnostic-audio-delivery.ts [package-code]
 *
 * It never writes unless --upload is passed, and --upload refuses to overwrite
 * an existing key; the media store's own preflight enforces that.
 */
import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";

import { diagnosticPackage, diagnosticPackagePath } from "@protefl/application/diagnostic-package";

import { openDiagnosticAudioForDescriptor } from "../src/adapters/media/diagnostic-audio";
import { readProtectedAudioConfig } from "../src/adapters/media/s3-config";
import { S3CompatibleMediaStore } from "../src/adapters/media/s3-media-store";

const code = process.argv[2] ?? "ets-toefl-pbt-2005-05-listening";
const upload = process.argv.includes("--upload");
let failures = 0;

function report(ok: boolean, label: string, detail: string) {
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${label} — ${detail}`);
}

async function main() {
  const descriptor = diagnosticPackage(code);
  if (!descriptor) throw new Error(`unregistered package code: ${code}`);
  const root = diagnosticPackagePath(code);
  if (!root) throw new Error(`package path unavailable: ${code}`);
  const path = join(root, descriptor.files.listeningAudio);
  const sizeBytes = (await stat(path)).size;
  const sha256 = createHash("sha256").update(await readFile(path)).digest("hex");
  const storageKey = `rehearse/media/test-center/${descriptor.directory}/${descriptor.files.listeningAudio}`;
  const config = readProtectedAudioConfig();
  if (config.deliveryMode !== "private") throw new Error("protected audio config must be private");
  console.log(`package=${code} bytes=${sizeBytes} sha256=${sha256.slice(0, 16)}… bucket=${config.bucket} key=${storageKey}`);

  const store = new S3CompatibleMediaStore(config);
  if (upload) {
    await store.uploadFile({ path, storageKey, contentType: "audio/mpeg", sizeBytes, sha256, activitySlug: descriptor.directory });
    console.log("uploaded");
  }

  const external = { ...descriptor, listeningAudioObject: { storageKey, sha256, sizeBytes } };
  const ranges: Array<[string, string, number, number]> = [
    ["head", "bytes=0-65535", 0, 65535],
    ["mid-file seek", `bytes=${16 * 1024 * 1024}-${16 * 1024 * 1024 + 65535}`, 16 * 1024 * 1024, 16 * 1024 * 1024 + 65535],
    ["tail", `bytes=${sizeBytes - 65536}-`, sizeBytes - 65536, sizeBytes - 1],
    ["single byte", "bytes=5000000-5000000", 5000000, 5000000],
  ];
  for (const [label, range, start, end] of ranges) {
    if (start >= sizeBytes) continue;
    const started = Date.now();
    const delivery = await openDiagnosticAudioForDescriptor(external, range);
    const ttfb = Date.now() - started;
    const expected = `bytes ${start}-${end}/${sizeBytes}`;
    report(
      delivery?.status === 206 && delivery.contentRange === expected && delivery.contentLength === end - start + 1 && delivery.provider === "s3",
      `${label} ${range}`,
      `status=${delivery?.status} len=${delivery?.contentLength} range=${delivery?.contentRange} ttfb=${ttfb}ms`,
    );
    await (delivery?.body as ReadableStream<Uint8Array> | null)?.cancel().catch(() => {});
  }

  const full = await openDiagnosticAudioForDescriptor(external, null);
  report(full?.status === 200 && full.contentLength === sizeBytes, "full request", `status=${full?.status} len=${full?.contentLength}`);
  await (full?.body as ReadableStream<Uint8Array> | null)?.cancel().catch(() => {});

  const bundled = await openDiagnosticAudioForDescriptor(descriptor, "bytes=0-1023");
  report(
    bundled?.provider === "bundled" && bundled.status === 206 && bundled.contentLength === 1024 && Boolean(bundled.body),
    "bundled range",
    `provider=${bundled?.provider} status=${bundled?.status} len=${bundled?.contentLength}`,
  );
  await (bundled?.body as ReadableStream<Uint8Array> | null)?.cancel().catch(() => {});

  const missing = { ...external, listeningAudioObject: { storageKey: `rehearse/media/test-center/absent/none.mp3`, sha256, sizeBytes } };
  try {
    await openDiagnosticAudioForDescriptor(missing, "bytes=0-10");
    report(false, "missing object", "served instead of failing closed");
  } catch (error) {
    report(true, "missing object", `failed closed: ${(error as Error).name}`);
  }

  console.log(failures === 0 ? "RESULT: all checks passed" : `RESULT: ${failures} check(s) failed`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("harness error:", error);
  process.exit(2);
});
