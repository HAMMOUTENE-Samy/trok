import { describe, expect, it, vi, beforeEach } from "vitest";
import { checkRateLimit } from "@/lib/rate-limit";

describe("checkRateLimit", () => {
  beforeEach(() => {
    vi.useRealTimers();
  });

  it("allows requests under the limit", () => {
    const key = `test-${Math.random()}`;
    for (let i = 0; i < 5; i++) {
      const result = checkRateLimit(key, 5, 60_000);
      expect(result.allowed).toBe(true);
    }
  });

  it("blocks requests once the limit is exceeded", () => {
    const key = `test-${Math.random()}`;
    for (let i = 0; i < 3; i++) checkRateLimit(key, 3, 60_000);
    const result = checkRateLimit(key, 3, 60_000);
    expect(result.allowed).toBe(false);
    expect(result.retryAfterMs).toBeGreaterThan(0);
  });

  it("resets after the window expires", async () => {
    const key = `test-${Math.random()}`;
    checkRateLimit(key, 1, 50);
    const blocked = checkRateLimit(key, 1, 50);
    expect(blocked.allowed).toBe(false);

    await new Promise((r) => setTimeout(r, 60));
    const afterReset = checkRateLimit(key, 1, 50);
    expect(afterReset.allowed).toBe(true);
  });

  it("tracks independent keys separately", () => {
    const a = `a-${Math.random()}`;
    const b = `b-${Math.random()}`;
    checkRateLimit(a, 1, 60_000);
    const first = checkRateLimit(a, 1, 60_000);
    const second = checkRateLimit(b, 1, 60_000);
    expect(first.allowed).toBe(false);
    expect(second.allowed).toBe(true);
  });
});
