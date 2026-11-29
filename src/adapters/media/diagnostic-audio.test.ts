import { stat } from "node:fs/promises";
import { join } from "node:path";

import { diagnosticPackage, diagnosticPackagePath } from "@protefl/application/diagnostic-package";
import { describe, expect, it, vi } from "vitest";

import { diagnosticAudioRedirectUrl, openDiagnosticAudio, openDiagnosticAudioForDescriptor, resolveAudioRange } from "./diagnostic-audio";

const bundledCode = "ets-toefl-pbt-2005-05-listening";
const testEnv: NodeJS.ProcessEnv = { NODE_ENV: "test" };

async function drain(stream: ReadableStream<Uint8Array> | null) {
  if (!stream) return Buffer.alloc(0);
  const chunks: Uint8Array[] = [];
  for await (const chunk of stream as unknown as AsyncIterable<Uint8Array>) chunks.push(chunk);
  return Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)));
}

describe("resolveAudioRange", () => {
  it("treats a missing header as the whole object", () => {
    expect(resolveAudioRange(null, 1000)).toBeNull();
  });
  it("resolves an open-ended range to the last byte", () => {
    expect(resolveAudioRange("bytes=500-", 1000)).toEqual({ start: 500, end: 999 });
  });
  it("clamps a range that runs past the object", () => {
    expect(resolveAudioRange("bytes=900-5000", 1000)).toEqual({ start: 900, end: 999 });
  });
  it("marks a start past the end as unsatisfiable", () => {
    expect(resolveAudioRange("bytes=1000-", 1000)).toBe("unsatisfiable");
    expect(resolveAudioRange("bytes=20-10", 1000)).toBe("unsatisfiable");
  });
  it("ignores malformed headers rather than guessing", () => {
    expect(resolveAudioRange("bytes=abc-", 1000)).toBeNull();
    expect(resolveAudioRange("items=0-10", 1000)).toBeNull();
  });
});

