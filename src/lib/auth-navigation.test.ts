import { describe, expect, it } from "vitest";
import { safeReturnTo, signInUrl } from "./auth-navigation";
describe("authentication destinations", () => {
  it("preserves permitted activity destinations and validated PINs", () => {
    expect(safeReturnTo("/dashboard/learning-station")).toBe("/dashboard/learning-station");
    expect(safeReturnTo("/test-center/teaching")).toBe("/test-center/teaching");
    expect(safeReturnTo("/test-center/scores")).toBe("/test-center/scores");
    expect(safeReturnTo("/ladder/host?pin=632581")).toBe(
      "/ladder/host?pin=632581",
    );
    expect(safeReturnTo("/learn/three-papers-one-thread")).toBe(
      "/learn/three-papers-one-thread",
    );
    expect(safeReturnTo("/workshop?pin=632581")).toBe(
      "/workshop?pin=632581",
    );
    expect(safeReturnTo("/test-center/listening/2000-10")).toBe(
      "/test-center/listening/2000-10",
    );
    expect(safeReturnTo("/test-center/diagnostic/ets-volume3-practice-test-a")).toBe(
      "/test-center/diagnostic/ets-volume3-practice-test-a",
    );
    expect(safeReturnTo("/test-center/diagnostic/future-form-v1")).toBe(
      "/test-center/diagnostic/future-form-v1",
    );
    expect(safeReturnTo("/legacy/learn/three-papers-one-thread")).toBe(
      "/legacy/learn/three-papers-one-thread",
    );
    expect(safeReturnTo("/legacy/workshop/join?pin=632581")).toBe(
      "/legacy/workshop/join?pin=632581",
    );
    expect(safeReturnTo("/legacy/ladder?new=1")).toBe("/legacy/ladder?new=1");
    expect(safeReturnTo("/")).toBe("/");
    expect(safeReturnTo("/ladder?pin=bad&unknown=secret#fragment")).toBe(
      "/ladder",
    );
  });
  it("rejects external paths, encoded path tricks and authentication loops", () => {
    for (const value of [
      "https://evil.test",
      "//evil.test",
      "/\\evil.test",
      "/%2f%2fevil.test",
      "/login?next=/login",
      "/register",
      "/api/session",
      "/\n/evil",
      null,
    ])
      expect(safeReturnTo(value)).toBe("/dashboard");
  });
  it("encodes a single safe return path and expiry reason", () => {
    expect(signInUrl("/ladder?pin=632581", true)).toBe(
      "/login?next=%2Fladder%3Fpin%3D632581&reason=expired",
    );
    expect(signInUrl("/workshop?pin=632581")).toBe(
      "/login?next=%2Fworkshop%3Fpin%3D632581",
    );
  });
});
