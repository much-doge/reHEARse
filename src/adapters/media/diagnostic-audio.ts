import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";

import { diagnosticPackage, diagnosticPackagePath, type DiagnosticPackageDescriptor } from "@protefl/application/diagnostic-package";

import { readProtectedAudioConfig, readS3MediaConfig, type S3MediaConfig } from "./s3-config";
import { S3CompatibleMediaStore, createPublicMediaUrl } from "./s3-media-store";

/**
 * LFL-160 option B — diagnostic listening audio delivery.
 *
 * The authenticated route keeps the session/assignment/attempt/Listening-state
 * checks; this module only decides where the bytes come from. When the package
 * descriptor names a private object, ranged bytes are streamed from object
 * storage. Otherwise the bundled file is streamed from disk by range. The whole
 * asset is never read into memory, on either path.
 */

export type DiagnosticAudioDelivery = {
  status: 200 | 206 | 416;
  contentType: string;
  contentLength?: number;
  contentRange?: string;
  body: ReadableStream<Uint8Array> | null;
  provider: "s3" | "bundled";
};

type ObjectReader = Pick<S3CompatibleMediaStore, "readObject">;

const RANGE_PATTERN = /^bytes=(\d+)-(\d*)$/;

export function diagnosticAudioContentType(file: string) {
  return file.toLowerCase().endsWith(".mp3") ? "audio/mpeg" : "audio/mp4";
}

/**
 * Option A (D071): when the package audio already lives in the public media
 * bucket, the authenticated route can hand the browser a direct URL instead of
 * relaying bytes. This is what keeps a class off the host's uplink: the media
 * is served by the storage/CDN path, not by the app.
 *
 * The route still performs every access check first; the URL only decides where
 * the bytes come from afterwards. Returns null when the object is not in the
 * public media bucket, so the caller falls back to the streaming proxy.
 */
export function diagnosticAudioRedirectUrl(
  code: string,
  environment: NodeJS.ProcessEnv = process.env,
): string | null {
  const descriptor = diagnosticPackage(code);
  const object = descriptor?.listeningAudioObject;
  if (!descriptor || !object) return null;
  let config: S3MediaConfig;
  try {
    config = readS3MediaConfig(environment);
  } catch {
    return null;
  }
  if (config.deliveryMode !== "public") return null;
  try {
    return createPublicMediaUrl(config, object.storageKey);
  } catch {
    return null;
  }
}

/** Parse an HTTP Range header against a known length. `null` means "serve all". */
export function resolveAudioRange(
  rangeHeader: string | null,
  sizeBytes: number,
): { start: number; end: number } | "unsatisfiable" | null {
  if (!rangeHeader) return null;
  const match = rangeHeader.trim().match(RANGE_PATTERN);
  if (!match) return null;
  const start = Number(match[1]);
  const requestedEnd = match[2] ? Number(match[2]) : sizeBytes - 1;
  const end = Math.min(requestedEnd, sizeBytes - 1);
  if (!Number.isFinite(start) || start >= sizeBytes || start > end) return "unsatisfiable";
  return { start, end };
}

export async function openDiagnosticAudio(
  code: string,
  rangeHeader: string | null,
  environment: NodeJS.ProcessEnv = process.env,
  store: ObjectReader | null = null,
): Promise<DiagnosticAudioDelivery | null> {
  const descriptor = diagnosticPackage(code);
  if (!descriptor) return null;
  return openDiagnosticAudioForDescriptor(descriptor, rangeHeader, environment, store);
}

export async function openDiagnosticAudioForDescriptor(
  descriptor: DiagnosticPackageDescriptor,
  rangeHeader: string | null,
  environment: NodeJS.ProcessEnv = process.env,
  store: ObjectReader | null = null,
): Promise<DiagnosticAudioDelivery | null> {
  const contentType = diagnosticAudioContentType(descriptor.files.listeningAudio);
  const object = descriptor.listeningAudioObject;
  if (object) {
    const mediaStore = store ?? new S3CompatibleMediaStore(readProtectedAudioConfig(environment));
    // Deliberately no fallback to a bundled copy: a package is either external
    // and reachable or it is not served at all. A silent fallback would serve
    // bytes the attempt was not pinned to.
    const ranged = await mediaStore.readObject(object.storageKey, rangeHeader);
    return {
      status: ranged.contentRange ? 206 : rangeHeader ? 206 : 200,
      contentType: ranged.contentType ?? contentType,
      contentLength: ranged.contentLength,
      contentRange: ranged.contentRange,
      body: ranged.body as ReadableStream<Uint8Array>,
      provider: "s3",
    };
  }
  const root = diagnosticPackagePath(descriptor.code);
  if (!root) return null;
  const file = join(/*turbopackIgnore: true*/ root, descriptor.files.listeningAudio);
  let sizeBytes: number;
  try {
    const info = await stat(file);
    if (!info.isFile()) return null;
    sizeBytes = info.size;
  } catch {
    return null;
  }
  const range = resolveAudioRange(rangeHeader, sizeBytes);
  if (range === "unsatisfiable") {
    return { status: 416, contentType, contentRange: `bytes */${sizeBytes}`, body: null, provider: "bundled" };
  }
  const start = range ? range.start : 0;
  const end = range ? range.end : sizeBytes - 1;
  return {
    status: range ? 206 : 200,
    contentType,
    contentLength: end - start + 1,
    contentRange: range ? `bytes ${start}-${end}/${sizeBytes}` : undefined,
    body: Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream<Uint8Array>,
    provider: "bundled",
  };
}
