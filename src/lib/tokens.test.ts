import { describe, expect, it } from "vitest";
import { generateToken, hashToken } from "@/lib/tokens";

describe("tokens", () => {
  it("generates sufficiently long, random, unique tokens", () => {
    const a = generateToken();
    const b = generateToken();
    expect(a).not.toEqual(b);
    expect(a.length).toBeGreaterThanOrEqual(32);
  });

  it("produces a deterministic hash for the same token", () => {
    const token = generateToken();
    expect(hashToken(token)).toEqual(hashToken(token));
  });

  it("produces different hashes for different tokens", () => {
    const a = generateToken();
    const b = generateToken();
    expect(hashToken(a)).not.toEqual(hashToken(b));
  });

  it("never returns the original token as its own hash", () => {
    const token = generateToken();
    expect(hashToken(token)).not.toEqual(token);
  });
});
