import { describe, expect, it } from "vitest";
import { APP_DISPLAY_NAME, COMPANY_NAME, SITE_URL, SUPPORT_EMAIL } from "./site";

describe("site branding", () => {
  it("exposes Oh Snap! as the user-facing product name", () => {
    expect(APP_DISPLAY_NAME).toBe("Oh Snap!");
  });

  it("keeps internal domain and support identity on repofeed.ai", () => {
    expect(COMPANY_NAME).toBe("repofeed.ai");
    expect(SITE_URL).toBe("https://repofeed.ai");
    expect(SUPPORT_EMAIL).toBe("support@repofeed.ai");
  });
});
