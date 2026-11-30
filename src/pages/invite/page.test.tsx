import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const bag = vi.hoisted(() => ({
  user: { id: "u1" } as { id: string } | null,
  joinedRole: "member",
  inviteRole: "member",
  guestAllowed: false,
  listeners: new Set<() => void>(),
}));

vi.mock("@/lib/auth", async () => {
  const { useSyncExternalStore } = await import("react");
  return {
    useAuth: () => {
      const user = useSyncExternalStore(
        (notify) => {
          bag.listeners.add(notify);
          return () => bag.listeners.delete(notify);
        },
        () => bag.user,
      );
      return { user, isLoading: false };
    },
  };
});

vi.mock("@/lib/guest-access.ts", () => ({
  isGuestUser: () => false,
  signInAsGuest: vi.fn(async () => {
    if (!bag.guestAllowed) {
      return {
        ok: false as const,
        reason: "anonymous_disabled" as const,
        message: "Guest viewing isn’t available yet.",
      };
    }
    bag.user = { id: "guest1" };
    bag.listeners.forEach((notify) => notify());
    return { ok: true as const, userId: "guest1" };
  }),
}));

vi.mock("@/hooks/use-workspace.ts", () => ({
  useWorkspace: () => ({
    refresh: async () => [{ _id: "ws1", id: "ws1", name: "Acme Research", role: bag.joinedRole }],
    setCurrent: vi.fn(),
  }),
}));

vi.mock("@/lib/api/complete", () => ({
  api: {
    workspaces: {
      peekInvite: vi.fn(async () => ({ status: "ok", workspaceName: "Acme Research", role: bag.inviteRole })),
    },
    billing: { actions: { acceptInvite: vi.fn(async () => "ws1") } },
    feed: { list: vi.fn(async ({ division }: { division: string }) => (division === "auto" ? [{}] : [])) },
  },
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import InvitePage from "./page";
import { prefersChannelHome, setChannelHomePreference } from "@/lib/native-access.ts";
import { toast } from "sonner";

function Where() {
  const loc = useLocation();
  return <p data-testid="where">{`${loc.pathname}${loc.search}`}</p>;
}

function renderAt(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/invite/:token" element={<InvitePage />} />
          <Route path="*" element={<Where />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("InvitePage", () => {
  beforeEach(() => {
    bag.user = { id: "u1" };
    bag.guestAllowed = false;
    bag.joinedRole = "member";
    bag.inviteRole = "member";
    setChannelHomePreference(false);
    vi.mocked(toast.error).mockClear();
  });
  afterEach(() => {
    setChannelHomePreference(false);
  });

  it("opens the researcher app for an editor invite", async () => {
    bag.inviteRole = "editor";
    const user = userEvent.setup();
    renderAt("/invite/tok123");
    await user.click(await screen.findByRole("button", { name: /accept invite/i }));
    await waitFor(() => expect(screen.getByTestId("where")).toHaveTextContent("/feed"));
  });

  it("member watch link goes straight to a live channel feed — no story, no email", async () => {
    const user = userEvent.setup();
    renderAt("/invite/tok123");
    await user.click(await screen.findByRole("button", { name: /open the feed/i }));
    await waitFor(() => expect(screen.getByTestId("where")).toHaveTextContent("/d/auto"));
    expect(prefersChannelHome()).toBe(true);
    expect(screen.queryByRole("heading", { name: "Remember 8pm?" })).not.toBeInTheDocument();
  });

  it("opens a watch link signed out with no email: guest session, then the feed", async () => {
    bag.user = null;
    bag.guestAllowed = true;
    const user = userEvent.setup();
    renderAt("/invite/tok123");
    await user.click(await screen.findByRole("button", { name: /open the feed/i }));
    await waitFor(() => expect(screen.getByTestId("where")).toHaveTextContent("/d/auto"));
    expect(screen.queryByTestId("where")?.textContent).not.toContain("/signin");
  });

  it("does not fall back to email when guest access is off — shows an error instead", async () => {
    bag.user = null;
    const user = userEvent.setup();
    renderAt("/invite/tok123?to=channels");
    await user.click(await screen.findByRole("button", { name: /open the feed/i }));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(vi.mocked(toast.error).mock.calls[0]?.[0]).toMatch(/Guest viewing/i);
    expect(screen.queryByTestId("where")).not.toBeInTheDocument();
  });

  it("sends a signed-out editor invite through email sign-in straight away", async () => {
    bag.user = null;
    bag.guestAllowed = true;
    bag.inviteRole = "editor";
    renderAt("/invite/tok123");
    await waitFor(() => {
      const where = decodeURIComponent(screen.getByTestId("where").textContent ?? "");
      expect(where).toContain("/signin");
      expect(where).toContain("/invite/tok123");
    });
  });
});
