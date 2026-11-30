import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { FeedModeContext, type FeedMode } from "../_lib/feed-mode";
import type { FeedReel } from "../_lib/types";
import { DeckSelectionProvider } from "@/pages/share/_lib/deck-selection.ts";
import FeedSlide from "./feed-slide";

vi.mock("@/components/reel/reel-canvas.tsx", () => ({
  default: () => <div data-testid="reel-canvas" />,
}));

vi.mock("@/hooks/use-workspace.ts", () => ({
  useWorkspace: () => ({
    workspace: { name: "Team research", _id: "ws1" },
    current: { name: "Team research", _id: "ws1" },
  }),
}));

vi.mock("../_lib/use-feed-data.ts", () => ({
  GuestDismissed: class GuestDismissed extends Error {},
  useFeedActions: () => ({
    react: vi.fn(async () => "true"),
    recordView: vi.fn(),
  }),
}));

vi.mock("@/lib/analytics", () => ({
  track: vi.fn(),
}));

const reel: FeedReel = {
  _id: "r1",
  id: "r1",
  _creationTime: Date.now(),
  workspaceId: "ws1",
  studyId: "s1",
  position: 0,
  track: "t",
  trackIndex: 0,
  title: "Cart drop-off",
  scenes: [{ type: "hook", text: "People abandon the cart" }],
  findingIds: [],
  topics: ["checkout"],
  sourceNames: ["interviews.docx"],
  footage: null,
  warning: null,
  enabled: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  studyTitle: "Checkout study",
  commentCount: 0,
  reactions: { heart: 0 },
};

function shareMode(): FeedMode {
  return {
    kind: "share",
    token: "live-token",
    secret: null,
    ensureGuest: async () => null,
  };
}

function renderSlide(mode: "member" | "share", withExport = true) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const value: FeedMode = mode === "share" ? shareMode() : { kind: "member" };

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <FeedModeContext.Provider value={value}>
          <DeckSelectionProvider>
            <div className="h-[600px]">
              <FeedSlide
                reel={reel}
                active
                index={1}
                total={3}
                onEnded={() => undefined}
                onOpenPanel={() => undefined}
                onExport={withExport ? () => undefined : undefined}
              />
            </div>
          </DeckSelectionProvider>
        </FeedModeContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("FeedSlide Slop channel chrome", () => {
  it("shows channel header, quote, source badge, and stream actions", () => {
    for (const mode of ["share", "member"] as const) {
      const { unmount } = renderSlide(mode, mode === "member");
      expect(screen.getByText("Team research")).toBeInTheDocument();
      expect(screen.getByText("Insight scene 2 of 3")).toBeInTheDocument();
      expect(screen.getByText("Cart drop-off")).toBeInTheDocument();
      expect(screen.getByText("Checkout study")).toBeInTheDocument();
      expect(screen.getByText(/Cut from interviews\.docx/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /^like$/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /open comments/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /heard this before/i })).toBeInTheDocument();
      expect(screen.getByText(/Swipe for the next scene/i)).toBeInTheDocument();
      if (mode === "member") {
        expect(screen.getByRole("button", { name: /add to ppt/i })).toBeInTheDocument();
      } else {
        expect(screen.queryByRole("button", { name: /add to ppt/i })).not.toBeInTheDocument();
      }
      expect(screen.queryByLabelText(/save scene/i)).not.toBeInTheDocument();
      expect(screen.queryByText("#checkout")).not.toBeInTheDocument();
      unmount();
    }
  });

  it("hides Deck when export is unavailable (viewer-only)", () => {
    renderSlide("member", false);
    expect(screen.queryByRole("button", { name: /add to ppt/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^like$/i })).toBeInTheDocument();
  });
});
