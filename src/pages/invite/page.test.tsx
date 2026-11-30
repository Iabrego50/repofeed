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
    // Re-renders when a guest session starts, like the real provider.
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
    if (!bag.guestAllowed) return false;
    bag.user = { id: "guest1" };
    bag.listeners.forEach((notify) => notify());
    return true;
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
    // Only the Auto channel has anything published.
    feed: { list: vi.fn(async ({ division }: { division: string }) => (division === "auto" ? [{}] : [])) },
  },
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import InvitePage from "./page";
import { prefersChannelHome, setChannelHomePreference } from "@/lib/native-access.ts";
import { VIEWER_ONBOARDING_DONE_KEY } from "@/lib/story-onboarding.ts";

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
    localStorage.removeItem(VIEWER_ONBOARDING_DONE_KEY);
  });
  afterEach(() => {
    setChannelHomePreference(false);
    localStorage.removeItem(VIEWER_ONBOARDING_DONE_KEY);
  });

  it("opens the researcher app for an editor invite", async () => {
    bag.inviteRole = "editor";
    bag.joinedRole = "editor";
    const user = userEvent.setup();
    renderAt("/invite/tok123");
    await user.click(await screen.findByRole("button", { name: /accept invite/i }));
    await waitFor(() => expect(screen.getByTestId("where")).toHaveTextContent("/feed"));
    expect(prefersChannelHome()).toBe(false);
  });

  it("gives a member link from Settings the story and the feed only, with no ?to=channels needed", async () => {
    const user = userEvent.setup();
    renderAt("/invite/tok123");
    expect(await screen.findByRole("heading", { name: "Watch the research feed" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /open the feed/i }));

    expect(await screen.findByRole("heading", { name: "Remember 8pm?" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Keep watching" }));
    await user.click(screen.getByRole("button", { name: "I’d rather not dig" }));
    await user.click(screen.getByRole("button", { name: "Show me the channels" }));
    await user.click(await screen.findByRole("button", { name: /^Start watching Auto/ }));

    await waitFor(() => expect(screen.getByTestId("where")).toHaveTextContent("/d/auto"));
    expect(prefersChannelHome()).toBe(true);
  });

  it("shows the workspace owner the same thing when they try their own member link", async () => {
    bag.joinedRole = "owner";
    const user = userEvent.setup();
    renderAt("/invite/tok123");
    await user.click(await screen.findByRole("button", { name: /open the feed/i }));
    expect(await screen.findByRole("heading", { name: "Remember 8pm?" })).toBeInTheDocument();
    expect(screen.getByText("Stakeholder preview")).toBeInTheDocument();
    expect(prefersChannelHome()).toBe(false);
  });

  it("plays the stakeholder story after a feed link, then opens the feed and keeps viewers there", async () => {
    const user = userEvent.setup();
    renderAt("/invite/tok123?to=channels");
    expect(await screen.findByRole("heading", { name: "Watch the research feed" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /open the feed/i }));

    expect(await screen.findByRole("heading", { name: "Remember 8pm?" })).toBeInTheDocument();
    expect(screen.getByText("You’re in")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Keep watching" }));
    expect(screen.getByText(/^Acme Research learns something about your customers/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "I’d rather not dig" }));
    await user.click(screen.getByRole("button", { name: "Show me the channels" }));
    await user.click(await screen.findByRole("button", { name: /^Start watching Auto/ }));

    await waitFor(() => expect(screen.getByTestId("where")).toHaveTextContent("/d/auto"));
    expect(prefersChannelHome()).toBe(true);
  });

  it("previews the same story and feed for a researcher trying their own link, without changing their home", async () => {
    bag.joinedRole = "owner";
    const user = userEvent.setup();
    renderAt("/invite/tok123?to=channels");
    await user.click(await screen.findByRole("button", { name: /open the feed/i }));
    expect(await screen.findByRole("heading", { name: "Remember 8pm?" })).toBeInTheDocument();
    expect(screen.getByText("Stakeholder preview")).toBeInTheDocument();
    // Wait for the channel check, so Skip opens a channel that has something on.
    await user.click(screen.getByRole("button", { name: "Keep watching" }));
    await user.click(screen.getByRole("button", { name: "I’d rather not dig" }));
    await user.click(screen.getByRole("button", { name: "Show me the channels" }));
    await screen.findByRole("button", { name: /^Start watching/ });
    await user.click(screen.getByRole("button", { name: "Back" }));
    await user.click(screen.getByRole("button", { name: "Skip the story" }));
    await waitFor(() => expect(screen.getByTestId("where")).toHaveTextContent("/d/auto"));
    expect(prefersChannelHome()).toBe(false);
  });

  it("opens a watch link signed out with no email: one tap, then the story", async () => {
    bag.user = null;
    bag.guestAllowed = true;
    const user = userEvent.setup();
    renderAt("/invite/tok123");
    await user.click(await screen.findByRole("button", { name: /open the feed/i }));
    expect(await screen.findByRole("heading", { name: "Remember 8pm?" })).toBeInTheDocument();
    expect(screen.queryByTestId("where")).not.toBeInTheDocument();
  });

  it("falls back to email sign-in, keeping the link, when guest access is off", async () => {
    bag.user = null;
    const user = userEvent.setup();
    renderAt("/invite/tok123?to=channels");
    await user.click(await screen.findByRole("button", { name: /open the feed/i }));
    await waitFor(() => {
      const where = decodeURIComponent(screen.getByTestId("where").textContent ?? "");
      expect(where).toContain("/signin");
      expect(where).toContain("/invite/tok123?to=channels");
    });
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
