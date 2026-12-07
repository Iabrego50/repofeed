import { lazy, Suspense } from "react";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/complete";
import { useAuth } from "@/lib/auth";
import { isNativePlatform } from "@/lib/native";
import { appHomePath } from "@/lib/native-access.ts";
import { LANDING_PATH } from "@/app-paths.ts";
import PublicShell from "@/components/public-shell.tsx";
import {
  hasCompletedGuestStory,
  shouldShowWebStory,
} from "@/lib/story-onboarding.ts";
import { useWorkspace } from "@/hooks/use-workspace.ts";
import { nativeViewerHomePath } from "@/lib/native-viewer-gate.ts";

const Landing = lazy(() => import("./page.tsx"));
const HelpPage = lazy(() => import("@/pages/help/page.tsx"));

/**
 * `/` entry:
 * - Native: join-code homepage → feed once joined (no marketing, story, or pricing).
 * - Web signed-out (new): product story at `/welcome` (ends at demo email).
 * - Web signed-out (story done): marketing `/landing`.
 * - Web signed-in: app home.
 * Reel deep-links still resolve to the public share feed when sharing is on.
 */
export default function PublicEntry({ loader }: { loader: React.ReactNode }) {
  const [params] = useSearchParams();
  const { pathname, search, hash } = useLocation();
  const reelId = params.get("reel");
  const { user, loading: authLoading } = useAuth();
  const { workspaces, loading: workspacesLoading } = useWorkspace();

  const { data: token } = useQuery({
    queryKey: ["share", "publicTokenForReel", reelId],
    queryFn: () => api.share.publicTokenForReel!({ reelId: reelId! }),
    enabled: !!reelId && !isNativePlatform(),
  });

  if (pathname === "/help") {
    return (
      <PublicShell>
        <Suspense fallback={loader}>
          <HelpPage />
        </Suspense>
      </PublicShell>
    );
  }

  if (pathname === LANDING_PATH) {
    return (
      <Suspense fallback={loader}>
        <Landing />
      </Suspense>
    );
  }

  // Native app: join code only — same homepage as web /join, then the feed.
  if (isNativePlatform()) {
    if (authLoading || (user && workspacesLoading)) return <>{loader}</>;
    if (user && (workspaces?.length ?? 0) > 0) {
      return <Navigate to={nativeViewerHomePath()} replace />;
    }
    return <Navigate to={`/join${search}${hash}`} replace />;
  }

  if (reelId) {
    if (token === undefined) return <>{loader}</>;
    if (token) return <Navigate to={`/s/${token}?reel=${encodeURIComponent(reelId)}`} replace />;
  }

  if (authLoading) return <>{loader}</>;

  if (user) {
    // Anyone can replay the product story via /?story=1 (or /welcome?story=1).
    if (params.get("story") === "1") {
      return <Navigate to={`/welcome?story=1${search ? `&${search.slice(1)}` : ''}${hash}`} replace />;
    }
    return <Navigate to={appHomePath()} replace />;
  }

  if (shouldShowWebStory(user)) {
    return <Navigate to={`/welcome${search}${hash}`} replace />;
  }

  if (hasCompletedGuestStory()) {
    return <Navigate to={`${LANDING_PATH}${search}${hash}`} replace />;
  }

  return <Navigate to={`/welcome${search}${hash}`} replace />;
}