describe("openDiagnosticAudio — bundled package", () => {
  // Every registered package now declares its audio in object storage, so the
  // bundled path is exercised through a descriptor clone without that field.
  const bundled = { ...diagnosticPackage(bundledCode)!, listeningAudioObject: undefined };

  it("declares the shipped packages as external objects", () => {
    const live = diagnosticPackage(bundledCode)!;
    expect(live.listeningAudioObject?.storageKey).toMatch(/^rehearse\/media\/test-center\//);
    expect(live.listeningAudioObject?.sizeBytes).toBeGreaterThan(1_000_000);
    expect(live.listeningAudioObject?.sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it("streams only the requested byte range, not the whole asset", async () => {
    const root = diagnosticPackagePath(bundledCode)!;
    const size = (await stat(join(root, bundled.files.listeningAudio))).size;

    const delivery = await openDiagnosticAudioForDescriptor(bundled, "bytes=0-1023");
    expect(delivery?.provider).toBe("bundled");
    expect(delivery?.status).toBe(206);
    expect(delivery?.contentLength).toBe(1024);
    expect(delivery?.contentRange).toBe(`bytes 0-1023/${size}`);
    expect((await drain(delivery!.body)).byteLength).toBe(1024);
  });

  it("reports the full length for an unqualified request without buffering it", async () => {
    const root = diagnosticPackagePath(bundledCode)!;
    const size = (await stat(join(root, bundled.files.listeningAudio))).size;

    const delivery = await openDiagnosticAudioForDescriptor(bundled, null);
    expect(delivery?.status).toBe(200);
    expect(delivery?.contentLength).toBe(size);
    expect(delivery?.contentRange).toBeUndefined();
    await drain(delivery!.body);
  });

  it("answers an unsatisfiable range with 416 and the resource length", async () => {
    const delivery = await openDiagnosticAudioForDescriptor(bundled, "bytes=999999999-");
    expect(delivery?.status).toBe(416);
    expect(delivery?.body).toBeNull();
    expect(delivery?.contentRange).toMatch(/^bytes \*\/\d+$/);
  });

  it("derives the content type from the package file", async () => {
    const m4a = diagnosticPackage("ets-volume3-practice-test-a")!;
    const delivery = await openDiagnosticAudioForDescriptor({ ...m4a, listeningAudioObject: undefined }, "bytes=0-0");
    expect(delivery?.contentType).toBe("audio/mp4");
  });

  it("returns null for an unregistered package code", async () => {
    expect(await openDiagnosticAudio("not-a-package", null)).toBeNull();
  });
});

describe("openDiagnosticAudio — private object storage", () => {
  const external = {
    ...diagnosticPackage(bundledCode)!,
    listeningAudioObject: { storageKey: "rehearse/media/test-center/x/a.mp3", sha256: "0", sizeBytes: 9000 },
  };

  it("streams the declared object with the caller's range and never falls back to the bundled file", async () => {
    const readObject = vi.fn(async () => ({
      body: new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new Uint8Array(16));
          controller.close();
        },
      }),
      contentLength: 16,
      contentType: "audio/mpeg" as string | undefined,
      contentRange: "bytes 0-15/9000" as string | undefined,
    }));

    const delivery = await openDiagnosticAudioForDescriptor(external, "bytes=0-15", testEnv, { readObject } as never);
    expect(readObject).toHaveBeenCalledWith("rehearse/media/test-center/x/a.mp3", "bytes=0-15");
    expect(delivery?.provider).toBe("s3");
    expect(delivery?.status).toBe(206);
    expect(delivery?.contentRange).toBe("bytes 0-15/9000");
    expect((await drain(delivery!.body)).byteLength).toBe(16);
  });

  it("serves a full request as 200 when the store returns no content range", async () => {
    const readObject = vi.fn(async () => ({
      body: new ReadableStream<Uint8Array>({ start: (controller) => controller.close() }),
      contentLength: 9000,
      contentType: "audio/mpeg" as string | undefined,
      contentRange: undefined,
    }));
    const delivery = await openDiagnosticAudioForDescriptor(external, null, testEnv, { readObject } as never);
    expect(delivery?.status).toBe(200);
    expect(delivery?.contentLength).toBe(9000);
  });

  it("surfaces an unreachable object instead of serving a stale bundled copy", async () => {
    const readObject = vi.fn(async () => {
      throw new Error("NoSuchKey");
    });
    await expect(openDiagnosticAudioForDescriptor(external, "bytes=0-15", testEnv, { readObject } as never)).rejects.toThrow("NoSuchKey");
  });
});

describe("diagnosticAudioRedirectUrl — option A", () => {
  const publicEnv: NodeJS.ProcessEnv = {
    NODE_ENV: "production",
    OBJECT_STORAGE_REGION: "us-west-000",
    OBJECT_STORAGE_ENDPOINT: "https://s3.us-west-000.backblazeb2.com",
    OBJECT_STORAGE_BUCKET: "najala-dumpster",
    OBJECT_STORAGE_ACCESS_KEY_ID: "test",
    OBJECT_STORAGE_SECRET_ACCESS_KEY: "test",
    OBJECT_STORAGE_PREFIX: "rehearse/media",
    MEDIA_DELIVERY_MODE: "public",
    PUBLIC_MEDIA_BASE_URL: "https://archive.najala.org/file/najala-dumpster/rehearse/media",
  };

  it("hands the browser a CDN URL for the pinned object so bytes skip this host", () => {
    const url = diagnosticAudioRedirectUrl(bundledCode, publicEnv);
    const object = diagnosticPackage(bundledCode)!.listeningAudioObject!;
    expect(url).toBe(
      `https://archive.najala.org/file/najala-dumpster/rehearse/media/${object.storageKey.replace("rehearse/media/", "")}`,
    );
  });

  it("returns null for private delivery so the authenticated proxy is used instead", () => {
    expect(diagnosticAudioRedirectUrl(bundledCode, { ...publicEnv, MEDIA_DELIVERY_MODE: "private" })).toBeNull();
  });

  it("returns null for an unregistered package or a package without an object", () => {
    expect(diagnosticAudioRedirectUrl("not-a-package", publicEnv)).toBeNull();
  });
});
