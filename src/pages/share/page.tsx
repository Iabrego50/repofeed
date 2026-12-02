import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/complete";
import { Link2Off } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import Logo from "@/components/logo.tsx";
import { useIsDesktop } from "@/hooks/use-is-desktop.ts";
import ReelFeed from "../feed/_components/reel-feed.tsx";
import { FeedModeContext, type FeedMode } from "../feed/_lib/feed-mode.ts";
import { Presenter } from "@/pages/insights/deck/page.tsx";
import type { Deck } from "@/pages/insights/deck/_lib/deck.ts";
import NamePrompt from "./_components/name-prompt.tsx";
import GeneratePptButton from "./_components/generate-ppt-button.tsx";
import { DeckSelectionProvider } from "./_lib/deck-selection.ts";
import { cn } from "@/lib/utils.ts";

const secretKey = (token: string) => `fieldreel.guest.${token}`;

export default function SharePage() {
  const { token = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const isDesktop = useIsDesktop();
  const [secret, setSecret] = useState<string | null>(() =>
    token ? localStorage.getItem(secretKey(token)) : null,
  );
  const [previewDeck, setPreviewDeck] = useState<Deck | null>(null);
  const channelParam = params.get("channel") ?? undefined;
  const viewMode = params.get("view"); // 'feed' for stakeholder feed-only view

  const { data } = useQuery({
    queryKey: ["share", "feed", token, secret],
    queryFn: () => api.share.feed({ token, secret: secret ?? undefined }),
    enabled: !!token,
  });

  const { data: channelsData } = useQuery({
    queryKey: ["share", "channels", token],
    queryFn: () => api.share.workspaceChannels({ token }),
    enabled: !!token,
  });

  const selectedChannel = channelParam || channelsData?.currentChannel || null;

  const { data: channelReels } = useQuery({
    queryKey: ["share", "channelReels", token, selectedChannel],
    queryFn: () =>
      selectedChannel
        ? api.share.channelReels({ token, channelSlug: selectedChannel })
        : Promise.resolve([]),
    enabled: !!token && !!selectedChannel && selectedChannel !== channelsData?.currentChannel,
  });

  const joinMutation = useMutation({
    mutationFn: (args: { token: string; name: string }) => api.share.join(args),
  });

  const [prompting, setPrompting] = useState(false);
  const waiters = useRef<Array<(s: string | null) => void>>([]);

  const settle = (value: string | null) => {
    const pending = waiters.current;
    waiters.current = [];
    pending.forEach((w) => w(value));
    setPrompting(false);
  };

  const knownGuest = data?.guest ?? null;
  // Until feed resolves, trust the stored secret; drop it if the server rejects it.
  const validSecret = data === undefined ? secret : knownGuest ? secret : null;

  // Feed resolved without a guest for this secret — clear the stale value during render.
  if (token && data !== undefined && secret && !knownGuest) {
    localStorage.removeItem(secretKey(token));
    setSecret(null);
  }

  const ensureGuest = useCallback((): Promise<string | null> => {
    if (validSecret) return Promise.resolve(validSecret);
    return new Promise((resolve) => {
      waiters.current.push(resolve);
      setPrompting(true);
    });
  }, [validSecret]);

  // Feed-only mode for stakeholder view: no comments, no name prompt
  const isFeedOnly = viewMode === "feed";
  
  const mode = useMemo<FeedMode>(
    () => ({ 
      kind: "share", 
      token, 
      secret: isFeedOnly ? null : validSecret, // No auth for feed-only
      ensureGuest: isFeedOnly ? async () => null : ensureGuest // Disable auth prompts
    }),
    [token, validSecret, ensureGuest, isFeedOnly],
  );

  // Show channel reels if viewing a different channel, otherwise show the original study's reels
  const displayReels =
    selectedChannel && selectedChannel !== channelsData?.currentChannel
      ? channelReels ?? []
      : data?.reels ?? [];

  const reels = displayReels;
  const canExport = reels.length > 0;
  const studyTitle = data?.studyTitle ?? "Research readout";

  // Show all workspace channels (even if empty)
  const availableChannels = useMemo(
    () => channelsData?.channels || [],
    [channelsData],
  );

  const handleChannelChange = (slug: string) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (slug === channelsData?.currentChannel) {
        next.delete("channel");
      } else {
        next.set("channel", slug);
      }
      return next;
    });
  };

  // Auto-select current channel if no channel param and channels are loaded
  useEffect(() => {
    if (!channelParam && channelsData?.currentChannel && availableChannels.length > 0) {
      // Current channel is already selected by default, no need to update URL
    }
  }, [channelParam, channelsData?.currentChannel, availableChannels]);

  if (data === null) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-6 bg-paper px-5">
        <Logo />
        <Empty>
          <EmptyHeader>
            <p className="font-mono text-[11px] tracking-[0.14em] text-eyebrow uppercase">Share link</p>
            <EmptyMedia variant="icon"><Link2Off /></EmptyMedia>
            <EmptyTitle>This link isn't available</EmptyTitle>
            <EmptyDescription>It may have been turned off or the study was unpublished. Ask the person who sent it for a new link.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild variant="secondary" className="h-11 font-semibold"><Link to="/">Go to repofeed.ai</Link></Button>
          </EmptyContent>
        </Empty>
      </div>
    );
  }

  if (previewDeck) {
    return (
      <div className="dark flex h-dvh flex-col bg-studio">
        <Presenter
          deck={previewDeck}
          backLabel="Feed"
          onBack={() => setPreviewDeck(null)}
        />
      </div>
    );
  }

  // Leave-feed control only; Generate appears when N > 0 (button returns null otherwise).
  const generateOverlay = canExport ? (
    <GeneratePptButton
      studyTitle={studyTitle}
      reels={reels}
      onPreview={setPreviewDeck}
      variant="overlay"
    />
  ) : null;
  const generateAside = canExport ? (
    <GeneratePptButton
      studyTitle={studyTitle}
      reels={reels}
      onPreview={setPreviewDeck}
      variant="aside"
    />
  ) : null;

  const channelTabs = availableChannels.length > 0 && !isFeedOnly && (
    <div className="flex items-center gap-2 overflow-x-auto px-3 pb-3 pt-2 scrollbar-none">
      {availableChannels.map((channel) => {
        const isActive = channel.slug === selectedChannel;
        return (
          <button
            key={channel.slug}
            onClick={() => handleChannelChange(channel.slug)}
            className={cn(
              "shrink-0 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all min-h-[44px]",
              isActive
                ? "bg-white text-studio shadow-md"
                : "bg-white/10 text-white hover:bg-white/20 hover:scale-105",
            )}
          >
            {channel.name}
          </button>
        );
      })}
    </div>
  );

  // Feed-only view: minimal branding only
  const feedOnlyHeader = (
    <div className="absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-black/40 to-transparent">
      <div className="flex items-center px-3 py-3">
        <Link
          to="/"
          aria-label="repofeed.ai"
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border border-white/10 bg-black/40 text-white/85 backdrop-blur transition-colors hover:text-white"
        >
          <Logo withText={false} />
        </Link>
      </div>
    </div>
  );

  const header = isFeedOnly ? feedOnlyHeader : (
    <div className="absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-black via-black/95 to-black/60 backdrop-blur-sm">
      <div className="flex items-center gap-2 px-3 pb-2 pt-3">
        <Link
          to="/"
          aria-label="Back to repofeed.ai"
          className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl border border-white/10 bg-studio-panel/80 text-white/85 backdrop-blur transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Logo withText={false} />
        </Link>
        <div className="flex-1" />
        {!isDesktop && generateOverlay}
      </div>
      {channelTabs}
    </div>
  );

  return (
    <FeedModeContext.Provider value={mode}>
      <DeckSelectionProvider>
        <div className="dark relative h-dvh">
          <ReelFeed
            reels={reels}
            deepLink={params.get("reel")}
            toolbar={header}
            asideFooter={isDesktop && !isFeedOnly ? generateAside : undefined}
            empty={
              <Empty className="dark border-0 bg-transparent text-white">
                <EmptyHeader>
                  <p className="font-mono text-[11px] tracking-[0.14em] text-eyebrow uppercase">
                    {isFeedOnly ? "Shared feed" : selectedChannel ? `${availableChannels.find(c => c.slug === selectedChannel)?.name || "Channel"}` : "Shared feed"}
                  </p>
                  <EmptyTitle className="text-white">
                    {isFeedOnly 
                      ? "No scenes here yet"
                      : selectedChannel 
                        ? `Nothing published in ${availableChannels.find(c => c.slug === selectedChannel)?.name || "this channel"} yet`
                        : "No scenes here yet"}
                  </EmptyTitle>
                  <EmptyDescription className="text-white/60">
                    {isFeedOnly ? "Check back later." : selectedChannel ? "Try another channel or check back later." : "Check back later."}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            }
          />
        </div>
        {!isFeedOnly && (
          <NamePrompt
            open={prompting}
            studyTitle={data?.studyTitle ?? "this study"}
            onCancel={() => settle(null)}
            onSubmit={async (name) => {
              const res = await joinMutation.mutateAsync({ token, name });
              localStorage.setItem(secretKey(token), res.secret);
              setSecret(res.secret);
              settle(res.secret);
            }}
          />
        )}
      </DeckSelectionProvider>
    </FeedModeContext.Provider>
  );
}
