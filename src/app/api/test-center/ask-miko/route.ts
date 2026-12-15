import { generationView } from "@/adapters/feedback/ask-miko-jobs";
import { z } from "zod";

import { askMikoLearnerTurn, readAskMikoConversation } from "@protefl/adapters/postgres-diagnostic";
import { createAskMikoProvider } from "@/adapters/feedback/ask-miko-provider-factory";
import { currentUser } from "@/lib/session";
import { isSameOriginRequest } from "@/lib/same-origin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store, max-age=0", "Vary": "Cookie" };
const schema = z.object({
  attemptId: z.uuid(),
  section: z.enum(["listening", "structure", "reading"]),
  questionNumber: z.number().int().positive(),
  messageText: z.string().trim().min(1).max(4000),
  retryMessageId: z.uuid().optional(),
  clientMessageId: z.uuid(),
});

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "authentication_required" }, { status: 401, headers });
  if (user.role !== "learner") return Response.json({ error: "forbidden" }, { status: 403, headers });
  const params = new URL(request.url).searchParams;
  const parsed = schema.pick({ attemptId: true, section: true, questionNumber: true }).safeParse({ attemptId: params.get("attemptId"), section: params.get("section"), questionNumber: Number(params.get("questionNumber")) });
  if (!parsed.success) return Response.json({ error: "invalid_request" }, { status: 400, headers });
  const conversation = await readAskMikoConversation(user.id, parsed.data.attemptId, parsed.data.section, parsed.data.questionNumber);
  return conversation ? Response.json({ conversation: await generationView(conversation, () => readAskMikoConversation(user.id, parsed.data.attemptId, parsed.data.section, parsed.data.questionNumber)) }, { headers }) : Response.json({ error: "not_found" }, { status: 404, headers });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return Response.json({ error: "origin_rejected" }, { status: 403, headers });
  const user = await currentUser();
  if (!user) return Response.json({ error: "authentication_required" }, { status: 401, headers });
  if (user.role !== "learner") return Response.json({ error: "forbidden" }, { status: 403, headers });
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > 20_000) return Response.json({ error: "invalid_request" }, { status: 413, headers });
    let value: unknown;
    try { value = JSON.parse(raw); }
    catch { return Response.json({ error: "invalid_request" }, { status: 400, headers }); }
    const parsed = schema.safeParse(value);
    if (!parsed.success) return Response.json({ error: "invalid_request" }, { status: 400, headers });
    const { attemptId, section, questionNumber, messageText, retryMessageId, clientMessageId } = parsed.data;
    const background = request.headers.get("prefer") === "respond-async";
    const model = process.env.OPENAI_MODEL?.trim() ?? "";
    const conversation = await askMikoLearnerTurn(user.id, attemptId, section, questionNumber, messageText, createAskMikoProvider, model, retryMessageId, clientMessageId, background);
    if ("errorCode" in conversation) return Response.json({ conversation, error: conversation.errorCode }, { status: 503, headers });
    if (background) return Response.json({ conversation: await generationView(conversation, () => readAskMikoConversation(user.id, attemptId, section, questionNumber)) }, { status: 202, headers });
    return Response.json({ conversation }, { headers });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (["question_unavailable", "retry_unavailable"].includes(code)) return Response.json({ error: "not_found" }, { status: 404, headers });
    if (code === "retry_required") return Response.json({ error: code }, { status: 409, headers });
    return Response.json({ error: "ask_miko_unavailable" }, { status: 503, headers });
  }
}
