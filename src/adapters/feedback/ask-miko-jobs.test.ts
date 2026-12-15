import { it, expect, vi } from "vitest";
import { askMikoTeaserTurn, readAskMikoTeaser } from "./ask-miko-teaser-store";
import { randomBytes } from "node:crypto";

it.skipIf(process.env.MIKO_ISOLATED_TEST !== "yes")("durably accepts a visitor turn and charges once after worker recovery", async () => {
  const session = randomBytes(32).toString("hex");
  const answer = vi.fn().mockRejectedValueOnce(new Error("temporary")).mockResolvedValue({ contractVersion: "ask-miko-provider-reply.v1", replyText: "Done" });
  const view = await askMikoTeaserTurn(session, "Hello", { answer }, "test", undefined, true);
  expect(answer).not.toHaveBeenCalled();
  expect(view.exchangeCount).toBe(0);
  const { processMikoJob } = await import("./ask-miko-worker");
  await Promise.all([processMikoJob({ answer }), processMikoJob({ answer })]);
  expect(answer).toHaveBeenCalledTimes(1);
  await new Promise(resolve => setTimeout(resolve, 2200));
  await processMikoJob({ answer });
  expect((await readAskMikoTeaser(session)).exchangeCount).toBe(1);
  expect((await readAskMikoTeaser(session)).messages.map(m => m.messageText)).toEqual(["Hello", "Done"]);
});

it.skipIf(process.env.MIKO_ISOLATED_TEST !== "yes")("stops after two failures and exposes a retry for the same saved message", async () => {
  const { generationView } = await import("./ask-miko-jobs");
  const { processMikoJob } = await import("./ask-miko-worker");
  const session = randomBytes(32).toString("hex");
  const answer = vi.fn().mockRejectedValue(new Error("offline"));
  const view = await askMikoTeaserTurn(session, "Help", {answer}, "test", undefined, true);
  expect((await generationView(view)).retryMessageId).toBeUndefined();
  await processMikoJob({answer});
  await new Promise(resolve => setTimeout(resolve, 2200));
  await processMikoJob({answer});
  expect(await processMikoJob({answer})).toBe(false);
  const failed = await generationView(await readAskMikoTeaser(session));
  expect(failed.retryMessageId).toBe(view.messages[0].messageId);
  expect(failed.exchangeCount).toBe(0);
  expect(answer).toHaveBeenCalledTimes(2);
});
