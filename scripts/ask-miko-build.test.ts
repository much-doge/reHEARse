import { expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

it("runs a live Ask Miko turn after compilation in pnpm and Docker builds", () => {
  expect(JSON.parse(readFileSync("package.json", "utf8")).scripts.build).toBe("next build && node scripts/ask-miko-smoke.mjs");
  expect(readFileSync("Dockerfile", "utf8")).toContain("RUN pnpm build");
});

it.each([
  [503, { error: "unavailable" }, 1],
  [200, { teaser: { messages: [{ messageRole: "visitor" }] } }, 1],
  [200, { teaser: { messages: [{ messageRole: "visitor" }, { messageRole: "ask_miko", messageText: " " }] } }, 1],
  [200, { teaser: { messages: [{ messageRole: "visitor" }, { messageRole: "ask_miko", messageText: "SENTINEL" }] } }, 0],
] as const)("verifies the reply, not just HTTP %s", (status, payload, exit) => {
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", `
    globalThis.fetch = async () => Response.json(${JSON.stringify(payload)}, {status: ${status}});
    await import("./scripts/ask-miko-smoke.mjs");`], { encoding: "utf8" });
  expect(result.status).toBe(exit);
  expect(result.stdout + result.stderr).not.toContain("SENTINEL");
});
