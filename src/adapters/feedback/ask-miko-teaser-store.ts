import { queueMiko } from "@/adapters/feedback/ask-miko-jobs";
import type { AskMikoProvider, AskMikoProviderTurn } from "@/application/ask-miko";
import { getPool } from "@/adapters/db/client";

export const teaserExchangeLimit = 10;
export const teaserRetentionPeriod = "1 year";
export const teaserSessionPeriod = "72 hours";

export type AskMikoTeaserMessage = { messageId: string; messageRole: "visitor" | "ask_miko"; messageText: string; createdAt: string };
export type AskMikoTeaserView = { contractVersion: "ask-miko-teaser-view.v2"; conversationId: string | null; messages: AskMikoTeaserMessage[]; exchangeCount: number; teaserExchangeLimit: number; retentionExpiresAt: string | null; sessionExpiresAt: string | null; sessionExpired?: boolean; retryMessageId?: string; errorCode?: string };
export type AskMikoTeaserArchiveEntry = { conversationId: string; createdAt: string; retentionExpiresAt: string; exchangeCount: number; messageCount: number };

async function purgeExpiredTeaserTranscripts() {
  await getPool().query("DELETE FROM ask_miko_teaser_session WHERE retention_expires_at<=now()");
}

async function loadTeaserMessages(conversationId: string): Promise<AskMikoTeaserMessage[]> {
  const result = await getPool().query(
    "SELECT id,message_role,message_text,created_at FROM ask_miko_teaser_message WHERE conversation_id=$1 ORDER BY sequence_number", [conversationId],
  );
  return result.rows.map((row) => ({ messageId: String(row.id), messageRole: row.message_role as AskMikoTeaserMessage["messageRole"], messageText: String(row.message_text), createdAt: new Date(row.created_at).toISOString() }));
}

export async function readAskMikoTeaser(sessionHash: string | null): Promise<AskMikoTeaserView> {
  await purgeExpiredTeaserTranscripts();
  if (!sessionHash) return { contractVersion: "ask-miko-teaser-view.v2", conversationId: null, messages: [], exchangeCount: 0, teaserExchangeLimit, retentionExpiresAt: null, sessionExpiresAt: null };
  const result = await getPool().query(
    `SELECT s.exchange_count,s.created_at,s.retention_expires_at,c.id,
            (s.created_at + $2::interval) AS session_expires_at,
            (s.created_at + $2::interval <= now()) AS session_expired
       FROM ask_miko_teaser_session s LEFT JOIN ask_miko_teaser_conversation c ON c.session_hash=s.session_hash
      WHERE s.session_hash=$1 AND s.retention_expires_at>now()`, [sessionHash, teaserSessionPeriod],
  );
  if (!result.rows[0]) return { contractVersion: "ask-miko-teaser-view.v2", conversationId: null, messages: [], exchangeCount: 0, teaserExchangeLimit, retentionExpiresAt: null, sessionExpiresAt: null };
  const row = result.rows[0];
  const sessionExpired = row.session_expired === true;
  if (sessionExpired) return { contractVersion: "ask-miko-teaser-view.v2", conversationId: null, messages: [], exchangeCount: 0, teaserExchangeLimit, retentionExpiresAt: null, sessionExpiresAt: new Date(row.session_expires_at).toISOString(), sessionExpired: true };
  const conversationId = row.id ? String(row.id) : null;
  const messages = conversationId ? await loadTeaserMessages(conversationId) : [];
  const last = messages.at(-1);
  return {
    contractVersion: "ask-miko-teaser-view.v2", conversationId, messages, exchangeCount: Number(row.exchange_count), teaserExchangeLimit,
    retentionExpiresAt: new Date(row.retention_expires_at).toISOString(),
    sessionExpiresAt: new Date(row.session_expires_at).toISOString(),
    ...(last?.messageRole === "visitor" ? { retryMessageId: last.messageId } : {}),
  };
}

