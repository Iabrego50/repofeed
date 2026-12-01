import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/native-viewer-account-menu.tsx", () => ({
  default: () => <div data-testid="account-menu" />,
}));

const role = vi.hoisted(() => ({ isEditor: false }));
vi.mock("@/hooks/use-workspace.ts", () => ({
  useWorkspace: () => ({ current: { _id: "ws1", name: "Acme" }, isEditor: role.isEditor }),
}));

vi.mock("@/hooks/use-workspace-channels.ts", () => ({
  useWorkspaceChannels: () => ({
    channels: [
      { id: "1", workspaceId: "ws1", slug: "auto", name: "Auto", hint: "Automotive", sortOrder: 1, code: "CH 01" },
      { id: "2", workspaceId: "ws1", slug: "gi", name: "GI", hint: "General Industrial", sortOrder: 2, code: "CH 02" },
      { id: "3", workspaceId: "ws1", slug: "wood", name: "Wood", hint: "Wood", sortOrder: 3, code: "CH 03" },
      { id: "4", workspaceId: "ws1", slug: "marine", name: "Marine", hint: "Marine", sortOrder: 4, code: "CH 04" },
      { id: "5", workspaceId: "ws1", slug: "website", name: "Website", hint: "Website", sortOrder: 5, code: "CH 05" },
    ],
    isLoading: false,
  }),
}));

import DivisionHomePage from "./division-home.tsx";

describe("DivisionHomePage", () => {
  afterEach(() => cleanup());

  it("renders five division pills linking to separate feeds", () => {
    render(
      <MemoryRouter>
        <DivisionHomePage />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { name: /Pick a division/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /CH 01.*Auto/i })).toHaveAttribute("href", "/d/auto");
    expect(screen.getByRole("link", { name: /CH 02.*GI/i })).toHaveAttribute("href", "/d/gi");
    expect(screen.getByRole("link", { name: /CH 03.*Wood/i })).toHaveAttribute("href", "/d/wood");
    expect(screen.getByRole("link", { name: /CH 04.*Marine/i })).toHaveAttribute("href", "/d/marine");
    expect(screen.getByRole("link", { name: /CH 05.*Website/i })).toHaveAttribute("href", "/d/website");
    // Stakeholders get no route into the researcher app.
    expect(screen.queryByRole("link", { name: /Exit stakeholder view/i })).not.toBeInTheDocument();
  });

  it("gives a researcher previewing the stakeholder view a way back", () => {
    role.isEditor = true;
    try {
      render(
        <MemoryRouter>
          <DivisionHomePage />
        </MemoryRouter>,
      );
      expect(screen.getByRole("link", { name: /Exit stakeholder view/i })).toHaveAttribute("href", "/feed");
    } finally {
      role.isEditor = false;
    }
  });
});
