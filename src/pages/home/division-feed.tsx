import { Link, Navigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Clapperboard } from "lucide-react";
import { api } from "@/lib/api/complete";
import { useWorkspace } from "@/hooks/use-workspace.ts";
import { useWorkspaceChannels } from "@/hooks/use-workspace-channels.ts";
import { useIsDesktop } from "@/hooks/use-is-desktop.ts";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import ReelFeed from "@/pages/feed/_components/reel-feed.tsx";
import GeneratePptButton from "@/pages/share/_components/generate-ppt-button.tsx";
import { DeckSelectionProvider } from "@/pages/share/_lib/deck-selection.ts";
import { Presenter } from "@/pages/insights/deck/page.tsx";
import type { Deck } from "@/pages/insights/deck/_lib/deck.ts";
import {
  DIVISION_HOME_PATH,
  channelLabel,
  divisionFeedPath,
  isDivisionSlug,
} from "@/lib/divisions.ts";
import { useState } from "react";
import { cn } from "@/lib/utils.ts";

/** Native (and previewable) feed for one division — separate stream, not a chip filter. */
export default function DivisionFeedPage() {
  const { division: raw } = useParams();
  const { current } = useWorkspace();
  const { channels, isLoading: channelsLoading } = useWorkspaceChannels();
  const isDesktop = useIsDesktop();
  const [previewDeck, setPreviewDeck] = useState<Deck | null>(null);

  const division = isDivisionSlug(raw) ? raw : null;

  const { data: reels, isLoading } = useQuery({
    queryKey: ["feed", "list", current?._id, "division", division],
    queryFn: () => api.feed.list({ workspaceId: current!._id, division: division! }),
    enabled: !!current && !!division,
  });

  if (!division) {
    return <Navigate to={DIVISION_HOME_PATH} replace />;
  }

  // Once channels load, bounce unknown slugs home (still allow defaults before migrate).
  if (!channelsLoading && channels && channels.length > 0 && !channels.some((c) => c.slug === division)) {
    return <Navigate to={DIVISION_HOME_PATH} replace />;
  }

  if (!current) return null;

  const label = channelLabel(division, channels);
  const navChannels = channels ?? [];
  const canExport = (reels?.length ?? 0) > 0;
  const generateOverlay = canExport ? (
    <GeneratePptButton
      studyTitle={`${label} · ${current.name}`}
      reels={reels ?? []}
      onPreview={setPreviewDeck}
      variant="overlay"
    />
  ) : null;
  const generateAside = canExport ? (
    <GeneratePptButton
      studyTitle={`${label} · ${current.name}`}
      reels={reels ?? []}
      onPreview={setPreviewDeck}
      variant="aside"
    />
  ) : null;

  const toolbar = (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-black/80 to-transparent px-3 pb-6 pt-[max(0.5rem,env(safe-area-inset-top))]">
      <div className="flex items-start justify-between">
        <Button
          asChild
          variant="ghost"
          className="pointer-events-auto h-11 text-white hover:bg-white/10 hover:text-white"
        >
          <Link to={DIVISION_HOME_PATH} aria-label="All channels">
            <ArrowLeft className="size-4" /> Channels
          </Link>
        </Button>
        <div className="pointer-events-auto">{!isDesktop && generateOverlay}</div>
      </div>
      {/* Change the channel without leaving the feed. */}
      <nav
        aria-label="Channels"
        className="pointer-events-auto mt-1 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] sm:justify-center"
      >
        {navChannels.map((channel) => {
          const active = channel.slug === division;
          return (
            <Link
              key={channel.id}
              to={divisionFeedPath(channel.slug)}
              replace
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                active
                  ? "border-white bg-white text-black"
                  : "border-white/25 bg-black/45 text-white/85 hover:bg-white/15 hover:text-white",
              )}
            >
              {channel.name}
            </Link>
          );
        })}
      </nav>
    </div>
  );

  const empty = (
    <Empty className="dark border-0 bg-transparent text-white">
      <EmptyHeader>
        <EmptyMedia variant="icon"><Clapperboard /></EmptyMedia>
        <EmptyTitle className="text-white">Nothing in {label} yet</EmptyTitle>
        <EmptyDescription className="text-white/60">
          Your research team hasn’t published scenes to this division. Check back soon, or pick another channel.
        </EmptyDescription>
      </EmptyHeader>
      <Button asChild variant="secondary" className="mt-4 h-11">
        <Link to={DIVISION_HOME_PATH}>Back to channels</Link>
      </Button>
    </Empty>
  );

  if (previewDeck) {
    return (
      <div className="dark flex h-full min-h-0 flex-col bg-background">
        <Presenter deck={previewDeck} backLabel={label} onBack={() => setPreviewDeck(null)} />
      </div>
    );
  }

  return (
    <DeckSelectionProvider>
      <div className="dark h-full min-h-0 bg-black">
        <ReelFeed
          reels={isLoading ? undefined : reels}
          deepLink={null}
          resetKey={`division-${division}`}
          toolbar={toolbar}
          asideFooter={isDesktop ? generateAside : undefined}
          empty={empty}
        />
      </div>
    </DeckSelectionProvider>
  );
}
