import { describe, expect, it } from "vitest";
import {
  DIVISION_LABELS,
  DIVISION_SLUGS,
  channelLabel,
  divisionFeedPath,
  isDivisionSlug,
  parseDivisionParam,
  slugifyChannelName,
} from "./divisions";

describe("divisions", () => {
  it("exposes the five default phone channels", () => {
    expect(DIVISION_SLUGS).toEqual(["auto", "gi", "wood", "marine", "website"]);
    expect(DIVISION_LABELS.gi).toBe("GI");
    expect(DIVISION_LABELS.auto).toBe("Auto");
  });

  it("validates slug shape for defaults and custom channels", () => {
    expect(isDivisionSlug("auto")).toBe(true);
    expect(isDivisionSlug("product-research")).toBe(true);
    expect(isDivisionSlug("Food")).toBe(false);
    expect(isDivisionSlug("nope!")).toBe(false);
    expect(parseDivisionParam("marine")).toBe("marine");
    expect(parseDivisionParam("bad_slug")).toBeUndefined();
    expect(divisionFeedPath("wood")).toBe("/d/wood");
    expect(divisionFeedPath("product-research")).toBe("/d/product-research");
  });

  it("slugifies channel names", () => {
    expect(slugifyChannelName("  Product Research  ")).toBe("product-research");
    expect(slugifyChannelName("R&D / Labs")).toBe("r-d-labs");
  });

  it("resolves labels from workspace channels when provided", () => {
    expect(channelLabel("auto")).toBe("Auto");
    expect(
      channelLabel("labs", [
        {
          id: "1",
          workspaceId: "w",
          slug: "labs",
          name: "Labs",
          hint: null,
          sortOrder: 6,
          code: "CH 06",
        },
      ]),
    ).toBe("Labs");
  });
});
