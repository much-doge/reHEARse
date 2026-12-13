#!/usr/bin/env node
/**
 * Verify that the exact Test Center audio object exists outside the app server.
 *
 * Usage:
 *   pnpm package:audio-object -- \
 *     --key rehearse/media/test-center/<32-hex>/<file> \
 *     --sha256 <64-hex> \
 *     --bytes <positive integer>
 *
 * Requires the approved object-store environment used by the running app:
 * OBJECT_STORAGE_ENDPOINT, OBJECT_STORAGE_REGION, OBJECT_STORAGE_BUCKET,
 * OBJECT_STORAGE_ACCESS_KEY_ID, OBJECT_STORAGE_SECRET_ACCESS_KEY.
 */
import { createHash } from "node:crypto";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";

function arg(name) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

const key = arg("key");
const expectedSha256 = arg("sha256");
const expectedBytes = Number(arg("bytes"));
if (!key || !/^rehearse\/media\/test-center\/[0-9a-f]{32}\/[^/]+$/.test(key)) {
  console.error("package:audio-object: --key must match rehearse/media/test-center/<32-hex>/<file>");
  process.exit(2);
}
if (!expectedSha256 || !/^[0-9a-f]{64}$/.test(expectedSha256)) {
  console.error("package:audio-object: --sha256 must be 64 lowercase hex characters");
  process.exit(2);
}
if (!Number.isInteger(expectedBytes) || expectedBytes <= 0) {
  console.error("package:audio-object: --bytes must be a positive integer");
  process.exit(2);
}

const required = [
  "OBJECT_STORAGE_ENDPOINT",
  "OBJECT_STORAGE_REGION",
  "OBJECT_STORAGE_BUCKET",
  "OBJECT_STORAGE_ACCESS_KEY_ID",
  "OBJECT_STORAGE_SECRET_ACCESS_KEY",
];
const missing = required.filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`package:audio-object: missing environment: ${missing.join(", ")}`);
  process.exit(2);
}

const client = new S3Client({
  region: process.env.OBJECT_STORAGE_REGION,
  endpoint: process.env.OBJECT_STORAGE_ENDPOINT,
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.OBJECT_STORAGE_ACCESS_KEY_ID,
    secretAccessKey: process.env.OBJECT_STORAGE_SECRET_ACCESS_KEY,
  },
});

try {
  const result = await client.send(
    new GetObjectCommand({ Bucket: process.env.OBJECT_STORAGE_BUCKET, Key: key }),
  );
  const bytes = await result.Body.transformToByteArray();
  const digest = createHash("sha256").update(bytes).digest("hex");
  if (bytes.byteLength !== expectedBytes || digest !== expectedSha256) {
    console.error(
      `package:audio-object: mismatch key=${key} expected=${expectedBytes}/${expectedSha256} ` +
        `actual=${bytes.byteLength}/${digest}`,
    );
    process.exit(1);
  }
  console.log(
    `package:audio-object: verified key=${key} bytes=${bytes.byteLength} sha256=${digest}`,
  );
} catch (error) {
  console.error(
    `package:audio-object: ${error.name ?? "Error"} ` +
      `${error.$metadata?.httpStatusCode ?? ""} ${error.message ?? ""}`.trim(),
  );
  process.exit(1);
}
