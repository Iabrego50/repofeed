import { Link } from "react-router-dom";
import Logo from "@/components/logo.tsx";
import NativeViewerAccountMenu from "@/components/native-viewer-account-menu.tsx";
import { useWorkspace } from "@/hooks/use-workspace.ts";
import { useWorkspaceChannels } from "@/hooks/use-workspace-channels.ts";
import { isNativePlatform } from "@/lib/native";
import { FEED_PATH } from "@/app-paths.ts";
import { DIVISION_HOME_PATH, divisionFeedPath } from "@/lib/divisions.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";

/**
 * Native black home: workspace channels. Each opens its own feed.
 */
export default function DivisionHomePage() {
  const { isEditor } = useWorkspace();
  const { channels, isLoading } = useWorkspaceChannels();

  return (
    <div className="dark flex h-dvh flex-col bg-studio text-white">
      <header className="flex items-center gap-3 px-5 pb-2 pt-[max(1rem,env(safe-area-inset-top))]">
        <Logo className="text-white" />
        <div className="ml-auto flex items-center gap-2">
        {isEditor && !isNativePlatform() ? (
            <Link
              to={FEED_PATH}
              className="flex min-h-11 items-center rounded-full border border-white/20 px-4 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white"
            >
              Exit stakeholder view
            </Link>
          ) : null}
          <NativeViewerAccountMenu />
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <p className="font-mono text-[11px] font-medium tracking-[0.16em] text-eyebrow uppercase">Channels</p>
        <h1 className="mt-2 text-center text-3xl font-bold tracking-tight text-white">Pick a division</h1>
        <p className="mt-2 max-w-xs text-center text-sm text-white/55">
          Each feed is curated separately by your research team.
        </p>

        <ul className="mt-10 flex w-full max-w-sm flex-col gap-2.5">
          {isLoading || !channels ? (
            Array.from({ length: 5 }).map((_, i) => (
              <li key={i}>
                <Skeleton className="h-14 w-full rounded-2xl bg-white/10" />
              </li>
            ))
          ) : channels.length === 0 ? (
            <li className="rounded-2xl border border-white/12 px-5 py-4 text-sm text-white/60">
              No channels yet. Ask an editor to add one under Studies.
            </li>
          ) : (
            channels.map((channel) => (
              <li key={channel.id}>
                <Link
                  to={divisionFeedPath(channel.slug)}
                  className="flex min-h-14 w-full cursor-pointer items-center justify-between rounded-2xl border border-white/12 bg-white/[0.05] px-5 text-left transition-colors hover:border-mark/50 hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.99]"
                >
                  <span className="flex flex-col">
                    <span className="font-mono text-[10px] tracking-[0.14em] text-mark">{channel.code}</span>
                    <span className="text-base font-semibold tracking-wide text-white">{channel.name}</span>
                  </span>
                  {channel.hint ? (
                    <span className="text-xs font-medium text-white/45">{channel.hint}</span>
                  ) : null}
                </Link>
              </li>
            ))
          )}
        </ul>
        {/* Keep a quiet link for deep-links that land here with an empty list */}
        <Link to={DIVISION_HOME_PATH} className="sr-only">
          Channels home
        </Link>
      </main>
    </div>
  );
}
