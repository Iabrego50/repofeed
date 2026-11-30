import { beforeEach, describe, expect, it, vi } from "vitest";

const bag = vi.hoisted(() => ({
  signInAnonymously: vi.fn(),
  upsert: vi.fn(),
  getSession: vi.fn(),
  configured: true,
}));

vi.mock("./supabase", () => ({
  ensureAuthStorageReady: vi.fn(async () => undefined),
  getBrowserSupabase: () => {
    if (!bag.configured) return null;
    return {
      auth: {
        signInAnonymously: bag.signInAnonymously,
        getSession: bag.getSession,
      },
      from: () => ({
        upsert: bag.upsert,
      }),
    };
  },
}));

import { isGuestUser, signInAsGuest } from "./guest-access";

describe("guest-access", () => {
  beforeEach(() => {
    bag.configured = true;
    bag.signInAnonymously.mockReset();
    bag.upsert.mockReset().mockResolvedValue({});
    bag.getSession.mockReset().mockResolvedValue({ data: { session: {} } });
  });

  it("detects anonymous users", () => {
    expect(isGuestUser({ is_anonymous: true })).toBe(true);
    expect(isGuestUser({ is_anonymous: false })).toBe(false);
    expect(isGuestUser(null)).toBe(false);
  });

  it("creates a guest session and upserts a profile row", async () => {
    bag.signInAnonymously.mockResolvedValue({
      data: { user: { id: "anon-1", is_anonymous: true } },
      error: null,
    });
    const result = await signInAsGuest();
    expect(result).toEqual({ ok: true, userId: "anon-1" });
    expect(bag.upsert).toHaveBeenCalled();
    expect(bag.getSession).toHaveBeenCalled();
  });

  it("reports when anonymous sign-ins are disabled (no email fallback)", async () => {
    bag.signInAnonymously.mockResolvedValue({
      data: { user: null },
      error: { message: "Anonymous sign-ins are disabled", status: 422, code: "anonymous_provider_disabled" },
    });
    const result = await signInAsGuest();
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("anonymous_disabled");
      expect(result.message).toMatch(/Anonymous sign-ins/i);
    }
  });

  it("fails closed when Supabase is not configured", async () => {
    bag.configured = false;
    const result = await signInAsGuest();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("not_configured");
  });
});
