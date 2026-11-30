import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DIVISION_HOME_PATH, divisionFeedPath } from "@/lib/divisions.ts";
import { setChannelHomePreference } from "@/lib/native-access.ts";
import { hasCompletedViewerOnboarding } from "@/lib/story-onboarding.ts";
import { Spinner } from "@/components/ui/spinner.tsx";
import { firstLiveChannel, loadChannels, type ChannelInfo } from "./channel-info.ts";
import StakeholderStory from "./stakeholder-story.tsx";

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
  const [channels, setChannels] = useState<ChannelInfo[] | undefined>(undefined);

  useEffect(() => {
    if (isViewer) setChannelHomePreference(true);
  }, [isViewer]);

  useEffect(() => {
    let cancelled = false;
    void loadChannels(workspaceId).then((loaded) => {
      if (!cancelled) setChannels(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [workspaceId]);

  // Returning viewers skip the story and go straight to something that is on.
  useEffect(() => {
    if (showStory || !channels) return;
    const live = firstLiveChannel(channels);
    navigate(live ? divisionFeedPath(live) : DIVISION_HOME_PATH, { replace: true });
  }, [showStory, channels, navigate]);

  if (!showStory) {
    return (
      <div className="dark flex h-dvh items-center justify-center bg-studio">
        <Spinner className="size-6 text-white" />
      </div>
    );
  }
  return (
    <StakeholderStory
      workspaceName={workspaceName}
      channels={channels}
      preview={!isViewer}
      onDone={(path) => navigate(path, { replace: true })}
    />
  );
}
