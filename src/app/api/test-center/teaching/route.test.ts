import { expect, it, vi } from "vitest";
const { currentUser, listManagedResources } = vi.hoisted(() => ({ currentUser: vi.fn(), listManagedResources: vi.fn() }));
vi.mock("@/lib/session", () => ({ currentUser }));
vi.mock("@protefl/adapters/postgres-resources", () => ({ listManagedResources }));
vi.mock("@protefl/adapters/postgres-diagnostic", () => ({}));
import { GET } from "./route";

it("protects lazy rosters and returns only the requested package", async () => {
  const id = "33333333-3333-4333-8333-333333333333";
  const load = (resourceId = id) => GET(new Request(`http://localhost/api/test-center/teaching?view=roster&resourceId=${resourceId}`));
  currentUser.mockResolvedValueOnce(null).mockResolvedValueOnce({ role: "learner" }).mockResolvedValue({ role: "teacher", id: "staff" });
  expect((await load()).status).toBe(401);
  expect((await load()).status).toBe(404);
  expect((await load("catalog")).status).toBe(400);
  expect(listManagedResources).not.toHaveBeenCalled();
  listManagedResources.mockResolvedValueOnce([{ id: "other", candidates: ["private"] }, { id, candidates: ["visible"] }]);
  const response = await load();
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(await response.json()).toEqual({ candidates: ["visible"] });
  expect(listManagedResources).toHaveBeenCalledWith("staff", "teacher", id);
  listManagedResources.mockResolvedValueOnce([]).mockRejectedValueOnce(new Error());
  expect((await load()).status).toBe(404);
  expect((await load()).status).toBe(503);
});
