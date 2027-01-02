import { beforeEach, expect, it, vi } from "vitest";
import { processMikoJob } from "./ask-miko-worker";

const api = vi.hoisted(() => ({ query: vi.fn(), askStation: vi.fn(), askTestCenter: vi.fn(), askTeaser: vi.fn() }));
vi.mock("@/adapters/db/client", () => ({ getPool: () => ({ query: api.query }) }));
vi.mock("@protefl/adapters/postgres-diagnostic", () => ({ askMikoLearnerTurn: api.askTestCenter }));
vi.mock("@/adapters/learning-station/ask-miko-store", () => ({ askMikoLearningStationTurn: api.askStation }));
vi.mock("./ask-miko-teaser-store", () => ({ askMikoTeaserTurn: api.askTeaser }));
vi.mock("./ask-miko-provider-factory", () => ({ createAskMikoProvider: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  api.query.mockImplementation(async (sql: string) => {
    if (sql.includes("WITH due")) return { rows: [{ message_id: "learner-message", learning_station_message_id: "learner-message", visitor_id: null, learner_id: null, tries: 1, accepted_at: new Date() }] };
    if (sql.includes("FROM learning_station_ask_miko_message")) return { rows: [{ learner_id: "learner", stage: "practice", lesson_revision: "sentence-foundations.01.01.v3", run_id: "run", instance_id: "instance", message_text: "Give me a clue", client_message_id: "client-turn" }] };
    return { rowCount: 1, rows: [] };
  });
  api.askStation.mockResolvedValue({ messages: [] });
});

it("dispatches saved Learning Station turns to the shared provider generation path", async () => {
  const provider = { answer: vi.fn() };
  await expect(processMikoJob(provider)).resolves.toBe(true);
  expect(api.askStation).toHaveBeenCalledWith("learner", {
    stage: "practice", lessonRevision: "sentence-foundations.01.01.v3", runId: "run", instanceId: "instance",
  }, "Give me a clue", "client-turn", provider, "test", "learner-message");
  expect(api.askTestCenter).not.toHaveBeenCalled();
  expect(api.askTeaser).not.toHaveBeenCalled();
  expect(api.query).toHaveBeenCalledWith(expect.stringContaining("DELETE FROM ask_miko_generation"), expect.any(Array));
});

it("releases a stale station job when its assignment or question scope is no longer authorized", async () => {
  api.askStation.mockRejectedValue(new Error("station_assignment_required"));
  await expect(processMikoJob({ answer: vi.fn() })).resolves.toBe(true);
  expect(api.query).toHaveBeenCalledWith(expect.stringContaining("DELETE FROM ask_miko_generation"), expect.any(Array));
  expect(api.query).not.toHaveBeenCalledWith(expect.stringContaining("UPDATE ask_miko_generation SET available_at"), expect.any(Array));
});
