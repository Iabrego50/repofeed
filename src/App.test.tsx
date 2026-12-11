import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { APP_PATHS, PROTECTED_APP_PATHS, PUBLIC_APP_PATHS } from "./app-paths";

const { sessionBag, mockUser, bag, emptyInsightSummary, workspaceRow } = vi.hoisted(() => {
  const mockUser = {
    id: "user-1",
    email: "tester@example.com",
    user_metadata: {
      name: "Test User",
      avatar_url: "",
      story_onboarding_completed_at: "2026-01-01T00:00:00.000Z",
    },
  };
  const sessionBag: {
    session: null | {
      access_token: string;
      refresh_token: string;
      token_type: string;
      expires_in: number;
      user: typeof mockUser;
    };
  } = { session: null };

  const workspaceRow = {
    workspace_id: "ws1",
    role: "owner" as "owner" | "member",
    workspaces: {
      id: "ws1",
      name: "Acme Research",
      created_by: "user-1",
      customer_id: null,
      seat_variant: null,
      seats: null,
      paid_plan: null,
      lapsed_plan: null,
      seat_overage: false,
      created_at: "2026-01-01T00:00:00.000Z",
    },
  };

  function createQuery(result: { data: unknown; error: unknown; count?: number }) {
    const query: Record<string, unknown> = {};
    const self = () => query;
    for (const method of [
      "select",
      "eq",
      "neq",
      "in",
      "is",
      "order",
      "limit",
      "gte",
      "lte",
      "ilike",
      "or",
      "match",
      "filter",
      "not",
    ]) {
      query[method] = self;
    }
    query.maybeSingle = async () => {
      const data = Array.isArray(result.data) ? (result.data[0] ?? null) : result.data;
      return { data, error: result.error };
    };
    query.single = async () => {
      const data = Array.isArray(result.data) ? (result.data[0] ?? null) : result.data;
      return { data, error: data ? result.error : { message: "not found" } };
    };
    query.upsert = async () => result;
    query.update = async () => result;
    query.insert = async () => result;
    query.delete = async () => result;
    query.then = (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
      Promise.resolve(result).then(resolve, reject);
    return query;
  }

  const client = {
    auth: {
      getSession: async () => ({ data: { session: sessionBag.session }, error: null }),
      getUser: async () => ({ data: { user: sessionBag.session?.user ?? null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }),
      signInWithOAuth: async () => ({ data: {}, error: null }),
      signInWithOtp: async () => ({ data: {}, error: null }),
      signOut: async () => ({ error: null }),
      exchangeCodeForSession: async () => ({ data: { session: sessionBag.session }, error: null }),
      verifyOtp: async () => ({ data: { session: sessionBag.session }, error: sessionBag.session ? null : { message: "No session found" } }),
      updateUser: async ({ data }: { data?: Record<string, unknown> }) => {
        if (sessionBag.session?.user && data) {
          sessionBag.session.user.user_metadata = {
            ...sessionBag.session.user.user_metadata,
            ...data,
          };
        }
        return { data: { user: sessionBag.session?.user ?? null }, error: null };
      },
    },
    from(table: string) {
      if (table === "workspace_members" && sessionBag.session) {
        return createQuery({ data: [workspaceRow], error: null, count: 1 });
      }
      if (table === "users" && sessionBag.session) {
        return createQuery({
          data: {
            id: mockUser.id,
            email: mockUser.email,
            name: mockUser.user_metadata.name,
            avatar: null,
            onboarded_at: "2026-01-01T00:00:00.000Z",
            token_identifier: mockUser.id,
            created_at: "2026-01-01T00:00:00.000Z",
          },
          error: null,
        });
      }
      if (table === "workspaces" && sessionBag.session) {
        return createQuery({ data: workspaceRow.workspaces, error: null, count: 1 });
      }
      return createQuery({ data: [], error: null, count: 0 });
    },
  };

  const emptyInsightSummary = {
    studies: [],
    reached: 0,
    guestsReached: 0,
    memberCount: 1,
    totalViews: 0,
    completionRate: 0,
    teamCompletionRate: 0,
    guestCompletionRate: 0,
    reactions: { true: 0, surprised: 0, pushback: 0 },
    openItems: 0,
    rows: [],
  };

  return { sessionBag, mockUser, bag: { client }, emptyInsightSummary, workspaceRow };
});

vi.mock("@/lib/supabase", () => ({
  supabase: bag.client,
  getBrowserSupabase: () => bag.client,
  isSupabaseConfigured: () => true,
  ensureAuthStorageReady: async () => undefined,
}));

vi.mock("@/lib/api", () => ({
  api: {
    studies: { list: async () => [] },
    feed: { list: async () => [], saved: async () => [] },
    billing: {
      getPlan: async () => ({ plan: "free" }),
      data: {
        usage: async () => ({
          studies: 0,
          editors: 1,
          seats: null,
          interval: null,
          lapsedPlan: null,
          seatOverage: false,
          trialUsed: false,
        }),
      },
      checkout: async () => ({ url: null }),
      portal: async () => ({ url: "https://billing.stripe.com/p/session/test" }),
    },
    users: {
      current: async () => ({ onboardedAt: "2026-01-01T00:00:00.000Z" }),
      update: async () => undefined,
    },
    insights: { summary: async () => emptyInsightSummary },
  },
}));

vi.mock("@/lib/api/complete", () => ({
  api: {
    studies: {
      list: async () => [],
      get: async () => null,
      listSources: async () => [],
    },
    workspaces: {
      mine: async () => [{ _id: "ws1", id: "ws1", name: "Acme Research" }],
      listInvites: async () => [],
      listMembers: async () => [],
      peekInvite: async () => {
        throw new Error("Invite not found");
      },
      rename: async () => undefined,
    },
    feed: { list: async () => [], saved: async () => [] },
    share: {
      publicTokenForReel: async ({ reelId }: { reelId: string }) =>
        reelId === "shared-reel" ? "public-token" : null,
      feed: async () => null,
      join: async () => ({}),
    },
    billing: {
      data: { usage: async () => ({ studies: 0, editors: 1 }) },
      actions: {
        acceptInvite: async () => undefined,
        createInvite: async () => ({ token: "inv" }),
        createStudy: async () => ({ _id: "s1" }),
      },
    },
    users: {
      current: async () => ({ onboardedAt: "2026-01-01T00:00:00.000Z" }),
      update: async () => undefined,
    },
  },
}));

import App from "./App";

const unmatched: string[] = [];
let warnSpy: ReturnType<typeof vi.spyOn>;
let errorSpy: ReturnType<typeof vi.spyOn>;

function trackRouteWarnings(args: unknown[]) {
  const text = args.map(String).join(" ");
  if (/No routes matched/i.test(text)) unmatched.push(text);
}

function renderAt(path: string) {
  window.history.pushState({}, "", path);
  return render(<App />);
}

async function assertVisible(path: string) {
  await waitFor(
    () => {
      const text = document.body.textContent?.replace(/\s+/g, " ").trim() ?? "";
      expect(text.length, `expected visible copy at ${path}`).toBeGreaterThan(8);
    },
    { timeout: 4000 },
  );
  expect(unmatched, `No routes matched at ${path}`).toEqual([]);
  expect(document.body.textContent).not.toMatch(/useAuth must be used within an AuthProvider/);
  expect(document.body.innerHTML.length).toBeGreaterThan(0);
}

function signedInSession() {
  sessionBag.session = {
    access_token: "token",
    refresh_token: "refresh",
    token_type: "bearer",
    expires_in: 3600,
    user: mockUser,
  };
}

function signedOutSession() {
  sessionBag.session = null;
}

function internalPathsFromLanding(): string[] {
  const hrefs = [...document.querySelectorAll("a[href]")]
    .map((el) => el.getAttribute("href") ?? "")
    .filter((href) => href.startsWith("/") && !href.startsWith("//"));
  return [...new Set(hrefs.map((href) => new URL(href, "http://app.local").pathname))];
}

describe("App routes", () => {
  beforeEach(() => {
    unmatched.length = 0;
    signedOutSession();
    localStorage.clear();
    sessionStorage.clear();
    window.history.pushState({}, "", "/");
    warnSpy = vi.spyOn(console, "warn").mockImplementation((...args) => {
      trackRouteWarnings(args);
    });
    errorSpy = vi.spyOn(console, "error").mockImplementation((...args) => {
      trackRouteWarnings(args);
    });
  });

  afterEach(() => {
    warnSpy.mockRestore();
    errorSpy.mockRestore();
    cleanup();
  });

  it("sends new signed-out visitors from / into the product story", async () => {
    expect(() => renderAt("/")).not.toThrow();
    await waitFor(() => {
      expect(window.location.pathname).toBe("/welcome");
      expect(document.body.textContent).toMatch(/Remember 8pm|Skip the story|You're on air|Oh Snap!|repofeed/i);
    });
  });

  it("serves the marketing landing at /landing", async () => {
    renderAt("/landing");
    await waitFor(() => {
      expect(screen.getByText(/Nobody reads the report/i)).toBeInTheDocument();
    });
    expect(document.body.textContent).toMatch(/Oh Snap!|repofeed/i);
  });

  it("sends signed-in visitors from / to /feed, and keeps the feed at /feed", async () => {
    signedInSession();
    renderAt("/");
    await waitFor(() => {
      expect(window.location.pathname).toBe("/feed");
      expect(document.body.textContent).toMatch(/Acme Research/);
    });
    expect(document.body.textContent).not.toMatch(/Nobody reads the report/i);
    cleanup();

    signedInSession();
    renderAt("/feed");
    await waitFor(() => {
      expect(window.location.pathname).toBe("/feed");
      expect(document.body.textContent).toMatch(/Acme Research/);
    });
    expect(document.body.textContent).not.toMatch(/Nobody reads the report/i);
    expect(document.title).toMatch(/Feed/);
  });

  it("lets an invited member who never saw the story reach the feed instead of looping to /welcome", async () => {
    signedInSession();
    const original = mockUser.user_metadata;
    const { story_onboarding_completed_at: _done, ...withoutStory } = original;
    mockUser.user_metadata = withoutStory as typeof original;
    try {
      renderAt("/feed");
      await waitFor(() => {
        expect(window.location.pathname).toBe("/feed");
        expect(document.body.textContent).toMatch(/Acme Research/);
      });
      expect(document.body.textContent).not.toMatch(/Nobody reads the report/i);
    } finally {
      mockUser.user_metadata = original;
    }
  });

  it("keeps a stakeholder who joined by code on the feed, away from the researcher app", async () => {
    signedInSession();
    workspaceRow.role = "member";
    localStorage.setItem("repofeed_channel_home", "1");
    try {
      renderAt("/feed");
      await waitFor(() => expect(window.location.pathname).toBe("/feed"));
      cleanup();
      for (const path of ["/studies", "/research-admin", "/settings"]) {
        renderAt(path);
        await waitFor(() => expect(window.location.pathname).toBe("/feed"));
        cleanup();
      }
    } finally {
      workspaceRow.role = "owner";
    }
  });

  it("leaves a researcher in the full app even if this browser was once used as a viewer", async () => {
    signedInSession();
    localStorage.setItem("repofeed_channel_home", "1");
    renderAt("/studies");
    await waitFor(() => expect(document.body.textContent).toMatch(/Acme Research/));
    expect(window.location.pathname).toBe("/studies");
  });

  it("sends a signed-in visitor from /signin to /feed", async () => {
    signedInSession();
    renderAt("/signin");
    await waitFor(() => {
      expect(window.location.pathname).toBe("/feed");
      expect(document.body.textContent).toMatch(/Acme Research/);
    });
    expect(document.body.textContent).not.toMatch(/Nobody reads the report/i);
  });

  it("redirects /dashboard to /feed for a signed-in visitor", async () => {
    signedInSession();
    renderAt("/dashboard");
    await waitFor(() => {
      expect(window.location.pathname).toBe("/feed");
      expect(document.body.textContent).toMatch(/Acme Research/);
    });
    expect(document.body.textContent).not.toMatch(/Nobody reads the report/i);
  });

  it("sends a signed-out /?reel= visitor into the story when sharing is off", async () => {
    renderAt("/?reel=reel-1");
    await waitFor(() => {
      expect(window.location.pathname).toBe("/welcome");
      expect(document.body.textContent).toMatch(/Remember 8pm|Skip the story|You're on air|Oh Snap!|repofeed/i);
    });
  });

  it("sends a signed-out /?reel= visitor to the public share URL when sharing is on", async () => {
    renderAt("/?reel=shared-reel");
    await waitFor(() => {
      expect(window.location.pathname).toBe("/s/public-token");
      expect(window.location.search).toBe("?reel=shared-reel");
    });
  });

  it("crawls every internal landing href and every route without an unmatched warning", async () => {
    renderAt("/landing");
    await waitFor(() => {
      expect(screen.getByText(/Nobody reads the report/i)).toBeInTheDocument();
    });
    const landingPaths = internalPathsFromLanding();
    expect(landingPaths).toEqual(expect.arrayContaining(["/demo", "/help", "/signin"]));
    cleanup();

    const paths = [...new Set([...landingPaths, ...APP_PATHS, "/not-a-real-page"])];
    for (const path of paths) {
      unmatched.length = 0;
      signedOutSession();
      renderAt(path);
      await assertVisible(path);
      cleanup();
    }
  });

  it("redirects signed-out visitors from protected routes to sign-in", async () => {
    for (const path of PROTECTED_APP_PATHS) {
      unmatched.length = 0;
      renderAt(path);
      await waitFor(() => {
        expect(window.location.pathname).toBe("/signin");
        expect(screen.getByRole("heading", { name: /sign in to (Oh Snap!|keep your channel)/i })).toBeInTheDocument();
      });
      expect(unmatched).toEqual([]);
      cleanup();
    }
  });

  it("renders public routes signed-out with visible copy", async () => {
    const expected: Record<string, RegExp> = {
      // Root sends new visitors into the product story.
      "/": /Remember 8pm|Skip the story|You're on air|Oh Snap!|repofeed/i,
      "/landing": /Nobody reads the report/i,
      "/for/research-repository": /research repository people open/i,
      "/demo": /Demo feed|Supperly|Help that became homework|That's the whole study/i,
      // Researcher-only demo tools: signed-out visitors are sent back to the feed.
      "/demo/insights": /Demo feed|Supperly|Help that became homework|That's the whole study/i,
      "/demo/explore": /Demo feed|Supperly|Help that became homework|That's the whole study/i,
      "/demo/deck": /Demo feed|Supperly|Help that became homework|That's the whole study/i,
      "/help": /How can we help/i,
      "/terms": /terms of service/i,
      "/privacy": /privacy policy/i,
      "/signin": /Sign in to Oh Snap!/i,
      "/login": /Sign in to Oh Snap!/i,
      "/auth": /Sign in to Oh Snap!/i,
      "/auth/callback": /Signing you in|Something went wrong|No session found|new link/i,
      "/auth/confirm": /Signing you in|Something went wrong|No session found|new link/i,
      "/s/test-token": /isn't available|No scenes here yet/i,
      "/share/test-token": /isn't available|No scenes here yet/i,
      "/invite/test-token": /Sign in to Oh Snap!|invite no longer works|You're Invited/i,
      "/welcome": /Remember 8pm|Skip the story|Oh Snap!|repofeed/i,
    };

    for (const path of PUBLIC_APP_PATHS) {
      unmatched.length = 0;
      renderAt(path);
      const pattern = expected[path];
      await waitFor(() => {
        expect(document.body.textContent ?? "", path).toMatch(pattern);
      });
      expect(unmatched, path).toEqual([]);
      cleanup();
    }
  });

  it("renders protected routes signed-in with visible copy and no unmatched warning", async () => {
    signedInSession();
    for (const path of [...PROTECTED_APP_PATHS, "/", "/help"]) {
      unmatched.length = 0;
      signedInSession();
      renderAt(path);
      await assertVisible(path);
      expect(window.location.pathname === "/signin").toBe(false);
      cleanup();
    }
  });

  it("shows a real 404 page instead of an empty body", async () => {
    renderAt("/this-scene-is-missing");
    await waitFor(() => {
      expect(screen.getByText(/this scene doesn't exist/i)).toBeInTheDocument();
      expect(screen.getByText(/error 404/i)).toBeInTheDocument();
    });
    expect(unmatched).toEqual([]);
  });

  it("hides /admin/analytics from signed-out visitors as a 404", async () => {
    renderAt("/admin/analytics");
    await waitFor(() => {
      expect(screen.getByText(/this scene doesn't exist/i)).toBeInTheDocument();
    });
    expect(unmatched).toEqual([]);
    expect(document.body.textContent).not.toMatch(/Ad spend|Growth|Product analytics/i);
  });

  it("hides /admin/analytics from a signed-in non-admin as a 404", async () => {
    signedInSession();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "Not found" }), { status: 404 }),
    );
    renderAt("/admin/analytics");
    await waitFor(() => {
      expect(screen.getByText(/this scene doesn't exist/i)).toBeInTheDocument();
    });
    expect(unmatched).toEqual([]);
    expect(document.body.textContent).not.toMatch(/Ad spend|Growth|Product analytics/i);
    expect(document.body.textContent).not.toMatch(/Hide my own activity/i);
  });
});
