import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import { clips, selectionVariant } from "./station-player";

it("preserves the approved Gado-gado PCM and isolates the 13 cues", () => {
  const wav = readFileSync("public/gado-gado-v1.wav");
  expect(createHash("sha256").update(wav).digest("hex")).toBe("7f12adc6e3acefc0a6d77343c3e26ce58933fde369d06b05526216d7debcb65a");
  expect(wav.readUInt32LE(24)).toBe(48000);
  expect(Object.keys(clips)).toHaveLength(13);
  let end = 0;
  const fingerprints = new Set<string>();
  for (const [start, count] of Object.values(clips)) {
    expect(start).toBeGreaterThanOrEqual(end);
    end = start + count;
    const samples = wav.subarray(44 + 2 * start, 44 + 2 * end);
    expect(samples.length).toBe(2 * count);
    fingerprints.add(createHash("sha256").update(samples).digest("hex"));
    expect(wav.subarray(44 + 2 * end, 44 + 2 * (end + 960)).equals(Buffer.alloc(1920))).toBe(true);
  }
  expect(fingerprints.size).toBe(13);
});

it("opens with the original selection and varies each following press", () => {
  expect(selectionVariant(-1, .9)).toBe(0);
  for (const last of [0, 1, 2]) {
    const choices = [0, .999].map(random => selectionVariant(last, random));
    expect(choices.sort()).toEqual([0, 1, 2].filter(index => index !== last));
  }
});
