import { describe, expect, test } from "vitest";
import { hashInviteToken, inviteStatus } from "./api/_lib/invites";
import { orderTopics } from "./src/lib/member";

describe("invite helpers", () => {
  test("hashes tokens without storing the raw value", () => {
    const hash = hashInviteToken("viewer-token");
    expect(hash).toHaveLength(64);
    expect(hash).not.toContain("viewer-token");
    expect(hashInviteToken("viewer-token")).toBe(hash);
  });

  test("marks used, revoked, and expired invites", () => {
    expect(
      inviteStatus({
        accepted_at: null,
        revoked_at: null,
        expires_at: new Date(Date.now() + 10000).toISOString(),
      }),
    ).toBe("pending");
    expect(
      inviteStatus({
        accepted_at: new Date().toISOString(),
        revoked_at: null,
        expires_at: new Date(Date.now() + 10000).toISOString(),
      }),
    ).toBe("accepted");
    expect(
      inviteStatus({
        accepted_at: null,
        revoked_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 10000).toISOString(),
      }),
    ).toBe("revoked");
    expect(
      inviteStatus({
        accepted_at: null,
        revoked_at: null,
        expires_at: new Date(Date.now() - 1000).toISOString(),
      }),
    ).toBe("expired");
  });
});

test("preferred topics lead the feed order", () => {
  expect(orderTopics(["Checkout", "Payments", "Support"], ["Support", "Checkout"])).toEqual([
    "Support",
    "Checkout",
    "Payments",
  ]);
});
