import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, Copy, Eye, Link2, Loader2, Search } from "lucide-react";
import { api } from "@/lib/api/complete";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import PageHeader from "@/components/page-header.tsx";
import UserAvatar from "@/components/user-avatar.tsx";
import { useWorkspace } from "@/hooks/use-workspace.ts";
import { useWorkspaceChannels } from "@/hooks/use-workspace-channels.ts";
import { SHAREABLE_ORIGIN } from "@/lib/site.ts";
import {
  channelLabel,
  divisionFeedPath,
  isDivisionSlug,
  type DivisionSlug,
} from "@/lib/divisions.ts";
import type { Role, StudyStatus } from "@/schema/validators.ts";
import StatusBadge from "@/pages/studies/_components/status-badge.tsx";

type Study = Awaited<ReturnType<typeof api.studies.list>>[number];

const CARD = "rounded-[1.5rem] border border-border bg-card p-5 shadow-lift";
const EYEBROW = "font-mono text-[11px] tracking-[0.14em] text-eyebrow uppercase";
const STATUSES: StudyStatus[] = ["draft", "generating", "review", "published", "archived"];
const STATUS_LABEL: Record<StudyStatus, string> = {
  draft: "Draft",
  generating: "Generating",
  review: "In review",
  published: "Published",
  archived: "Archived",
};
const ROLES: Role[] = ["owner", "editor", "member"];

const message = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

/** The link a stakeholder opens to get the channels and the feed, and nothing else. */
const feedShareUrl = (token: string) => `${SHAREABLE_ORIGIN}/invite/${token}?to=channels`;

/**
 * Share the feed with stakeholders. The link adds them as viewers, so access is
 * controlled by the same membership rules as everything else: they sign in once,
 * land on the channel list, and can be removed under People.
 */
