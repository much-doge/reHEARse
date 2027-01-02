import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { unit } from "@/domain/learning-station/subjects";

const isolated = vi.hoisted(() => ({ pool: null as unknown }));
vi.mock("@/adapters/db/client", () => ({ getPool: () => isolated.pool }));

import { askMikoLearningStationTurn, readLearningStationAskMikoConversation } from "./ask-miko-store";

const database = process.env.STATION_TEST_DATABASE_URL;
const suite = describe.skipIf(!database);
const reply = (replyText: string) => ({ contractVersion: "ask-miko-provider-reply.v1" as const, replyText });

suite("Learning Station Ask Miko store", () => {
  let setupPool: Pool;
  let pool: Pool;
  let schema: string;

  beforeAll(async () => {
    if (!database) return;
    setupPool = new Pool({ connectionString: database });
    schema = `lfl216_${randomUUID().replaceAll("-", "")}`;
    await setupPool.query(`CREATE SCHEMA ${schema}`);
    pool = new Pool({ connectionString: database, options: `-c search_path=${schema}` });
    isolated.pool = pool;
    await pool.query(`
      CREATE TABLE learning_station_assignment (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), learner_id uuid NOT NULL, revoked_at timestamptz
      );
      CREATE TABLE learning_station_ask_miko_conversation (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), learner_id uuid NOT NULL, unit_id text NOT NULL,
        stage text NOT NULL, lesson_revision text NOT NULL, run_id uuid, instance_id uuid,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE UNIQUE INDEX ask_miko_lesson_scope ON learning_station_ask_miko_conversation(learner_id,unit_id,stage,lesson_revision)
        WHERE stage IN ('explore','guided');
      CREATE UNIQUE INDEX ask_miko_practice_scope ON learning_station_ask_miko_conversation(learner_id,unit_id,lesson_revision,run_id,instance_id)
        WHERE stage='practice';
      CREATE TABLE learning_station_ask_miko_message (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conversation_id uuid NOT NULL,
        sequence_number integer NOT NULL, message_role text NOT NULL, message_text text NOT NULL,
        contract_version text NOT NULL, prompt_version text, provider_name text, model_name text,
        client_message_id uuid, created_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE(conversation_id,sequence_number), UNIQUE(conversation_id,client_message_id)
      );
    `);
  });

  afterAll(async () => {
    isolated.pool = null;
    if (pool) await pool.end();
    if (setupPool && schema) {
      await setupPool.query(`DROP SCHEMA ${schema} CASCADE`);
      await setupPool.end();
    }
  });

  async function addLearner() {
    const learnerId = randomUUID();
    await pool.query("INSERT INTO learning_station_assignment(learner_id) VALUES($1)", [learnerId]);
    return learnerId;
  }

  const scope = { stage: "explore" as const, lessonRevision: unit.version };

  it("persists and reloads one ordered conversation, keeps the response contract clean, and isolates learners", async () => {
    const learnerId = await addLearner();
    const otherLearnerId = await addLearner();
    const clientMessageId = randomUUID();
    const provider = { answer: vi.fn().mockResolvedValue(reply("Start by finding who or what the sentence is about.")) };

    const saved = await askMikoLearningStationTurn(learnerId, scope, "How do I find the subject?", clientMessageId, provider, "test-model");
    expect(saved.messages.map((message) => [message.messageRole, message.messageText])).toEqual([
      ["learner", "How do I find the subject?"],
      ["ask_miko", "Start by finding who or what the sentence is about."],
    ]);
    expect(saved).not.toHaveProperty("learnerMessageId");

    const reloaded = await readLearningStationAskMikoConversation(learnerId, scope);
    expect(reloaded).toEqual(saved);
    const otherConversation = await readLearningStationAskMikoConversation(otherLearnerId, scope);
    expect(otherConversation.conversationId).toBeNull();
    expect(otherConversation.messages).toEqual([]);

    const duplicate = await askMikoLearningStationTurn(learnerId, scope, "How do I find the subject?", clientMessageId, provider, "test-model");
    expect(duplicate.messages).toEqual(saved.messages);
    expect(provider.answer).toHaveBeenCalledTimes(1);
  });

  it("retains a failed learner turn, blocks a new turn, and retries into the same conversation", async () => {
    const learnerId = await addLearner();
    const clientMessageId = randomUUID();
    const failedProvider = { answer: vi.fn().mockRejectedValue(new Error("offline")) };
    const failed = await askMikoLearningStationTurn(learnerId, scope, "Can you explain this?", clientMessageId, failedProvider, "test-model");

    expect("errorCode" in failed && failed.errorCode).toBe("provider_unavailable");
    expect(failed.retryMessageId).toBe(failed.messages[0].messageId);
    expect(failed.messages.map((message) => message.messageRole)).toEqual(["learner"]);
    await expect(askMikoLearningStationTurn(learnerId, scope, "A different question", randomUUID(), failedProvider, "test-model"))
      .rejects.toMatchObject({ code: "retry_required" });

    const retryProvider = { answer: vi.fn().mockResolvedValue(reply("Look for the noun group doing the action.")) };
    const recovered = await askMikoLearningStationTurn(
      learnerId, scope, "Can you explain this?", clientMessageId, retryProvider, "test-model", failed.messages[0].messageId,
    );
    expect(recovered.messages.map((message) => message.messageRole)).toEqual(["learner", "ask_miko"]);
    expect(recovered.messages[0].messageId).toBe(failed.messages[0].messageId);
    expect(retryProvider.answer).toHaveBeenCalledTimes(1);
  });

  it("serializes concurrent reads and sends while a reply is pending", async () => {
    const learnerId = await addLearner();
    let markStarted!: () => void;
    let release!: () => void;
    const started = new Promise<void>((resolve) => { markStarted = resolve; });
    const holdReply = new Promise<void>((resolve) => { release = resolve; });
    const provider = { answer: vi.fn(async () => { markStarted(); await holdReply; return reply("One saved response." ); }) };
    const firstTurn = askMikoLearningStationTurn(learnerId, scope, "Help me think this through.", randomUUID(), provider, "test-model");
    await started;

    const pending = await readLearningStationAskMikoConversation(learnerId, scope);
    expect(pending.messages.map((message) => message.messageRole)).toEqual(["learner"]);
    await expect(askMikoLearningStationTurn(learnerId, scope, "A second turn", randomUUID(), provider, "test-model"))
      .rejects.toMatchObject({ code: "retry_required" });

    release();
    const completed = await firstTurn;
    expect(completed.messages.map((message) => message.messageRole)).toEqual(["learner", "ask_miko"]);
    expect((await readLearningStationAskMikoConversation(learnerId, scope)).messages).toEqual(completed.messages);
  });

  it("denies conversation reads and writes after the learner's station assignment is revoked", async () => {
    const learnerId = await addLearner();
    const provider = { answer: vi.fn().mockResolvedValue(reply("A small clue.")) };
    await askMikoLearningStationTurn(learnerId, scope, "Give me a clue.", randomUUID(), provider, "test-model");
    await pool.query("UPDATE learning_station_assignment SET revoked_at=now() WHERE learner_id=$1", [learnerId]);

    await expect(readLearningStationAskMikoConversation(learnerId, scope))
      .rejects.toMatchObject({ code: "station_assignment_required" });
    await expect(askMikoLearningStationTurn(learnerId, scope, "Another question", randomUUID(), provider, "test-model"))
      .rejects.toMatchObject({ code: "station_assignment_required" });
  });
});