export async function askMikoTeaserTurn(sessionHash: string, messageText: string, provider: AskMikoProvider | (() => AskMikoProvider), providerModel: string, retryMessageId?: string, background = false): Promise<AskMikoTeaserView> {
  const client = await getPool().connect();
  let conversationId = "";
  let visitorMessageId = "";
  let history: AskMikoProviderTurn[] = [];
  let exchangeCount = 0;
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM ask_miko_teaser_session WHERE retention_expires_at<=now() AND session_hash=$1", [sessionHash]);
    await client.query(
      `INSERT INTO ask_miko_teaser_session(session_hash,retention_expires_at)
       VALUES($1,now()+$2::interval) ON CONFLICT(session_hash) DO NOTHING`, [sessionHash, teaserRetentionPeriod],
    );
    const session = await client.query("SELECT exchange_count,created_at,retention_expires_at FROM ask_miko_teaser_session WHERE session_hash=$1 AND retention_expires_at>now() FOR UPDATE", [sessionHash]);
    if (!session.rows[0]) throw new Error("teaser_unavailable");
    const expiry = await client.query("SELECT $1::timestamptz+interval '72 hours'<=now() AS expired", [session.rows[0].created_at]);
    if (expiry.rows[0]?.expired === true) throw new Error("teaser_session_expired");
    exchangeCount = Number(session.rows[0].exchange_count);
    if (exchangeCount >= teaserExchangeLimit) throw new Error("teaser_limit_reached");
    await client.query(
      `INSERT INTO ask_miko_teaser_conversation(session_hash,course_profile_id)
       VALUES($1,'toefl_itp_level_1') ON CONFLICT(session_hash) DO NOTHING`, [sessionHash],
    );
    const conversation = await client.query("SELECT id FROM ask_miko_teaser_conversation WHERE session_hash=$1 FOR UPDATE", [sessionHash]);
    conversationId = String(conversation.rows[0].id);
    const prior = await client.query("SELECT id,message_role,message_text FROM ask_miko_teaser_message WHERE conversation_id=$1 ORDER BY sequence_number", [conversationId]);
    const messages = prior.rows;
    const last = messages.at(-1);
    if (retryMessageId) {
      if (!last || String(last.id) !== retryMessageId || last.message_role !== "visitor" || String(last.message_text) !== messageText) throw new Error("retry_unavailable");
      visitorMessageId = retryMessageId;
      history = messages.slice(0, -1).map((row) => ({ messageRole: row.message_role, messageText: String(row.message_text) }));
    } else {
      if (last?.message_role === "visitor") throw new Error("retry_required");
      const sequence = Number((await client.query("SELECT coalesce(max(sequence_number),0)::int+1 AS sequence FROM ask_miko_teaser_message WHERE conversation_id=$1", [conversationId])).rows[0].sequence);
      const inserted = await client.query(
        `INSERT INTO ask_miko_teaser_message(conversation_id,sequence_number,message_role,message_text,contract_version)
         VALUES($1,$2,'visitor',$3,'ask-miko-message.v1') RETURNING id`, [conversationId, sequence, messageText],
      );
      visitorMessageId = String(inserted.rows[0].id);
      history = messages.map((row) => ({ messageRole: row.message_role, messageText: String(row.message_text) }));
    }
    if (background) await queueMiko(client, visitorMessageId, true);
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }

  if (background) return readAskMikoTeaser(sessionHash);
  const providerRequest = {
    contractVersion: "ask-miko-provider-request.v1" as const,
    contextKind: "homepage_teaser" as const,
    courseProfileId: "toefl_itp_level_1" as const,
    promptVersion: "ask-miko-homepage.2026-12-15.v5" as const,
    messageText, conversationHistory: history,
  };
  try {
    const activeProvider = typeof provider === "function" ? provider() : provider;
    const reply = await activeProvider.answer(providerRequest);
    const writer = await getPool().connect();
    try {
      await writer.query("BEGIN");
      const liveSession = await writer.query("SELECT (created_at+interval '72 hours'>now()) AS active FROM ask_miko_teaser_session WHERE session_hash=$1 AND retention_expires_at>now() FOR UPDATE", [sessionHash]);
      if (liveSession.rows[0]?.active === true) {
        await writer.query("SELECT id FROM ask_miko_teaser_conversation WHERE id=$1 FOR UPDATE", [conversationId]);
        const last = await writer.query("SELECT id,message_role FROM ask_miko_teaser_message WHERE conversation_id=$1 ORDER BY sequence_number DESC LIMIT 1", [conversationId]);
        if (String(last.rows[0]?.id) === visitorMessageId && last.rows[0]?.message_role === "visitor") {
          const sequence = Number((await writer.query("SELECT coalesce(max(sequence_number),0)::int+1 AS sequence FROM ask_miko_teaser_message WHERE conversation_id=$1", [conversationId])).rows[0].sequence);
          await writer.query(
            `INSERT INTO ask_miko_teaser_message(conversation_id,sequence_number,message_role,message_text,contract_version,prompt_version,provider_name,model_name)
             VALUES($1,$2,'ask_miko',$3,'ask-miko-message.v1','ask-miko-homepage.2026-12-15.v5','openai',$4)`, [conversationId, sequence, reply.replyText, providerModel],
          );
          await writer.query("UPDATE ask_miko_teaser_session SET exchange_count=exchange_count+1 WHERE session_hash=$1 AND exchange_count<$2 AND retention_expires_at>now() AND created_at+interval '72 hours'>now()", [sessionHash, teaserExchangeLimit]);
        }
      }
      await writer.query("COMMIT");
    } catch (error) { await writer.query("ROLLBACK"); throw error; }
    finally { writer.release(); }
  } catch {
    const current = await readAskMikoTeaser(sessionHash);
    if (current.messages.at(-1)?.messageRole === "ask_miko") return current;
    return { ...current, retryMessageId: visitorMessageId, errorCode: "provider_unavailable" };
  }
  return readAskMikoTeaser(sessionHash);
}

