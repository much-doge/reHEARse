import { describe, expect, it } from "vitest";

import { readProtectedAudioConfig } from "./s3-config";

const publicEnvironment: NodeJS.ProcessEnv = {
  NODE_ENV: "production",
  OBJECT_STORAGE_REGION: "us-west-000",
  OBJECT_STORAGE_ENDPOINT: "https://s3.us-west-000.backblazeb2.com",
  OBJECT_STORAGE_BUCKET: "najala-dumpster",
  OBJECT_STORAGE_ACCESS_KEY_ID: "public-key-id",
  OBJECT_STORAGE_SECRET_ACCESS_KEY: "public-key",
  OBJECT_STORAGE_PREFIX: "rehearse/media",
  MEDIA_DELIVERY_MODE: "public",
  PUBLIC_MEDIA_BASE_URL: "https://archive.najala.org/file/najala-dumpster/rehearse/media",
  TEST_CENTER_AUDIO_REGION: "us-west-004",
  TEST_CENTER_AUDIO_ENDPOINT: "https://s3.us-west-004.backblazeb2.com",
  TEST_CENTER_AUDIO_BUCKET: "rehearse-protected-audio",
  TEST_CENTER_AUDIO_ACCESS_KEY_ID: "protected-key-id",
  TEST_CENTER_AUDIO_SECRET_ACCESS_KEY: "protected-key",
  TEST_CENTER_AUDIO_PREFIX: "rehearse/media",
};

describe("readProtectedAudioConfig", () => {
  it("reads the dedicated private bucket, never the public activity bucket", () => {
    const config = readProtectedAudioConfig(publicEnvironment);
    expect(config.bucket).toBe("rehearse-protected-audio");
    expect(config.deliveryMode).toBe("private");
    expect(config.publicBaseUrl).toBeUndefined();
    expect(config.accessKeyId).toBe("protected-key-id");
  });

  it("refuses to build a config from the public activity bucket alone", () => {
    expect(() => readProtectedAudioConfig({ ...publicEnvironment, TEST_CENTER_AUDIO_BUCKET: undefined })).toThrow(
      "TEST_CENTER_AUDIO_BUCKET is not configured",
    );
  });

  it("does not accept public delivery mode for protected audio", () => {
    const config = readProtectedAudioConfig({ ...publicEnvironment, TEST_CENTER_AUDIO_BUCKET: "rehearse-protected-audio" });
    expect(config.deliveryMode).toBe("private");
  });

  it("rejects a non-https endpoint in production", () => {
    expect(() => readProtectedAudioConfig({ ...publicEnvironment, TEST_CENTER_AUDIO_ENDPOINT: "http://127.0.0.1:5055" })).toThrow();
  });
});