function ShareFeed({ workspaceId }: { workspaceId: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const { data: joinCode } = useQuery({
    queryKey: ["workspaces", "joinCode", workspaceId],
    queryFn: () => api.workspaces.getJoinCode({ workspaceId }),
  });
  const createMutation = useMutation({
    mutationFn: () =>
      api.workspaces.createInvite({ workspaceId, role: "member", expiresInDays: 30, maxUses: 500 }),
    onSuccess: (invite: { token: string }) => setUrl(feedShareUrl(invite.token)),
    onError: (err: unknown) => toast.error(message(err, "Couldn't create the link")),
  });
  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy. Select the link and copy it manually.");
    }
  };

  return (
    <section className={CARD} aria-labelledby="ra-share-title">
      <p className={EYEBROW}>Stakeholders</p>
      <h2 id="ra-share-title" className="mt-2 text-xl font-bold tracking-tight">
        Share the feed
      </h2>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        Send one link. Stakeholders sign in once and get only the channels and the feed: they can switch
        channels, watch, like and comment, and can&apos;t see studies, uploads or settings. The link works for 30
        days and up to 500 people.
      </p>
      {url ? (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <Label htmlFor="ra-share-link">Feed link</Label>
            <Input
              id="ra-share-link"
              readOnly
              value={url}
              className="mt-1 h-11 text-xs"
              onFocus={(e) => e.currentTarget.select()}
            />
          </div>
          <Button className="h-11" onClick={() => void copy()}>
            <Copy className="size-4" /> Copy link
          </Button>
        </div>
      ) : (
        <Button className="mt-4 h-11" disabled={createMutation.isPending} onClick={() => createMutation.mutate()}>
          {createMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Link2 className="size-4" />}
          Create feed link
        </Button>
      )}
      <div className="mt-5 rounded-2xl border border-border p-4">
        <p className="text-sm font-semibold">Or give them a code</p>
        <p className="mt-1 text-sm text-muted-foreground">
          They go to{" "}
          <span className="font-mono text-foreground">{SHAREABLE_ORIGIN.replace(/^https?:\/\//, "")}/join</span>, type
          the code, sign in once, watch a short intro and land on the channels.
        </p>
        <p className="mt-2 font-mono text-2xl font-bold tracking-[0.2em]" aria-label="Join code">
          {joinCode ?? "········"}
        </p>
        {joinCode ? (
          <Button asChild variant="outline" className="mt-3 h-11">
            <Link to={`/join?code=${joinCode}`}>
              <Eye className="size-4" /> Preview as a stakeholder
            </Link>
          </Button>
        ) : null}
        <p className="mt-2 text-xs text-muted-foreground">
          The preview plays their intro and opens the feed with no researcher menus. Use the account menu to come
          back.
        </p>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        To turn a link off, revoke it under{" "}
        <Link className="underline" to="/settings">
          Invites
        </Link>
        . To retire the code, regenerate it in Settings. To remove one person, use People below.
      </p>
    </section>
  );
}

/** Headline counts, straight from the studies list. */
function Overview({ studies, memberCount }: { studies: Study[] | undefined; memberCount: number | undefined }) {
  const tiles = [
    { label: "Studies", value: studies?.length },
    { label: "Published", value: studies?.filter((s) => s.status === "published").length },
    { label: "In review", value: studies?.filter((s) => s.status === "review").length },
    { label: "People", value: memberCount },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {tiles.map((t) => (
        <div key={t.label} className={CARD}>
          <dt className={EYEBROW}>{t.label}</dt>
          <dd className="mt-2 text-3xl font-bold tracking-tight">
            {t.value === undefined ? <Skeleton className="h-9 w-12" /> : t.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Find an insight across every study in the workspace. */
function InsightSearch({ workspaceId, studies }: { workspaceId: string; studies: Study[] | undefined }) {
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const { data: results, isFetching, error } = useQuery({
    queryKey: ["research-admin", "search", workspaceId, query],
    queryFn: () => api.feed.search({ workspaceId, query }),
    enabled: query.length >= 2,
  });
  const studyTitle = useMemo(() => new Map((studies ?? []).map((s) => [s._id, s.title])), [studies]);

  return (
    <section className={CARD} aria-labelledby="ra-search-title">
      <p className={EYEBROW}>Insights</p>
      <h2 id="ra-search-title" className="mt-2 text-xl font-bold tracking-tight">
        Search every insight
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Matches insight titles and themes across all studies in this workspace.
      </p>
      <form
        className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(draft.trim());
        }}
      >
        <div className="min-w-0 flex-1">
          <Label htmlFor="ra-search">Search insights</Label>
          <Input
            id="ra-search"
            className="mt-1 h-11"
            placeholder="e.g. onboarding, pricing, reminders"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        </div>
        <Button type="submit" className="h-11" disabled={draft.trim().length < 2}>
          {isFetching ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
          Search
        </Button>
      </form>

      <div className="mt-4" aria-live="polite">
        {error ? (
          <p className="text-sm text-destructive">{message(error, "Search failed")}</p>
        ) : query.length < 2 ? null : results === undefined ? (
          <Skeleton className="h-12 w-full" />
        ) : results.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No insights match “{query}”.{" "}
            <Link className="font-medium underline" to={`/explore?q=${encodeURIComponent(query)}&ask=1`}>
              Ask it as a question in Explore
            </Link>
          </p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              {results.length} {results.length === 1 ? "insight" : "insights"} for “{query}”
            </p>
            <ul className="mt-2 divide-y divide-border">
              {results.map((r) => (
                <li key={r._id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{r.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {studyTitle.get(r.studyId) ?? "Study"}
                      {r.track ? ` · ${r.track}` : ""}
                    </p>
                  </div>
                  <Button asChild variant="ghost" className="h-11">
                    <Link to={`/studies/${r.studyId}`}>
                      Open study <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>
            <Link
              className="mt-2 inline-block text-sm font-medium underline"
              to={`/explore?q=${encodeURIComponent(query)}`}
            >
              See these in Explore
            </Link>
          </>
        )}
      </div>
    </section>
  );
}

/** Every study, with its status and channel, editable in place. */
function Studies({ studies }: { studies: Study[] | undefined }) {
  const queryClient = useQueryClient();
  const { channels } = useWorkspaceChannels();
  const [status, setStatus] = useState<StudyStatus | "all">("all");
  const [channel, setChannel] = useState<DivisionSlug | "all" | "none">("all");
  const channelOptions = channels ?? [];

  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["studies"] });
  const channelMutation = useMutation({
    mutationFn: (args: { studyId: string; division: DivisionSlug | null }) => api.studies.updateDetails(args),
    onSuccess: () => {
      refresh();
      toast.success("Channel updated");
    },
    onError: (err: unknown) => toast.error(message(err, "Couldn't update the channel")),
  });
  const publishMutation = useMutation({
    mutationFn: (studyId: string) => api.studies.publish({ studyId }),
    onSuccess: () => {
      refresh();
      toast.success("Study published");
    },
    onError: (err: unknown) => toast.error(message(err, "Couldn't publish")),
  });
  const archiveMutation = useMutation({
    mutationFn: (studyId: string) => api.studies.archive({ studyId }),
    onSuccess: () => {
      refresh();
      toast.success("Study archived. It no longer appears in feeds.");
    },
    onError: (err: unknown) => toast.error(message(err, "Couldn't archive")),
  });

  const shown = (studies ?? []).filter((s) => {
    if (status !== "all" && s.status !== status) return false;
    if (channel === "none") return !s.division;
    if (channel !== "all") return s.division === channel;
    return true;
  });
  const busy = channelMutation.isPending || publishMutation.isPending || archiveMutation.isPending;

  return (
    <section className={CARD} aria-labelledby="ra-studies-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className={EYEBROW}>Library</p>
          <h2 id="ra-studies-title" className="mt-2 text-xl font-bold tracking-tight">
            Studies{" "}
            {studies && <span className="text-sm font-normal text-muted-foreground">{shown.length} of {studies.length}</span>}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <div>
            <Label htmlFor="ra-filter-status">Status</Label>
            <NativeSelect
              id="ra-filter-status"
              className="mt-1 h-11"
              value={status}
              onChange={(e) => setStatus(e.target.value as StudyStatus | "all")}
            >
              <NativeSelectOption value="all">All statuses</NativeSelectOption>
              {STATUSES.map((s) => (
                <NativeSelectOption key={s} value={s}>
                  {STATUS_LABEL[s]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <div>
            <Label htmlFor="ra-filter-channel">Channel</Label>
            <NativeSelect
              id="ra-filter-channel"
              className="mt-1 h-11"
              value={channel}
              onChange={(e) => setChannel(e.target.value as DivisionSlug | "all" | "none")}
            >
              <NativeSelectOption value="all">All channels</NativeSelectOption>
              <NativeSelectOption value="none">No channel</NativeSelectOption>
              {channelOptions.map((d) => (
                <NativeSelectOption key={d.id} value={d.slug}>
                  {d.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        </div>
      </div>

      {studies === undefined ? (
        <Skeleton className="mt-4 h-24 w-full" />
      ) : studies.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          No studies yet.{" "}
          <Link className="font-medium underline" to="/studies/new">
            Upload your first study
          </Link>
        </p>
      ) : shown.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">No studies match these filters.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {shown.map((s) => {
            const division = isDivisionSlug(s.division) ? s.division : "";
            return (
              <li key={s._id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1 basis-56">
                  <Link className="font-medium underline-offset-2 hover:underline" to={`/studies/${s._id}`}>
                    {s.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {s.publishedAt
                      ? `Published ${new Date(s.publishedAt).toLocaleDateString()}`
                      : `Created ${new Date(s._creationTime).toLocaleDateString()}`}
                  </p>
                </div>
                <StatusBadge status={s.status as StudyStatus} />
                <NativeSelect
                  className="h-11"
                  aria-label={`Channel for ${s.title}`}
                  value={division}
                  disabled={busy}
                  onChange={(e) =>
                    channelMutation.mutate({
                      studyId: s._id,
                      division: isDivisionSlug(e.target.value) ? e.target.value : null,
                    })
                  }
                >
                  <NativeSelectOption value="">No channel</NativeSelectOption>
                  {channelOptions.map((d) => (
                    <NativeSelectOption key={d.id} value={d.slug}>
                      {d.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                {s.status === "review" && (
                  <Button className="h-11" disabled={busy} onClick={() => publishMutation.mutate(s._id)}>
                    Publish
                  </Button>
                )}
                {s.status === "published" && (
                  <Button
                    variant="outline"
                    className="h-11"
                    disabled={busy}
                    aria-label={`Archive ${s.title}`}
                    onClick={() => archiveMutation.mutate(s._id)}
                  >
                    Archive
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** What is live on each phone channel. */
function Channels({ studies }: { studies: Study[] | undefined }) {
  const { channels } = useWorkspaceChannels();
  const list = channels ?? [];
  return (
    <section className={CARD} aria-labelledby="ra-channels-title">
      <p className={EYEBROW}>Phone channels</p>
      <h2 id="ra-channels-title" className="mt-2 text-xl font-bold tracking-tight">
        What each channel is showing
      </h2>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {list.map((d) => {
          const live = (studies ?? []).filter((s) => s.status === "published" && s.division === d.slug).length;
          return (
            <li key={d.id}>
              <Link
                to={divisionFeedPath(d.slug)}
                className="block rounded-2xl border border-border p-4 transition-colors hover:bg-secondary"
              >
                <span className="block text-lg font-bold tracking-tight">{channelLabel(d.slug, list)}</span>
                <span className="block text-sm text-muted-foreground">
                  {studies === undefined ? "…" : live === 0 ? "Nothing live" : `${live} live ${live === 1 ? "study" : "studies"}`}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Who is in the workspace and what they can do. */
function People({ workspaceId, isOwner }: { workspaceId: string; isOwner: boolean }) {
  const queryClient = useQueryClient();
  const { data: members } = useQuery({
    queryKey: ["workspaces", "members", workspaceId],
    queryFn: () => api.workspaces.listMembers({ workspaceId }),
  });
  const roleMutation = useMutation({
    mutationFn: (args: { workspaceId: string; userId: string; role: Role }) => api.workspaces.setMemberRole(args),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["workspaces", "members", workspaceId] });
      toast.success("Role updated");
    },
    onError: (err: unknown) => toast.error(message(err, "Couldn't change the role")),
  });

  return (
    <section className={CARD} aria-labelledby="ra-people-title">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className={EYEBROW}>Team</p>
          <h2 id="ra-people-title" className="mt-2 text-xl font-bold tracking-tight">
            People and roles{" "}
            {members && <span className="text-sm font-normal text-muted-foreground">{members.length}</span>}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Owners manage the workspace, editors create and publish, members watch.
          </p>
        </div>
        <Button asChild variant="outline" className="h-11">
          <Link to="/settings">Invites and join code</Link>
        </Button>
      </div>
      <ul className="mt-4 divide-y divide-border">
        {members === undefined
          ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="my-2 h-12 w-full" />)
          : members.map((m) => (
              <li key={m._id} className="flex flex-wrap items-center gap-3 py-3">
                <UserAvatar name={m.name} src={m.avatar} className="size-9" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {m.name}
                    {m.isMe && <span className="text-muted-foreground"> (you)</span>}
                  </p>
                  {m.email && <p className="truncate text-xs text-muted-foreground">{m.email}</p>}
                </div>
                {isOwner && !m.isMe ? (
                  <NativeSelect
                    className="h-11"
                    aria-label={`Role for ${m.name ?? "member"}`}
                    value={m.role}
                    disabled={roleMutation.isPending}
                    onChange={(e) =>
                      roleMutation.mutate({ workspaceId, userId: m.userId, role: e.target.value as Role })
                    }
                  >
                    {ROLES.map((r) => (
                      <NativeSelectOption key={r} value={r}>
                        {r[0].toUpperCase() + r.slice(1)}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                ) : (
                  <span className="text-sm text-muted-foreground">{m.role}</span>
                )}
              </li>
            ))}
      </ul>
    </section>
  );
}

/**
 * One place for the people who run research in a workspace: find any insight,
 * see every study and where it is published, check what each phone channel is
 * showing, and manage who can do what.
 */
export default function ResearchAdminPage() {
  const { current, isEditor, isOwner } = useWorkspace();
  const workspaceId = current?._id;
  const { data: studies } = useQuery({
    queryKey: ["studies", "list", workspaceId],
    queryFn: () => api.studies.list({ workspaceId: workspaceId as string }),
    enabled: Boolean(workspaceId) && isEditor,
  });
  const { data: members } = useQuery({
    queryKey: ["workspaces", "members", workspaceId],
    queryFn: () => api.workspaces.listMembers({ workspaceId: workspaceId as string }),
    enabled: Boolean(workspaceId) && isEditor,
  });

  if (!current || !workspaceId) return null;
  if (!isEditor) {
    return (
      <div className="mx-auto max-w-4xl px-5 py-8 lg:py-12">
        <PageHeader
          eyebrow="Workspace"
          title="Research admin"
          description="You don't have access to this page. Ask a workspace owner to make you an editor."
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-5 py-8 lg:py-12">
      <PageHeader
        eyebrow={current.name}
        title="Research admin"
        description="Find any insight, see where every study is published, and manage your team."
        actions={
          <Button asChild className="h-11">
            <Link to="/studies/new">New study</Link>
          </Button>
        }
      />
      <Overview studies={studies} memberCount={members?.length} />
      <ShareFeed workspaceId={workspaceId} />
      <InsightSearch workspaceId={workspaceId} studies={studies} />
      <Studies studies={studies} />
      <Channels studies={studies} />
      <People workspaceId={workspaceId} isOwner={isOwner} />
    </div>
  );
}
