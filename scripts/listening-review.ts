// Run locally with tsx. Never serve the generated file from a web root.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { diagnosticPackage, diagnosticPackagePath } from "../apps/protefl-center/src/application/diagnostic-package";
import { listeningTimelineV1 } from "../apps/protefl-center/src/application/listening-landmarks";
import { listeningPart, playbackClips, promptStart } from "../apps/protefl-center/src/application/listening-timeline";
import type { PlaybackItem } from "../apps/protefl-center/src/application/listening-session";

const forms = [...new Set(readFileSync("docs/lfl199/boundaries.tsv", "utf8").trim().split("\n").slice(1).map(line => line.split("\t")[0]))];
const assets = forms.map(code => {
  const descriptor = diagnosticPackage(code)!;
  const root = diagnosticPackagePath(code)!;
  const media = join(root, descriptor.files.listeningAudio);
  const bytes = readFileSync(media);
  const hash = createHash("sha256").update(bytes).digest("hex");
  if (hash !== descriptor.listeningAudioObject?.sha256 || bytes.length !== descriptor.listeningAudioObject.sizeBytes) throw Error(code + " media mismatch");
  const raw = readFileSync(join(root, descriptor.files.listeningQuestionMap));
  const map = createHash("sha256").update(raw).digest("hex");
  const items = listeningTimelineV1<PlaybackItem>(JSON.parse(raw.toString()).questions, map);
  const duration = JSON.parse(readFileSync(join(root, descriptor.files.listeningPauses), "utf8")).audioDurationMs;
  const cuts = new Map<number, string[]>();
  function add(ms: number | undefined, label: string) {
    if (ms === undefined) return;
    if (!Number.isInteger(ms) || ms < 0 || ms > duration) throw Error(code + " invalid boundary");
    cuts.set(ms, [...(cuts.get(ms) ?? []), label]);
  }
  for (const item of items) {
    const part = "Part " + listeningPart(item);
    const q = "Q" + item.question;
    add(item.instructions?.startMs, part + " directions");
    add(item.instructions?.exampleStartMs, part + " example");
    add(item.instructions?.exampleEndMs, part + " example ends");
    if (item.sharedEndMs !== undefined) {
      add(item.contextStartMs, q + " group starts");
      add(item.sharedEndMs, q + " group ends");
    }
    add(promptStart(item), q + (item.groupType === "question" ? " exchange" : " prompt"));
    if (item.groupType === "question") add(item.spokenQuestionClipStartMs, q + " spoken cue");
    add(item.questionAudioEndMs, q + " audio ends");
    add(item.answerWindowStartMs, q + " response opens");
    add(item.answerWindowEndMs, q + " response closes");
  }
  add(items.at(-1)!.answerWindowEndMs, "Closing starts");
  add(duration, "Recording ends");
  const points = [...cuts].sort(([a], [b]) => a - b);
  const policy = createHash("sha256").update(JSON.stringify(points)).digest("hex");
  const retakes = items.filter(item => item.groupType !== "question").map(item => ({
    question: item.question, part: listeningPart(item), prompt: promptStart(item),
    clips: playbackClips(items, item, true), end: item.questionAudioEndMs,
  }));
  return { code, hash, map, policy, retakes, src: pathToFileURL(media).href, points };
});
const dir = ".secrets/listening-review";
mkdirSync(dir, { recursive: true, mode: 0o700 });
const template = readFileSync("scripts/listening-review.html", "utf8");
writeFileSync(join(dir, "index.html"), template.replace("/*ASSETS*/[]", () => JSON.stringify(assets).replaceAll("<", "\\u003c")), { mode: 0o600 });
console.log(assets.length, "forms,", assets.reduce((n, form) => n + form.points.length, 0), "distinct boundaries");
