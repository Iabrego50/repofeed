import { describe, expect, it, vi, beforeEach } from "vitest";

const updateUser = vi.fn();
const usersUpdate = vi.fn();

vi.mock("@/lib/api/complete", () => ({
  api: {
    users: {
      update: (...args: unknown[]) => usersUpdate(...args),
    },
  },
}));

vi.mock("./supabase", () => ({
  getBrowserSupabase: () => ({
    auth: { updateUser },
  }),
}));

import {
  isUsableDisplayName,
  resolveKnownDisplayName,
  saveDisplayName,
} from "./guest-display-name";

describe("guest display name", () => {
  beforeEach(() => {
    usersUpdate.mockReset().mockResolvedValue(undefined);
    updateUser.mockReset().mockResolvedValue({ data: {}, error: null });
  });

  it("rejects blank and placeholder names", () => {
    expect(isUsableDisplayName("")).toBe(false);
    expect(isUsableDisplayName(" ")).toBe(false);
    expect(isUsableDisplayName("A")).toBe(false);
    expect(isUsableDisplayName("Guest")).toBe(false);
    expect(isUsableDisplayName("anonymous")).toBe(false);
    expect(isUsableDisplayName("Priya")).toBe(true);
  });

  it("prefers a real profile name over Guest placeholder", () => {
    expect(
      resolveKnownDisplayName({ is_anonymous: true, user_metadata: { name: "Guest" } }, "Guest"),
    ).toBeNull();
    expect(
      resolveKnownDisplayName({ is_anonymous: true, user_metadata: {} }, "Priya"),
    ).toBe("Priya");
  });

  it("uses auth metadata when the profile is still Guest", () => {
    expect(
      resolveKnownDisplayName(
        { is_anonymous: true, user_metadata: { name: "Alex" } },
        "Guest",
      ),
    ).toBe("Alex");
  });

  it("does not invent a name from email for anonymous guests", () => {
    expect(
      resolveKnownDisplayName(
        { is_anonymous: true, email: "guest@example.com", user_metadata: {} },
        null,
      ),
    ).toBeNull();
  });

  it("can fall back to email local-part for signed-in members", () => {
    expect(
      resolveKnownDisplayName(
        { is_anonymous: false, email: "ada@example.com", user_metadata: {} },
        null,
      ),
    ).toBe("ada");
  });

  it("persists the name on users + auth metadata", async () => {
    await expect(saveDisplayName("  Sam Rivera  ")).resolves.toBe("Sam Rivera");
    expect(usersUpdate).toHaveBeenCalledWith({ name: "Sam Rivera" });
    expect(updateUser).toHaveBeenCalledWith({ data: { name: "Sam Rivera" } });
  });

  it("rejects unusable names on save", async () => {
    await expect(saveDisplayName("Guest")).rejects.toThrow(/at least 2/i);
    expect(usersUpdate).not.toHaveBeenCalled();
  });
});
