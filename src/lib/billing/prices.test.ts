import { describe, expect, it } from "vitest";
import {
  BusinessCheckoutUnavailableError,
  isBusinessCheckoutConfigured,
  resolveBusinessExtraEditorPriceId,
  resolveStripePortalConfiguration,
  resolveStripePriceId,
  stripePriceEnvNames,
} from "./prices";

describe("Stripe price env resolution", () => {
  it("prefers monthly/yearly ids and falls back to STRIPE_PRICE_PRO / TEAM", () => {
    expect(stripePriceEnvNames("pro", "month")).toEqual(["STRIPE_PRICE_PRO_MONTHLY", "STRIPE_PRICE_PRO"]);
    expect(stripePriceEnvNames("pro", "year")).toEqual(["STRIPE_PRICE_PRO_YEARLY", "STRIPE_PRICE_PRO"]);
    expect(stripePriceEnvNames("team", "month")).toEqual(["STRIPE_PRICE_TEAM_MONTHLY", "STRIPE_PRICE_TEAM"]);
    expect(stripePriceEnvNames("team", "year")).toEqual(["STRIPE_PRICE_TEAM_YEARLY", "STRIPE_PRICE_TEAM"]);
    expect(stripePriceEnvNames("business", "month")).toEqual(["STRIPE_PRICE_BUSINESS_MONTHLY"]);
    expect(stripePriceEnvNames("business", "year")).toEqual(["STRIPE_PRICE_BUSINESS_YEARLY"]);

    expect(
      resolveStripePriceId("pro", "year", {
        STRIPE_PRICE_PRO_YEARLY: "price_year",
        STRIPE_PRICE_PRO: "price_legacy",
      }),
    ).toBe("price_year");
    expect(resolveStripePriceId("pro", "year", { STRIPE_PRICE_PRO: "price_legacy" })).toBe("price_legacy");
    expect(resolveStripePriceId("team", "month", {})).toBeUndefined();
    expect(resolveStripePriceId("business", "month", {})).toBeUndefined();
    expect(
      resolveStripePriceId("business", "month", { STRIPE_PRICE_BUSINESS_MONTHLY: "price_biz" }),
    ).toBe("price_biz");
  });

  it("resolves Business extra-editor prices without throwing when missing", () => {
    expect(resolveBusinessExtraEditorPriceId("month", {})).toBeUndefined();
    expect(
      resolveBusinessExtraEditorPriceId("year", {
        STRIPE_PRICE_BUSINESS_EXTRA_EDITOR_YEARLY: "price_extra",
      }),
    ).toBe("price_extra");
    expect(isBusinessCheckoutConfigured("month", {})).toBe(false);
    expect(
      isBusinessCheckoutConfigured("month", { STRIPE_PRICE_BUSINESS_MONTHLY: "price_biz" }),
    ).toBe(true);
    expect(new BusinessCheckoutUnavailableError().contactSales).toBe(true);
  });

  it("reads STRIPE_PORTAL_CONFIGURATION only when set", () => {
    expect(resolveStripePortalConfiguration({})).toBeUndefined();
    expect(resolveStripePortalConfiguration({ STRIPE_PORTAL_CONFIGURATION: "   " })).toBeUndefined();
    expect(resolveStripePortalConfiguration({ STRIPE_PORTAL_CONFIGURATION: "bpc_repofeed" })).toBe("bpc_repofeed");
  });
});
