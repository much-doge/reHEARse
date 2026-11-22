import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";

import { createAskMikoProvider } from "@/adapters/feedback/ask-miko-provider-factory";
import { askMikoTeaserTurn, readAskMikoTeaser } from "@/adapters/feedback/ask-miko-teaser-store";
import type { AskMikoTeaserRequest } from "@/application/ask-miko";
import { isSameOriginRequest } from "@/lib/same-origin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store, max-age=0", "Vary": "Cookie" };
const teaserCookieName = "ask_miko_teaser_session";
const messageSchema = z.object({ contractVersion: z.literal("ask-miko-teaser-request.v1"), messageText: z.string().trim().min(1).max(4000), retryMessageId: z.uuid().optional() });

function teaserSessionHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function GET() {
  try {
    const token = (await cookies()).get(teaserCookieName)?.value;
    const hash = token && /^[A-Za-z0-9_-]{40,48}$/.test(token) ? teaserSessionHash(token) : null;
    return Response.json({ teaser: await readAskMikoTeaser(hash) }, { headers });
  } catch { return Response.json({ error: "teaser_unavailable" }, { status: 503, headers }); }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "origin_rejected" }, { status: 403, headers });
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > 12_000) return Response.json({ error: "invalid_request" }, { status: 413, headers });
    let value: unknown;
    try { value = JSON.parse(raw); } catch { return Response.json({ error: "invalid_request" }, { status: 400, headers }); }
    const parsed = messageSchema.safeParse(value);
    if (!parsed.success) return Response.json({ error: "invalid_request" }, { status: 400, headers });
    const teaserRequest: AskMikoTeaserRequest = parsed.data;
    const cookieStore = await cookies();
    let token = cookieStore.get(teaserCookieName)?.value;
    if (!token || !/^[A-Za-z0-9_-]{40,48}$/.test(token)) {
      token = randomBytes(32).toString("base64url");
      cookieStore.set(teaserCookieName, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.SESSION_COOKIE_SECURE !== "false", path: "/" });
    }
    const model = process.env.OPENAI_MODEL?.trim() ?? "";
    const teaser = await askMikoTeaserTurn(teaserSessionHash(token), teaserRequest.messageText, createAskMikoProvider, model, teaserRequest.retryMessageId);
    if (teaser.errorCode) return Response.json({ teaser, error: teaser.errorCode }, { status: 503, headers });
    return Response.json({ teaser }, { headers });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "teaser_limit_reached") return Response.json({ error: code }, { status: 409, headers });
    if (code === "retry_required") return Response.json({ error: code }, { status: 409, headers });
    if (code === "retry_unavailable") return Response.json({ error: code }, { status: 409, headers });
    return Response.json({ error: "teaser_unavailable" }, { status: 503, headers });
  }
}
