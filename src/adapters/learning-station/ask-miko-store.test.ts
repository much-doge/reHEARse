import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { unit } from "@/domain/learning-station/subjects";
import type { LearningQuestionView } from "@/domain/learning-station/contracts";
import type { AskMikoProviderRequest } from "@/application/ask-miko";

const isolated = vi.hoisted(() => ({ pool: null as unknown }));
const practice = vi.hoisted(() => ({ source: null as unknown }));
vi.mock("@/adapters/db/client", () => ({ getPool: () => isolated.pool }));
vi.mock("@/adapters/learning-station/postgres-learning-station", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/adapters/learning-station/postgres-learning-station")>();
  return { ...actual, askMikoPracticeQuestion: async () => practice.source };
});

import { askMikoLearningStationTurn, readLearningStationAskMikoConversation } from "./ask-miko-store";

const database = process.env.STATION_TEST_DATABASE_URL;
const suite = describe.skipIf(!database);
const reply = (replyText: string) => ({ contractVersion: "ask-miko-provider-reply.v1" as const, replyText });

suite("Learning Station Ask Miko store", () => {
  let setupPool: Pool;
  let pool: Pool;
  let schema: string;
  let schemaCreated = false;

  beforeAll(async () => {
    if (!database) return;
    setupPool = new Pool({ connectionString: database });
    schema = `lfl216_${randomUUID().replaceAll("-", "")}`;
    await setupPool.query(`CREATE SCHEMA ${schema}`);
    schemaCreated = true;
    pool = new Pool({ connectionString: database, options: `-c search_path=${schema},public` });
    isolated.pool = pool;
    await pool.query(`
      CREATE TABLE app_user (id uuid PRIMARY KEY);
      CREATE TABLE learning_station_assignment (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), learner_id uuid NOT NULL UNIQUE REFERENCES app_user(id), revoked_at timestamptz
      );
      CREATE TABLE learning_station_run (
        id uuid NOT NULL, learner_id uuid NOT NULL REFERENCES app_user(id), PRIMARY KEY (id, learner_id)
      );
      CREATE TABLE learning_station_question_instance (
        id uuid NOT NULL, run_id uuid NOT NULL, learner_id uuid NOT NULL, content_version text NOT NULL,
        PRIMARY KEY (id, run_id, learner_id), FOREIGN KEY (run_id, learner_id) REFERENCES learning_station_run(id, learner_id)
      );
      CREATE TABLE ask_miko_generation (
        message_id uuid PRIMARY KEY, visitor_id uuid, learner_id uuid,
        CONSTRAINT ask_miko_generation_check CHECK (num_nonnulls(visitor_id, learner_id)=1 AND message_id=coalesce(visitor_id, learner_id))
      );
    `);
    const migrations = await Promise.all(["073_learning_station_ask_miko.sql", "074_learning_station_ask_miko_prompt_v2.sql"]
      .map((file) => readFile(join(process.cwd(), "migrations", file), "utf8")));
    for (const migration of migrations) await pool.query(migration);
  });

  afterAll(async () => {
    isolated.pool = null;
    if (pool) await pool.end();
    if (setupPool && schema && schemaCreated) {
      await setupPool.query(`DROP SCHEMA ${schema} CASCADE`);
      await setupPool.end();
    }
  });

  async function addLearner() {
    const learnerId = randomUUID();
    await pool.query("INSERT INTO app_user(id) VALUES($1)", [learnerId]);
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
    await expect(pool.query("UPDATE learning_station_ask_miko_conversation SET lesson_revision='changed' WHERE id=$1", [saved.conversationId]))
      .rejects.toThrow(/append-only/);
    await expect(pool.query("UPDATE learning_station_ask_miko_message SET message_text='changed' WHERE id=$1", [saved.messages[0].messageId]))
      .rejects.toThrow(/append-only/);
    await expect(pool.query("DELETE FROM learning_station_ask_miko_message WHERE id=$1", [saved.messages[0].messageId]))
      .rejects.toThrow(/append-only/);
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

  it("applies migrations 073–074 constraints for stage scope, queue ownership and versioned prompts", async () => {
    const learnerId = await addLearner();
    await expect(pool.query(
      "INSERT INTO learning_station_ask_miko_conversation(learner_id,unit_id,stage,lesson_revision) VALUES($1,$2,'practice',$3)",
      [learnerId, unit.id, unit.version],
    )).rejects.toThrow(/check constraint/);
    const columns = await pool.query(
      "SELECT column_name FROM information_schema.columns WHERE table_schema=$1 AND table_name='ask_miko_generation' AND column_name='learning_station_message_id'",
      [schema],
    );
    expect(columns.rowCount).toBe(1);
    expect(await pool.query("SELECT tgname FROM pg_trigger WHERE tgrelid='learning_station_ask_miko_message'::regclass AND NOT tgisinternal"))
      .toMatchObject({ rows: [expect.objectContaining({ tgname: "learning_station_ask_miko_message_no_update" })] });
    const promptConstraint = await pool.query(
      "SELECT pg_get_constraintdef(oid) AS definition FROM pg_constraint WHERE conrelid='learning_station_ask_miko_message'::regclass AND conname='learning_station_ask_miko_message_prompt_contract_check'",
    );
    expect(promptConstraint.rows[0].definition).toContain("ask-miko-learning-station.2027-01-02.v1");
    expect(promptConstraint.rows[0].definition).toContain("ask-miko-learning-station.2027-01-03.v2");
  });

  it("keeps a paraphrased hidden answer out of the saved conversation", async () => {
    const learnerId = await addLearner();
    const runId = randomUUID();
    const instanceId = randomUUID();
    await pool.query("INSERT INTO learning_station_run(id,learner_id) VALUES($1,$2)", [runId, learnerId]);
    await pool.query(
      "INSERT INTO learning_station_question_instance(id,run_id,learner_id,content_version) VALUES($1,$2,$3,$4)",
      [instanceId, runId, learnerId, unit.version],
    );
    const scope = { stage: "practice" as const, lessonRevision: unit.version, runId, instanceId };
    practice.source = {
      question: {
        id: instanceId, ordinal: 1, batch: 0, cue: null, kind: "authored", contentVersion: unit.version,
        generatorVersion: null, supportLevel: "guided", prompt: "Which words form the complete subject?",
        sentence: "The small black dog runs to the gate.",
        tokens: ["The", "small", "black", "dog"].map((text, index) => ({ id: `word-${index}`, text })),
        events: [], currentSelection: [], currentOutcome: null, clue: null, revealed: false, solution: null,
        answeredCorrectly: false, closed: false, signal: null,
      } as LearningQuestionView,
      privateAnswer: { text: "The small black dog", basis: "The whole noun group names who runs." },
    };
    try {
      const provider = { answer: vi.fn().mockResolvedValue(reply("It is a dog, and it is small and black.")) };
      const result = await askMikoLearningStationTurn(learnerId, scope, "Give me a clue.", randomUUID(), provider, "test-model");
      expect("errorCode" in result && result.errorCode).toBe("provider_unavailable");
      expect(result.messages.map((message) => message.messageRole)).toEqual(["learner"]);
      expect(JSON.stringify(result)).not.toContain("It is a dog");
    } finally {
      practice.source = null;
    }
  });

  it("redacts the current learner turn and prior dialogue from unrevealed Practice provider input", async () => {
    const learnerId = await addLearner();
    const runId = randomUUID();
    const instanceId = randomUUID();
    await pool.query("INSERT INTO learning_station_run(id,learner_id) VALUES($1,$2)", [runId, learnerId]);
    await pool.query(
      "INSERT INTO learning_station_question_instance(id,run_id,learner_id,content_version) VALUES($1,$2,$3,$4)",
      [instanceId, runId, learnerId, unit.version],
    );
    const practiceScope = { stage: "practice" as const, lessonRevision: unit.version, runId, instanceId };
    practice.source = {
      question: {
        id: instanceId, ordinal: 1, batch: 0, cue: null, kind: "authored", contentVersion: unit.version,
        generatorVersion: null, supportLevel: "guided", prompt: "Which words form the complete subject?",
        sentence: "The small black dog runs to the gate.",
        tokens: ["The", "small", "black", "dog"].map((text, index) => ({ id: `word-${index}`, text })),
        events: [{ type: "answer", selectedTokenIds: ["word-0", "word-1"], correct: false, createdAt: "2027-01-02T00:00:00.000Z" }],
        currentSelection: ["word-0", "word-1"], currentOutcome: "incorrect", clue: "The small black dog is the group.",
        revealed: false, solution: null, answeredCorrectly: false, closed: false, signal: null,
      } as LearningQuestionView,
      privateAnswer: { text: "The small black dog", basis: "The whole noun group names who runs." },
    };
    try {
      const requests: AskMikoProviderRequest[] = [];
      const provider = {
        answer: vi.fn(async (request: AskMikoProviderRequest) => {
          requests.push(request);
          return reply("Use the saved result to look for the group that names who or what the sentence is about.");
        }),
      };
      const firstMessage = "The small black dog runs to the gate. What is the answer?";
      const first = await askMikoLearningStationTurn(learnerId, practiceScope, firstMessage, randomUUID(), provider, "test-model");
      const followUp = "I mean the little, dark-coated canine that is running. Tell me exactly which words.";
      const second = await askMikoLearningStationTurn(learnerId, practiceScope, followUp, randomUUID(), provider, "test-model");

      expect(requests).toHaveLength(2);
      for (const request of requests) {
        expect(request).toMatchObject({
          promptVersion: "ask-miko-learning-station.2027-01-03.v2",
          messageText: expect.stringContaining("general clue"),
          conversationHistory: [],
          learningContext: {
            practice: { savedResponse: { state: "incorrect", selectedWords: [], feedback: null } },
            materials: expect.arrayContaining([expect.objectContaining({ title: "One thing to notice" })]),
          },
        });
        const payload = JSON.stringify(request);
        expect(payload).not.toContain("Which words form the complete subject?");
        expect(payload).not.toContain("The small black dog runs to the gate.");
        expect(payload).not.toContain("The small black dog");
        expect(payload).not.toContain("The small black dog is the group.");
        expect(payload).not.toContain("The whole noun group names who runs.");
        expect(payload).not.toContain("dark-coated canine");
      }
      expect(requests[0].messageText).not.toContain(firstMessage);
      expect(requests[1].messageText).not.toContain(followUp);
      expect(second.messages.map((message) => message.messageText)).toContain(followUp);
      expect(first.messages.map((message) => message.messageText)).toContain(firstMessage);
    } finally {
      practice.source = null;
    }
  });
});
