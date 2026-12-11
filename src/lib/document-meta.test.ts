import { describe, expect, it } from "vitest";
import { NOT_FOUND_META, metaForPath } from "./document-meta";

describe("per-route document meta", () => {
  it("sets public titles and noindexes the 404 page", () => {
    // Root lands new visitors on the product story; marketing lives at /landing.
    expect(metaForPath("/").title).toMatch(/Welcome — Oh Snap!/);
    expect(metaForPath("/landing").title).toMatch(/Oh Snap!/);
    expect(metaForPath("/landing").title).toMatch(/Research your team will actually watch/);
    expect(metaForPath("/demo").title).toMatch(/Demo — Oh Snap!/);
    expect(metaForPath("/demo/explore").title).toMatch(/Explore demo/);
    expect(metaForPath("/help").title).toMatch(/Help — Oh Snap!/);
    expect(metaForPath("/signin").title).toMatch(/Sign in — Oh Snap!/);
    expect(metaForPath("/terms").title).toMatch(/Terms/);
    expect(metaForPath("/privacy").title).toMatch(/Privacy/);
    expect(metaForPath("/feed").title).toMatch(/Feed — Oh Snap!/);
    expect(metaForPath("/feed").robots).toMatch(/noindex/);
    expect(metaForPath("/explore").title).toMatch(/Explore — Oh Snap!/);
    expect(metaForPath("/explore").robots).toMatch(/noindex/);
    expect(metaForPath("/explore").title).not.toMatch(/not found/i);
    expect(metaForPath("/this-is-missing")).toEqual(NOT_FOUND_META);
    expect(NOT_FOUND_META.title).toMatch(/Oh Snap!/);
    expect(NOT_FOUND_META.robots).toBe("noindex");
    expect(metaForPath("/admin/analytics").robots).toMatch(/noindex/);
  });
});
