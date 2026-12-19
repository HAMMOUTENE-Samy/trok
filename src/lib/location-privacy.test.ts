import { describe, expect, it } from "vitest";
import { redactListingLocation, redactProfileLocation, approximateDistanceLabel } from "@/lib/location-privacy";

describe("location-privacy", () => {
  it("strips latitude/longitude from a listing", () => {
    const listing = { id: "l1", title: "Vélo", latitude: 36.7538, longitude: 3.0588 };
    const safe = redactListingLocation(listing);
    expect(safe).not.toHaveProperty("latitude");
    expect(safe).not.toHaveProperty("longitude");
    expect(safe.id).toBe("l1");
  });

  it("strips latitude/longitude from a profile", () => {
    const profile = { displayName: "Sara", latitude: 36.75, longitude: 3.05 };
    const safe = redactProfileLocation(profile);
    expect(safe).not.toHaveProperty("latitude");
    expect(safe).not.toHaveProperty("longitude");
  });

  it("never returns raw coordinates as a distance label", () => {
    const label = approximateDistanceLabel(3.2);
    expect(label).not.toMatch(/\d+\.\d{3,}/); // pas de coordonnées à haute précision
    expect(label).toBe("À environ 5 km");
  });

  it("returns null when distance is unknown", () => {
    expect(approximateDistanceLabel(null)).toBeNull();
  });
});
