import { expect, it, vi } from "vitest";
import { GET } from "./route";

const currentUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/session", () => ({ currentUser }));

it.each([["teacher", true], ["admin", true], ["learner", false], [null, false]] as const)(
  "returns a private session hint for %s without identity data",
  async (role, staff) => {
    currentUser.mockResolvedValueOnce(role && { role, id: "private" });
    const response = await GET();
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toEqual({ contractVersion: "auth-session.v1", authenticated: !!role, staff });
  },
);
