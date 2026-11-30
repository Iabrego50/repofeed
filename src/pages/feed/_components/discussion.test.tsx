import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FeedModeContext } from "../_lib/feed-mode";
import Discussion from "./discussion";

const bag = vi.hoisted(() => ({
  user: { id: "g1", is_anonymous: true, user_metadata: {} } as {
    id: string;
    is_anonymous?: boolean;
    user_metadata?: Record<string, unknown>;
    email?: string | null;
  },
  profile: { id: "g1", name: "Guest", email: "" } as {
    id: string;
    name?: string;
    email: string;
  },
  addComment: vi.fn(async (_args?: unknown) => undefined),
  saveDisplayName: vi.fn(async (name: string) => name.trim()),
}));

vi.mock("@/lib/auth", () => ({
  useOptionalAuth: () => ({
    user: bag.user,
    profile: bag.profile,
  }),
}));

vi.mock("../_lib/use-feed-data.ts", () => ({
  GuestDismissed: class GuestDismissed extends Error {},
  useFeedActions: () => ({
    addComment: (args: unknown) => bag.addComment(args),
  }),
  useReelComments: () => [],
}));

vi.mock("@/lib/guest-display-name.ts", async () => {
  const actual = await vi.importActual<typeof import("@/lib/guest-display-name")>(
    "@/lib/guest-display-name.ts",
  );
  return {
    ...actual,
    saveDisplayName: (name: string) => bag.saveDisplayName(name),
  };
});

vi.mock("@/lib/analytics", () => ({
  track: vi.fn(),
}));

function renderDiscussion() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <FeedModeContext.Provider value={{ kind: "member" }}>
        <Discussion reelId="r1" />
      </FeedModeContext.Provider>
    </QueryClientProvider>,
  );
}

describe("Discussion guest name prompt", () => {
  beforeEach(() => {
    bag.user = { id: "g1", is_anonymous: true, user_metadata: {} };
    bag.profile = { id: "g1", name: "Guest", email: "" };
    bag.addComment.mockReset().mockResolvedValue(undefined);
    bag.saveDisplayName.mockReset().mockImplementation(async (name: string) => name.trim());
  });

  it("asks anonymous guests for a name before the first comment", async () => {
    const user = userEvent.setup();
    renderDiscussion();

    await user.type(screen.getByPlaceholderText(/leave a note/i), "Looks right");
    await user.click(screen.getByRole("button", { name: /^post$/i }));

    expect(await screen.findByRole("heading", { name: /what'?s your name/i })).toBeInTheDocument();
    expect(bag.addComment).not.toHaveBeenCalled();

    await user.type(screen.getByPlaceholderText(/jane smith/i), "Sam");
    await user.click(screen.getByRole("button", { name: /^continue$/i }));

    await waitFor(() => {
      expect(bag.saveDisplayName).toHaveBeenCalledWith("Sam");
      expect(bag.addComment).toHaveBeenCalledWith(
        expect.objectContaining({ reelId: "r1", body: "Looks right" }),
      );
    });
  });

  it("skips the prompt when the guest already has a display name", async () => {
    bag.profile = { id: "g1", name: "Sam", email: "" };
    const user = userEvent.setup();
    renderDiscussion();

    await user.type(screen.getByPlaceholderText(/leave a note/i), "Looks right");
    await user.click(screen.getByRole("button", { name: /^post$/i }));

    await waitFor(() => {
      expect(bag.addComment).toHaveBeenCalled();
    });
    expect(screen.queryByRole("heading", { name: /what'?s your name/i })).not.toBeInTheDocument();
    expect(bag.saveDisplayName).not.toHaveBeenCalled();
  });

  it("skips the prompt for signed-in members with a known name", async () => {
    bag.user = { id: "u1", is_anonymous: false, email: "ada@example.com", user_metadata: { name: "Ada" } };
    bag.profile = { id: "u1", name: "Ada", email: "ada@example.com" };
    const user = userEvent.setup();
    renderDiscussion();

    await user.type(screen.getByPlaceholderText(/leave a note/i), "Looks right");
    await user.click(screen.getByRole("button", { name: /^post$/i }));

    await waitFor(() => {
      expect(bag.addComment).toHaveBeenCalled();
    });
    expect(screen.queryByRole("heading", { name: /what'?s your name/i })).not.toBeInTheDocument();
  });
});
