import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  diagnosticPackage,
  diagnosticPackageCodes,
  diagnosticPackagePath,
} from "./diagnostic-package";

const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

describe("Test Center package delivery contract", () => {
  it("has unique codes and directories", () => {
    const codes = diagnosticPackageCodes();
    expect(new Set(codes).size).toBe(codes.length);
    const directories = codes.map((code) => diagnosticPackage(code)!.directory);
    expect(new Set(directories).size).toBe(directories.length);
  });

  it.each(diagnosticPackageCodes())(
    "keeps listening audio in an external object with matching source bytes: %s",
    async (code) => {
      const descriptor = diagnosticPackage(code)!;
      if (descriptor.questionCounts.listening === 0) return;

      const audioObject = descriptor.listeningAudioObject;
      expect(audioObject, `${code} must declare listeningAudioObject`).toBeDefined();
      expect(audioObject!.storageKey).toMatch(
        /^rehearse\/media\/test-center\/[0-9a-f]{32}\/[^/]+$/,
      );
      expect(audioObject!.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(audioObject!.sizeBytes).toBeGreaterThan(0);

      const directory = diagnosticPackagePath(code)!;
      const audioPath = join(directory, descriptor.files.listeningAudio);
      const bytes = await readFile(audioPath);
      expect((await stat(audioPath)).size).toBe(audioObject!.sizeBytes);
      expect(sha256(bytes)).toBe(audioObject!.sha256);

      const manifest = JSON.parse(
        await readFile(join(directory, descriptor.files.manifest), "utf8"),
      ) as { sourceFiles: Array<{ path: string; bytes: number; sha256: string }> };
      const entry = manifest.sourceFiles.find(
        (file) => file.path === descriptor.files.listeningAudio,
      );
      expect(entry, `${code} manifest must list ${descriptor.files.listeningAudio}`).toBeDefined();
      expect(entry!.bytes).toBe(audioObject!.sizeBytes);
      expect(entry!.sha256).toBe(audioObject!.sha256);
    },
  );
});
