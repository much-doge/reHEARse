import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";

const { currentUser, listAttemptHistory } = vi.hoisted(() => ({
  currentUser: vi.fn(), listAttemptHistory: vi.fn(),
}));
vi.mock("@/lib/session", () => ({ currentUser }));
vi.mock("@protefl/adapters/postgres-attempt-history", () => ({ listAttemptHistory }));

const body = { view: "participant", page: 2 };
function request(filters = {}, origin = "https://example.org") {
  return POST(new Request("https://example.org/api/test-center/attempts", {
    method: "POST", headers: { origin, host: "example.org", "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, ...filters }),
  }));
}
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("PUBLIC_APP_ORIGIN","https://example.org");
  currentUser.mockResolvedValue({ id: "issuer", role: "teacher" });
});

it("blocks foreign origins, anonymous requests and learner exports before reading assignments", async () => {
  expect((await request({}, "https://other.invalid")).status).toBe(403);
  currentUser.mockResolvedValueOnce(null).mockResolvedValueOnce({role:"learner"});
  expect((await request()).status).toBe(401);
  expect((await request({csv:true})).status).toBe(404);
  expect(listAttemptHistory).not.toHaveBeenCalled();
});

it("rejects malformed filters, inverted date ranges and client-selected authority", async () => {
  for (const filter of [{page:0},{view:"all"},{role:"admin"},{attention:"unknown"},{actorId:"bad"},
    {q:"a".repeat(121)},{from:"2026-02-30"},{from:"2026-12-03",to:"2026-12-01"}])
    expect((await request(filter)).status).toBe(400);
  expect(listAttemptHistory).not.toHaveBeenCalled();
});

it("scopes a page to the signed-in staff actor, with private responses and recoverable errors", async () => {
  listAttemptHistory.mockResolvedValueOnce({ rows: [] }).mockRejectedValueOnce(new Error("private"));
  const page = await request({attention:"pending"});
  expect(page.headers.get("cache-control")).toContain("no-store");
  expect(listAttemptHistory).toHaveBeenCalledWith("issuer","teacher",{...body,attention:"pending"});
  expect(await page.json()).toEqual({rows:[]});
  const failed = await request();
  expect(failed.status).toBe(503);
  expect(await failed.text()).not.toContain("private");
});

it("reauthorizes CSV and neutralizes spreadsheet formulas and quoted names", async () => {
  currentUser.mockResolvedValueOnce({id:"staff",role:"admin"});
  listAttemptHistory.mockResolvedValueOnce({rows:[{name:' =X,"A"',email:"private@example.org",flags:["recent"],
    activityAt:"2026-12-10T00:00:00Z",assignmentTitle:"+command",resourceTitle:"History",id:"abc",scoreLabel:"Current · 3 / 5 correct"}]});
  const response = await request({csv:true,scope:"reading"});
  expect(listAttemptHistory).toHaveBeenCalledWith("staff","admin",{...body,csv:true,scope:"reading"});
  expect(response.headers.get("content-type")).toContain("text/csv");
  const csv = await response.text();
  expect(csv).toContain(`"' =X,""A"""`);
  expect(csv).toContain(`"'+command"`);
  expect(csv).not.toContain("private@example.org");
  expect(csv).toContain("Current result");
  expect(csv).not.toContain("Original Current");
});
