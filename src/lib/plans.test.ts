import { describe, expect, it } from "vitest";
import { BUSINESS_INCLUDED_EDITORS, EDITOR_LIMIT, TEAM_MIN_SEATS } from "./billing/limits";
import { PLANS, comparison, PLAN_LABEL } from "./plans";

describe("public plans match enforced limits", () => {
  it("does not claim unimplemented SSO or branding as included", () => {
    const text = PLANS.flatMap((plan) => plan.features).join(" ").toLowerCase();
    expect(text).not.toMatch(/custom branding/);
    // SSO may appear only as on-request / contact copy.
    if (/\bsso\b/.test(text)) {
      expect(text).toMatch(/sso[^.]*(on request|contact)/);
    }
  });

  it("advertises Pro / Team / Business / Enterprise publicly (no Free creator offer)", () => {
    expect(PLANS.map((p) => p.id)).toEqual(["pro", "team", "business", "enterprise"]);
    expect(PLANS.some((p) => (p.id as string) === "free")).toBe(false);
    expect(PLAN_LABEL.pro).toBe("Pro");
    expect(PLAN_LABEL.business).toBe("Business");
  });

  it("matches approved list prices and editor allotments", () => {
    const pro = PLANS.find((plan) => plan.id === "pro");
    const team = PLANS.find((plan) => plan.id === "team");
    const business = PLANS.find((plan) => plan.id === "business");
    expect(pro?.name).toBe("Pro");
    expect(pro?.price).toEqual({ month: 29, year: 24 });
    expect(pro?.yearlyTotal).toBe(288);
    expect(pro?.features.join(" ")).toMatch(new RegExp(`${EDITOR_LIMIT.pro} editor`));
    expect(team?.price).toEqual({ month: 99, year: 79 });
    expect(team?.yearlyTotal).toBe(948);
    expect(team?.features.join(" ")).toMatch(/min\. 2/);
    expect(TEAM_MIN_SEATS).toBe(2);
    expect(business?.highlight).toBe(true);
    expect(business?.price).toEqual({ month: 499, year: 399 });
    expect(business?.yearlyTotal).toBe(4788);
    expect(business?.features.join(" ")).toMatch(new RegExp(`${BUSINESS_INCLUDED_EDITORS} editors included`));
    expect(EDITOR_LIMIT.business).toBe(Number.POSITIVE_INFINITY);
  });

  it("comparison benchmarks Oh Snap! Pro against peers", () => {
    const rows = comparison("month");
    expect(rows[0]?.name).toMatch(/Oh Snap! Pro/);
    expect(rows[0]?.price).toBe("$29");
  });
});
