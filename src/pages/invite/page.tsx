import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { useWorkspace } from "@/hooks/use-workspace.ts";
import { signInPath } from "@/app-paths.ts";
import { signInAsGuest } from "@/lib/guest-access.ts";
import { appHomePath } from "@/lib/native-access.ts";
import StakeholderWelcome from "@/components/stakeholder-story/stakeholder-welcome.tsx";
import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api/complete";
import { toast } from "sonner";
import { Loader2, Users } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import Logo from "@/components/logo.tsx";

export default function InvitePage() {
  const { token: routeToken } = useParams();
  const [searchParams] = useSearchParams();
  const token = routeToken || searchParams.get("token");
  // "Share the feed" links carry ?to=channels. Kept for links already sent out.
  const toChannels = searchParams.get("to") === "channels";
  const navigate = useNavigate();
  const { user, isLoading } = useAuth();
  const { refresh, setCurrent } = useWorkspace();
  const [accepting, setAccepting] = useState(false);
  // Set while a guest session is starting, so the join finishes once it is live.
  const guestPending = useRef(false);
  const [welcome, setWelcome] = useState<{ workspaceId: string; workspaceName?: string; role: string } | null>(null);

  const { data: invite, isLoading: isLoadingInvite, error } = useQuery({
    queryKey: ["invite", "peek", token],
    queryFn: () => api.workspaces.peekInvite({ token: token! }),
    enabled: !!token,
    // Signed-out visitors wait on this before anything shows, so fail fast.
    retry: false,
  });

  // Any link that invites someone to watch gives them the story and the feed,
  // nothing else. Only editor invites open the researcher app.
  const feedOnly = toChannels || (invite?.status === "ok" && invite.role !== "editor");

  const acceptMutation = useMutation({
    mutationFn: () => api.billing.actions.acceptInvite({ token: token! }),
    onSuccess: async (workspaceId: string) => {
      toast.success("Joined workspace!");
      // Load membership before /feed so AppLayout can pick the viewer shell without a sidebar flash.
      const list = await refresh();
      const joined = list.find((w) => w.id === workspaceId || w._id === workspaceId);
      if (joined) setCurrent(joined);
      if (feedOnly) {
        // Watch links: the stakeholder story, then the feed. Researchers opening
        // their own link get the same preview and keep the full app as home.
        setWelcome({ workspaceId, workspaceName: joined?.name ?? (invite?.status === "ok" ? invite.workspaceName : undefined), role: joined?.role ?? "member" });
        return;
      }
      navigate(appHomePath());
    },
    onError: (err: unknown) => {
      toast.error(
        (err instanceof Error && err.message) || "You weren’t added to the workspace. Ask for a fresh invite link.",
      );
      setAccepting(false);
    },
  });

  useEffect(() => {
    if (!token) {
      navigate("/");
    }
  }, [token, navigate]);

  const signInUrl = signInPath(`/invite/${token}${toChannels ? "?to=channels" : ""}`);
  const inviteSettled = !isLoadingInvite;

  // Signed out: watch links stay on this page (a guest session is enough).
  // Editor invites, and links that no longer work, go through email sign-in.
  useEffect(() => {
    if (!token || isLoading || user || !inviteSettled) return;
    if (feedOnly && invite?.status === "ok") return;
    navigate(signInUrl, { replace: true });
  }, [isLoading, user, token, inviteSettled, feedOnly, invite, signInUrl, navigate]);

  const { mutate: accept } = acceptMutation;
  // A guest session has just started: finish the join now that it is live.
  useEffect(() => {
    if (!guestPending.current || !user) return;
    guestPending.current = false;
    accept();
  }, [user, accept]);

  const handleAccept = async () => {
    if (accepting) return;
    setAccepting(true);
    if (!user) {
      // No email: a guest session takes them straight to the feed.
      guestPending.current = true;
      if (await signInAsGuest()) return;
      // Guest access is not switched on for this project: sign in once instead.
      guestPending.current = false;
      navigate(signInUrl, { replace: true });
      return;
    }
    accept();
  };

  if (welcome) {
    return <StakeholderWelcome {...welcome} />;
  }

  if (!token || isLoading || isLoadingInvite) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <Logo className="mx-auto mb-4 size-12" />
            <h1 className="text-3xl font-bold">This invite no longer works</h1>
            <p className="mt-2 text-muted-foreground">
              Invite links expire and can run out of uses. Ask the person who sent it for a new one.
            </p>
          </div>
          <Button onClick={() => navigate("/")} className="w-full">
            Go Home
          </Button>
        </div>
      </div>
    );
  }

  if (!invite || invite.status !== "ok") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <Logo className="mx-auto mb-4 size-12" />
            <h1 className="text-3xl font-bold">This invite no longer works</h1>
            <p className="mt-2 text-muted-foreground">
              Invite links expire and can run out of uses. Ask the person who sent it for a new one.
            </p>
          </div>
          <Button onClick={() => navigate("/")} className="w-full">
            Go Home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <Logo className="mx-auto mb-4 size-12" />
          <h1 className="text-3xl font-bold">{feedOnly ? "Watch the research feed" : "You're Invited!"}</h1>
          <p className="mt-2 text-muted-foreground">
            {feedOnly
              ? `${invite.workspaceName} shared its research channels with you`
              : `Join the ${invite.workspaceName} workspace`}
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{feedOnly ? "Research feed" : "Workspace Invite"}</CardTitle>
            <CardDescription>
              {feedOnly ? (
                <>
                  Watch, react to and discuss what <strong>{invite.workspaceName}</strong> has published.
                </>
              ) : (
                <>
                  You've been invited to join <strong>{invite.workspaceName}</strong> as <strong>an editor</strong>.
                </>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={handleAccept} className="w-full" disabled={accepting}>
              {accepting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Accepting...
                </>
              ) : (
                <>
                  <Users className="size-4" />
                  {feedOnly ? "Open the feed" : "Accept Invite"}
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
