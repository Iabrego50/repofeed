import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/use-workspace.ts", () => ({
  useWorkspace: () => ({ current: { _id: "ws1", name: "Acme Research" } }),
}));
vi.mock("@/hooks/use-is-desktop.ts", () => ({ useIsDesktop: () => true }));
vi.mock("@/hooks/use-workspace-channels.ts", () => ({
  useWorkspaceChannels: () => ({
    channels: [
      { id: "1", workspaceId: "ws1", slug: "auto", name: "Auto", hint: null, sortOrder: 1, code: "CH 01" },
      { id: "2", workspaceId: "ws1", slug: "gi", name: "GI", hint: null, sortOrder: 2, code: "CH 02" },
      { id: "3", workspaceId: "ws1", slug: "wood", name: "Wood", hint: null, sortOrder: 3, code: "CH 03" },
      { id: "4", workspaceId: "ws1", slug: "marine", name: "Marine", hint: null, sortOrder: 4, code: "CH 04" },
      { id: "5", workspaceId: "ws1", slug: "website", name: "Website", hint: null, sortOrder: 5, code: "CH 05" },
    ],
    isLoading: false,
  }),
}));
vi.mock("@/lib/api/complete", () => ({ api: { feed: { list: vi.fn(async () => []) } } }));
vi.mock("@/pages/feed/_components/reel-feed.tsx", () => ({
  default: ({ toolbar }: { toolbar: ReactNode }) => <div>{toolbar}</div>,
}));
vi.mock("@/pages/share/_components/generate-ppt-button.tsx", () => ({ default: () => null }));
vi.mock("@/pages/insights/deck/page.tsx", () => ({ Presenter: () => null }));

import DivisionFeedPage from "./division-feed.tsx";

describe("DivisionFeedPage", () => {
  afterEach(() => cleanup());

  it("lets a viewer change the channel from inside the feed", () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={["/d/wood"]}>
          <Routes>
            <Route path="/d/:division" element={<DivisionFeedPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const nav = screen.getByRole("navigation", { name: "Channels" });
    const links = Array.from(nav.querySelectorAll("a"));
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/d/auto", "/d/gi", "/d/wood", "/d/marine", "/d/website"]);
    expect(screen.getByRole("link", { name: "Wood" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Auto" })).not.toHaveAttribute("aria-current");
  });
});
