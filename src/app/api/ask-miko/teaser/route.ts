import { admitPublicRequest } from "@/adapters/identity/public-limit";
import { generationView } from "@/adapters/feedback/ask-miko-jobs";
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

function nextTeaserToken(token: string) {
  return createHash("sha256").update("ask-miko-teaser-session-rotation.v1:").update(token).digest("base64url");
}

function setTeaserCookie(cookieStore: Awaited<ReturnType<typeof cookies>>, token: string, maxAge?: number) {
  cookieStore.set(teaserCookieName, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.SESSION_COOKIE_SECURE !== "false", path: "/", ...(maxAge ? { maxAge } : {}) });
}

function cookieAge(sessionExpiresAt: string | null) {
  if (!sessionExpiresAt) return undefined;
  return Math.max(1, Math.ceil((new Date(sessionExpiresAt).getTime() - Date.now()) / 1000));
}

async function freshSessionToken(cookieStore: Awaited<ReturnType<typeof cookies>>, token: string) {
  let currentToken = token;
  let rotated = false;
  for (let rotations = 0; rotations < 370; rotations += 1) {
    const view = await readAskMikoTeaser(teaserSessionHash(currentToken));
    if (!view.sessionExpired) {
      setTeaserCookie(cookieStore, currentToken, cookieAge(view.sessionExpiresAt));
      return { token: currentToken, view, rotated };
    }
    currentToken = nextTeaserToken(currentToken);
    rotated = true;
  }
  throw new Error("teaser_unavailable");
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(teaserCookieName)?.value;
    const validToken = token && /^[A-Za-z0-9_-]{40,48}$/.test(token) ? token : null;
    if (!validToken) {
      setTeaserCookie(cookieStore, randomBytes(32).toString("base64url"));
      return Response.json({ teaser: await readAskMikoTeaser(null) }, { headers });
    }
    const current = await freshSessionToken(cookieStore, validToken);
    return Response.json({ teaser: await generationView(current.view, () => readAskMikoTeaser(teaserSessionHash(current.token))) }, { headers });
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
    if (!await admitPublicRequest("teaser", request.headers))
      return Response.json({ error: "rate_limited" }, { status: 429, headers: { ...headers, "Retry-After": "300" } });
    const teaserRequest: AskMikoTeaserRequest = parsed.data;
    const cookieStore = await cookies();
    let token = cookieStore.get(teaserCookieName)?.value;
    if (!token || !/^[A-Za-z0-9_-]{40,48}$/.test(token)) token = randomBytes(32).toString("base64url");
    const active = await freshSessionToken(cookieStore, token);
    token = active.token;
    if (teaserRequest.retryMessageId && active.rotated) {
      return Response.json({ teaser: active.view, error: "session_expired" }, { status: 409, headers });
    }
    const background = request.headers.get("prefer") === "respond-async";
    const model = process.env.OPENAI_MODEL?.trim() ?? "";
    let teaser: Awaited<ReturnType<typeof askMikoTeaserTurn>>;
    try {
      teaser = await askMikoTeaserTurn(teaserSessionHash(token), teaserRequest.messageText, createAskMikoProvider, model, teaserRequest.retryMessageId, background);
    } catch (error) {
      if (!(error instanceof Error) || error.message !== "teaser_session_expired") throw error;
      if (teaserRequest.retryMessageId) {
        const rotated = await freshSessionToken(cookieStore, nextTeaserToken(token));
        return Response.json({ teaser: rotated.view, error: "session_expired" }, { status: 409, headers });
      }
      token = nextTeaserToken(token);
      setTeaserCookie(cookieStore, token);
      teaser = await askMikoTeaserTurn(teaserSessionHash(token), teaserRequest.messageText, createAskMikoProvider, model, undefined, background);
    }
    if (teaser.sessionExpired) {
      const rotated = await freshSessionToken(cookieStore, nextTeaserToken(token));
      return Response.json({ teaser: rotated.view, error: "session_expired" }, { status: 409, headers });
    }
    setTeaserCookie(cookieStore, token, cookieAge(teaser.sessionExpiresAt));
    if (teaser.errorCode) return Response.json({ teaser, error: teaser.errorCode }, { status: 503, headers });
    if (background) {
      const hash = teaserSessionHash(token);
      return Response.json({ teaser: await generationView(teaser, () => readAskMikoTeaser(hash)) }, { status: 202, headers });
    }
    return Response.json({ teaser }, { headers });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "teaser_limit_reached") return Response.json({ error: code }, { status: 409, headers });
    if (code === "retry_required") return Response.json({ error: code }, { status: 409, headers });
    if (code === "retry_unavailable") return Response.json({ error: code }, { status: 409, headers });
    return Response.json({ error: "teaser_unavailable" }, { status: 503, headers });
  }
}
