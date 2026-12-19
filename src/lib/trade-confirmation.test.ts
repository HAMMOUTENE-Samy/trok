import { describe, expect, it } from "vitest";
import { shouldCompleteTrade } from "@/lib/trade-confirmation";

describe("§47 TEST 3 & TEST 7 — un échange ne se termine pas sur une seule confirmation", () => {
  it("ne complète pas l'échange avec 0 confirmation", () => {
    expect(shouldCompleteTrade(0)).toBe(false);
  });

  it("ne complète pas l'échange avec une seule confirmation (même répétée par la même personne)", () => {
    // La contrainte unique (tradeId, userId) empêche qu'une même personne ait 2 lignes de
    // confirmation : peu importe combien de fois elle appelle l'endpoint, le compte réel de
    // confirmations DISTINCTES reste à 1 tant que l'autre participant n'a pas confirmé.
    expect(shouldCompleteTrade(1)).toBe(false);
  });

  it("complète l'échange uniquement quand les deux participants ont confirmé", () => {
    expect(shouldCompleteTrade(2)).toBe(true);
  });
});
