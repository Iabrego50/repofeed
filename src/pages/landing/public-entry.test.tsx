import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation, type Location } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const authState = vi.hoisted(() => ({
  user: null as null | { id: string; user_metadata: Record<string, unknown> },
  loading: false,
}));

const nativeState = vi.hoisted(() => ({ native: false }));

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({
    user: authState.user,
    loading: authState.loading,
    isLoading: authState.loading,
  }),
}));

vi.mock("@/lib/native", () => ({
  isNativePlatform: () => nativeState.native,
  isNativeIos: () => nativeState.native,
}));

vi.mock("@/lib/api/complete", () => ({
  api: {
    share: { publicTokenForReel: vi.fn(async () => null) },
  },
}));

const workspaceState = vi.hoisted(() => ({
  workspaces: [] as Array<{ _id: string }>,
  loading: false,
}));

vi.mock("@/hooks/use-workspace.ts", () => ({
  useWorkspace: () => ({
    workspaces: workspaceState.workspaces,
    loading: workspaceState.loading,
    current: workspaceState.workspaces[0] ?? null,
    refresh: async () => workspaceState.workspaces,
  }),
}));

vi.mock("./page.tsx", () => ({
  default: () => <div>Marketing landing with pricing</div>,
}));

vi.mock("@/pages/help/page.tsx", () => ({
  default: () => <div>Help center</div>,
}));

import PublicEntry from "./public-entry.tsx";
import { GUEST_STORY_DONE_KEY, STORY_META } from "@/lib/story-onboarding.ts";

// Location probe to capture actual navigation
function LocationProbe({ onLocation }: { onLocation: (loc: Location) => void }) {
  const location = useLocation();
  onLocation(location);
  return null;
}