export async function readAskMikoTeaserArchive(): Promise<AskMikoTeaserArchiveEntry[]> {
  await purgeExpiredTeaserTranscripts();
  const result = await getPool().query(
    `SELECT c.id,c.created_at,s.retention_expires_at,s.exchange_count,count(m.id)::int AS message_count
       FROM ask_miko_teaser_conversation c
       JOIN ask_miko_teaser_session s ON s.session_hash=c.session_hash
       LEFT JOIN ask_miko_teaser_message m ON m.conversation_id=c.id
      WHERE s.retention_expires_at>now() GROUP BY c.id,s.session_hash
      ORDER BY c.created_at DESC`,
  );
  return result.rows.map((row) => ({ conversationId: String(row.id), createdAt: new Date(row.created_at).toISOString(), retentionExpiresAt: new Date(row.retention_expires_at).toISOString(), exchangeCount: Number(row.exchange_count), messageCount: Number(row.message_count) }));
}

export async function readAskMikoTeaserTranscript(conversationId: string) {
  await purgeExpiredTeaserTranscripts();
  const result = await getPool().query(
    `SELECT c.id,c.created_at,s.exchange_count,s.retention_expires_at
       FROM ask_miko_teaser_conversation c JOIN ask_miko_teaser_session s ON s.session_hash=c.session_hash
      WHERE c.id=$1 AND s.retention_expires_at>now()`, [conversationId],
  );
  if (!result.rows[0]) return null;
  const row = result.rows[0];
  return { conversationId: String(row.id), createdAt: new Date(row.created_at).toISOString(), exchangeCount: Number(row.exchange_count), retentionExpiresAt: new Date(row.retention_expires_at).toISOString(), messages: await loadTeaserMessages(String(row.id)) };
}
