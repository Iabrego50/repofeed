import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Radio, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api/complete";
import { useWorkspace } from "@/hooks/use-workspace.ts";
import { useWorkspaceChannels } from "@/hooks/use-workspace-channels.ts";
import type { WorkspaceChannel } from "@/lib/divisions";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.tsx";
import { cn } from "@/lib/utils.ts";

/**
 * Editor-only channel management on the Studies page.
 * Guests never reach this page (PermissionDenied).
 */
export default function ChannelsPanel() {
  const { current, isEditor } = useWorkspace();
  const queryClient = useQueryClient();
  const { channels, isLoading } = useWorkspaceChannels();
  const { data: studies } = useQuery({
    queryKey: ["studies", "list", current?._id],
    queryFn: () => api.studies.list({ workspaceId: current!._id }),
    enabled: !!current && isEditor,
  });

  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WorkspaceChannel | null>(null);
  const [name, setName] = useState("");
  const [selectedStudyIds, setSelectedStudyIds] = useState<string[]>([]);

  const activeStudies = useMemo(
    () => (studies ?? []).filter((s) => s.status !== "archived" && !s.isDemo),
    [studies],
  );

  const studyCountBySlug = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of studies ?? []) {
      if (!s.division) continue;
      map.set(s.division, (map.get(s.division) ?? 0) + 1);
    }
    return map;
  }, [studies]);

  const createMutation = useMutation({
    mutationFn: () =>
      api.channels.create({
        workspaceId: current!._id,
        name,
        studyIds: selectedStudyIds,
      }),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ["channels"] });
      void queryClient.invalidateQueries({ queryKey: ["studies"] });
      toast.success(`Created ${created.name}`);
      setAddOpen(false);
      setName("");
      setSelectedStudyIds([]);
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Couldn’t create channel");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () =>
      api.channels.destroy({
        workspaceId: current!._id,
        channelId: deleteTarget!.id,
      }),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ["channels"] });
      void queryClient.invalidateQueries({ queryKey: ["studies"] });
      void queryClient.invalidateQueries({ queryKey: ["feed"] });
      const n = result.detachedStudyCount;
      toast.success(
        n > 0
          ? `Deleted channel. ${n} ${n === 1 ? "study was" : "studies were"} detached (not deleted).`
          : "Channel deleted",
      );
      setDeleteTarget(null);
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Couldn’t delete channel");
    },
  });

  if (!current || !isEditor) return null;

  return (
    <section className="mt-12" aria-labelledby="studies-channels-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] tracking-[0.14em] text-eyebrow uppercase">Channels</p>
          <h2 id="studies-channels-heading" className="mt-1 text-xl font-bold tracking-tight">
            Phone channels
          </h2>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Name a channel for the iOS feed, then assign studies to it. Deleting a channel only
            detaches studies — scenes and join codes stay.
          </p>
        </div>
        <Button
          type="button"
          className="h-11 font-semibold"
          onClick={() => {
            setName("");
            setSelectedStudyIds([]);
            setAddOpen(true);
          }}
        >
          <Plus className="size-4" /> Add channel
        </Button>
      </div>

      <div className="mt-5">
        {isLoading || channels === null ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-2xl" />
            ))}
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {channels.map((channel) => {
              const count = studyCountBySlug.get(channel.slug) ?? 0;
              return (
                <li
                  key={channel.id}
                  className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
                        {channel.code}
                      </p>
                      <p className="truncate text-lg font-bold">{channel.name}</p>
                      {channel.hint ? (
                        <p className="truncate text-sm text-muted-foreground">{channel.hint}</p>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-9 shrink-0 text-destructive hover:text-destructive"
                      aria-label={`Delete ${channel.name}`}
                      onClick={() => setDeleteTarget(channel)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {count === 0
                      ? "No studies assigned"
                      : `${count} ${count === 1 ? "study" : "studies"} assigned`}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add a channel</DialogTitle>
            <DialogDescription>
              Creates a new phone feed for this workspace. You can attach studies now or later from
              a study’s review step.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              createMutation.mutate();
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="channel-name">Channel name</Label>
              <Input
                id="channel-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Product research"
                maxLength={60}
                className="h-11"
                autoFocus
              />
            </div>
            {activeStudies.length > 0 ? (
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Assign studies (optional)</legend>
                <ul className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-border p-2">
                  {activeStudies.map((s) => {
                    const checked = selectedStudyIds.includes(s._id);
                    return (
                      <li key={s._id}>
                        <label
                          className={cn(
                            "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-accent",
                            checked && "bg-accent/60",
                          )}
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(v) => {
                              setSelectedStudyIds((prev) =>
                                v ? [...prev, s._id] : prev.filter((id) => id !== s._id),
                              );
                            }}
                          />
                          <span className="min-w-0 truncate font-medium">{s.title}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="ghost" className="h-11" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-11 font-semibold"
                disabled={!name.trim() || createMutation.isPending}
              >
                {createMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Radio className="size-4" />}
                Create channel
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete channel?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes <span className="font-medium text-foreground">{deleteTarget?.name}</span> from
              the phone home screen. Studies assigned to it are detached (not deleted) and stay in
              this workspace. Scenes, comments, and the workspace join code are unchanged.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                deleteMutation.mutate();
              }}
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Deleting…
                </>
              ) : (
                "Delete channel"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