function renderAt(path: string, onLocation?: (loc: Location) => void) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<PublicEntry loader={<div>loading</div>} />} />
          <Route path="/landing" element={<PublicEntry loader={<div>loading</div>} />} />
          <Route path="/welcome" element={<><div>Product story welcome</div>{onLocation && <LocationProbe onLocation={onLocation} />}</>} />
          <Route path="/feed" element={<div>App feed home</div>} />
          <Route path="/explore" element={<div>Native explore</div>} />
          <Route path="/join" element={<><div>Join code</div>{onLocation && <LocationProbe onLocation={onLocation} />}</>} />
          <Route path="/signin" element={<div>Sign in</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("PublicEntry story-first routing", () => {
  beforeEach(() => {
    localStorage.clear();
    authState.user = null;
    authState.loading = false;
    nativeState.native = false;
    workspaceState.workspaces = [];
    workspaceState.loading = false;
  });

  afterEach(() => cleanup());

  it("sends new signed-out web visitors from / to the product story", async () => {
    renderAt("/");
    await waitFor(() => {
      expect(screen.getByText(/Product story welcome/i)).toBeInTheDocument();
    });
  });

  it("does not force the story for guests who already finished it", async () => {
    localStorage.setItem(GUEST_STORY_DONE_KEY, "1");
    renderAt("/");
    await waitFor(() => {
      expect(screen.getByText(/Marketing landing with pricing/i)).toBeInTheDocument();
    });
  });

  it("lets signed-in users replay the story via /?story=1", async () => {
    authState.user = {
      id: "u1",
      user_metadata: { [STORY_META.completedAt]: "2026-01-01T00:00:00.000Z" },
    };
    renderAt("/?story=1");
    await waitFor(() => {
      expect(screen.getByText(/Product story welcome/i)).toBeInTheDocument();
    });
  });

  it("sends signed-in web users to the app home instead of the story", async () => {
    authState.user = {
      id: "u1",
      user_metadata: { [STORY_META.completedAt]: "2026-01-01T00:00:00.000Z" },
    };
    renderAt("/");
    await waitFor(() => {
      expect(screen.getByText(/App feed home/i)).toBeInTheDocument();
    });
  });

  it("serves the marketing page at /landing", async () => {
    renderAt("/landing");
    await waitFor(() => {
      expect(screen.getByText(/Marketing landing with pricing/i)).toBeInTheDocument();
    });
  });

  it("opens the native app at the join-code homepage", async () => {
    nativeState.native = true;
    renderAt("/");
    await waitFor(() => {
      expect(screen.getByText(/Join code/i)).toBeInTheDocument();
    });
  });

  it("sends a native visitor with a workspace straight to the feed", async () => {
    nativeState.native = true;
    authState.user = {
      id: "u1",
      user_metadata: { [STORY_META.completedAt]: "2026-01-01T00:00:00.000Z" },
    };
    workspaceState.workspaces = [{ _id: "ws1" }];
    renderAt("/");
    await waitFor(() => {
      expect(screen.getByText(/App feed home/i)).toBeInTheDocument();
    });
  });

  it("keeps signed-out web visitors on the product story (never /join)", async () => {
    nativeState.native = false;
    renderAt("/");
    await waitFor(() => {
      expect(screen.getByText(/Product story welcome/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/^Join code$/i)).not.toBeInTheDocument();
  });
});

describe("PublicEntry story-then-landing flow", () => {
  beforeEach(() => {
    localStorage.clear();
    authState.user = null;
    authState.loading = false;
    nativeState.native = false;
    workspaceState.workspaces = [];
    workspaceState.loading = false;
  });

  afterEach(() => cleanup());

  it("sends new visitors to the story first", async () => {
    renderAt("/");
    await waitFor(() => {
      expect(screen.getByText(/Product story welcome/i)).toBeInTheDocument();
    });
  });

  it("sends visitors who completed the story to the landing page", async () => {
    localStorage.setItem(GUEST_STORY_DONE_KEY, "1");
    renderAt("/");
    await waitFor(() => {
      expect(screen.getByText(/Marketing landing with pricing/i)).toBeInTheDocument();
    });
  });
});

describe("PublicEntry UTM preservation", () => {
  beforeEach(() => {
    localStorage.clear();
    authState.user = null;
    authState.loading = false;
    nativeState.native = false;
    workspaceState.workspaces = [];
    workspaceState.loading = false;
  });

  afterEach(() => cleanup());

  it("preserves UTM parameters when redirecting / to /welcome", async () => {
    let capturedLocation: Location | null = null;
    
    renderAt("/?utm_source=linkedin&utm_medium=paid-social&utm_id=915164274", (loc) => {
      capturedLocation = loc;
    });
    
    await waitFor(() => {
      expect(screen.getByText(/Product story welcome/i)).toBeInTheDocument();
    });
    
    expect(capturedLocation).toBeTruthy();
    expect(capturedLocation!.pathname).toBe("/welcome");
    expect(capturedLocation!.search).toBe("?utm_source=linkedin&utm_medium=paid-social&utm_id=915164274");
  });

  it("preserves hash fragments during redirects", async () => {
    let capturedLocation: Location | null = null;
    
    renderAt("/#section-anchor", (loc) => {
      capturedLocation = loc;
    });
    
    await waitFor(() => {
      expect(screen.getByText(/Product story welcome/i)).toBeInTheDocument();
    });
    
    expect(capturedLocation).toBeTruthy();
    expect(capturedLocation!.pathname).toBe("/welcome");
    expect(capturedLocation!.hash).toBe("#section-anchor");
  });

  it("preserves both query params and hash together", async () => {
    let capturedLocation: Location | null = null;
    
    renderAt("/?utm_source=test&utm_campaign=spring#intro", (loc) => {
      capturedLocation = loc;
    });
    
    await waitFor(() => {
      expect(screen.getByText(/Product story welcome/i)).toBeInTheDocument();
    });
    
    expect(capturedLocation).toBeTruthy();
    expect(capturedLocation!.pathname).toBe("/welcome");
    expect(capturedLocation!.search).toBe("?utm_source=test&utm_campaign=spring");
    expect(capturedLocation!.hash).toBe("#intro");
  });

  it("preserves UTM params when combining with ?story=1", async () => {
    authState.user = {
      id: "u1",
      user_metadata: { [STORY_META.completedAt]: "2026-01-01T00:00:00.000Z" },
    };
    
    let capturedLocation: Location | null = null;
    
    renderAt("/?story=1&utm_source=email&utm_campaign=newsletter", (loc) => {
      capturedLocation = loc;
    });
    
    await waitFor(() => {
      expect(screen.getByText(/Product story welcome/i)).toBeInTheDocument();
    });
    
    expect(capturedLocation).toBeTruthy();
    expect(capturedLocation!.pathname).toBe("/welcome");
    // Should preserve additional UTM params after ?story=1
    expect(capturedLocation!.search).toContain("story=1");
    expect(capturedLocation!.search).toContain("utm_source=email");
    expect(capturedLocation!.search).toContain("utm_campaign=newsletter");
  });

  it("preserves params when native redirects to /join", async () => {
    nativeState.native = true;
    
    let capturedLocation: Location | null = null;
    
    renderAt("/?utm_source=qr-code", (loc) => {
      capturedLocation = loc;
    });
    
    await waitFor(() => {
      expect(screen.getByText(/Join code/i)).toBeInTheDocument();
    });
    
    expect(capturedLocation).toBeTruthy();
    expect(capturedLocation!.pathname).toBe("/join");
    expect(capturedLocation!.search).toBe("?utm_source=qr-code");
  });
});
