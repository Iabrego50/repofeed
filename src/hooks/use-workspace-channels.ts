import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/complete";
import { useWorkspace } from "@/hooks/use-workspace.ts";
import type { WorkspaceChannel } from "@/lib/divisions";

/** Workspace channel list for editors and members (guests included via membership). */
export function useWorkspaceChannels() {
  const { current } = useWorkspace();
  const query = useQuery({
    queryKey: ["channels", "list", current?._id],
    queryFn: () => api.channels.list({ workspaceId: current!._id }),
    enabled: !!current,
  });

  return {
    channels: (query.data ?? null) as WorkspaceChannel[] | null,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}
