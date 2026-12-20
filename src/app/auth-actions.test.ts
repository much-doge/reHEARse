import { expect, it, vi } from "vitest";
import { loginAction, registerAction } from "./auth-actions";

const mocks = vi.hoisted(() => ({
  admitPublicRequest: vi.fn().mockResolvedValue(true),
  registerLearner: vi.fn(),
  authenticate: vi.fn(),
  beginSession: vi.fn(),
  currentUser: async () => null,
}));
vi.mock("@/lib/session", () => mocks);
vi.mock("@/adapters/identity/auth-service", () => mocks);
vi.mock("@/adapters/identity/public-limit", () => mocks);
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw new Error(url); } }));

const form = new FormData();
form.set("email", "test@example.org");
form.set("displayName", "Test");
form.set("password", "example-only");
form.set("next", "/dashboard");

it("returns identical registration redirects without creating sessions", async () => {
  mocks.registerLearner.mockResolvedValueOnce({ id: "new" }).mockResolvedValueOnce(null);
  for (let i = 0; i < 2; i++)
    await expect(registerAction(form)).rejects.toThrow("/login?reason=registered&next=%2Fdashboard");
  expect(mocks.registerLearner).toHaveBeenCalledTimes(2);
  expect(mocks.beginSession).not.toHaveBeenCalled();
});

it("blocks authentication before password work and allows recovery", async () => {
  mocks.admitPublicRequest.mockResolvedValueOnce(false);
  await expect(loginAction(form)).rejects.toThrow("error=limited");
  expect(mocks.authenticate).not.toHaveBeenCalled();
  mocks.authenticate.mockResolvedValueOnce({ id: "ok" });
  await expect(loginAction(form)).rejects.toThrow("/dashboard");
  expect(mocks.beginSession).toHaveBeenCalledWith("ok");
});
