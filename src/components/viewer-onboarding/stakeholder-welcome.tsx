import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api/complete";
import { DIVISION_HOME_PATH, DIVISION_SLUGS, divisionFeedPath } from "@/lib/divisions.ts";
import { setChannelHomePreference } from "@/lib/native-access.ts";
import { hasCompletedViewerOnboarding } from "@/lib/story-onboarding.ts";
import { Spinner } from "@/components/ui/spinner.tsx";
import ViewerOnboarding from "./viewer-onboarding.tsx";

/** The first channel with something published, so nobody lands on an empty screen. */
async function firstLiveChannelPath(workspaceId: string): Promise<string> {
  try {
    const counts = await Promise.all(
      DIVISION_SLUGS.map((division) =>
        api.feed
          .list({ workspaceId, division, limit: 1 })
          .then((reels: unknown[]) => reels.length)
          .catch(() => 0),
      ),
    );
    const live = DIVISION_SLUGS.find((_, i) => counts[i]! > 0);
    return live ? divisionFeedPath(live) : DIVISION_HOME_PATH;
  } catch {
    return DIVISION_HOME_PATH;
  }
}

/**
 * What everyone sees straight after coming in through a feed link or a join
 * code: the stakeholder story, then the feed. Nothing of the researcher app.
 *
 * Viewers see the story once and are kept on the channels from then on.
 * Researchers who open their own link or code get the same thing every time,
 * as a preview, and keep the full app as their home.
 */
export default function StakeholderWelcome({
  workspaceId,
  workspaceName,
  role,
}: {
  workspaceId: string;
  workspaceName?: string;
  role?: string;
}) {
  const navigate = useNavigate();
  const isViewer = role === "member";
  const [showStory] = useState(() => !isViewer || !hasCompletedViewerOnboarding());

  useEffect(() => {
    if (isViewer) setChannelHomePreference(true);
  }, [isViewer]);

  const openFeed = useCallback(async () => {
    navigate(await firstLiveChannelPath(workspaceId), { replace: true });
  }, [navigate, workspaceId]);

  useEffect(() => {
    if (!showStory) void openFeed();
  }, [showStory, openFeed]);

  if (!showStory) {
    return (
      <div className="dark flex h-dvh items-center justify-center bg-studio">
        <Spinner className="size-6 text-white" />
      </div>
    );
  }
  return <ViewerOnboarding joined workspaceName={workspaceName} onDone={() => void openFeed()} />;
}
