import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/source-sans-3";
import "./tokens.css";
import "./style.css";
import { db, native, incomplete, load, type Snack } from "./data";
import Feed from "./Feed";
import Admin from "./Admin";
import InviteAccept, { ResetPassword } from "./Invite";
import type { TourResult } from "./ViewerTour";
import {
  loadMember,
  saveMemberProfile,
  shouldShowViewerTour,
  topicsFromTourResult,
  type Member,
} from "./lib/member";
import { Brand } from "./Brand";

const admin =
  import.meta.env.MODE !== "mobile" &&
  !native &&
  /^\/(admin|studies)(\/|$)/.test(location.pathname);
const invitePath = /^\/invite\/?$/.test(location.pathname);

export default function App() {
  const [session, set] = useState<string | null | undefined>(
    db ? undefined : "preview",
  );
  const [recovery, setRecovery] = useState(
    () =>
      /type=recovery/.test(location.hash) ||
      /^\/reset-password\/?$/.test(location.pathname),
  );
  const [member, setMember] = useState<Member>();
  const [replay, setReplay] = useState(false);
  const [items, update] = useState<Snack[]>();
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      set(s?.user.id ?? null);
      if (!s) {
        update(undefined);
        setMember(undefined);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);
  async function refresh() {
    update(await load());
  }
  useEffect(() => {
    if (!session || invitePath) return;
    let valid = true;
    async function start() {
      if (db) {
        const profile = await loadMember(session!);
        if (admin && profile.role !== "researcher")
          throw Error("You don’t have access to this workspace.");
        if (valid) setMember(profile);
      } else if (valid) {
        setMember(await loadMember("preview"));
      }
      const rows = await load();
      if (valid) update(rows);
    }
    start().catch((e) => {
      if (valid) fail(e.message);
    });
    function sync() {
      if (!admin && document.visibilityState === "visible")
        start().catch(() => {});
    }
    window.addEventListener("focus", sync);
    window.addEventListener("storage", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      valid = false;
      window.removeEventListener("focus", sync);
      window.removeEventListener("storage", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [session]);
  if (incomplete) return <p>Check both Supabase settings.</p>;
  if (invitePath) return <InviteAccept />;
  if (recovery && session)
    return (
      <ResetPassword
        done={() => {
          setRecovery(false);
          history.replaceState({}, "", admin ? "/admin" : "/");
        }}
      />
    );
  if (!items || !member)
    return (
      <div className="gate">
        <Brand />
        {session === null ? (
          forgot ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                wait(true);
                fail("");
                setNotice("");
                const email = String(new FormData(e.currentTarget).get("email"));
                const { error } = await db!.auth.resetPasswordForEmail(email, {
                  redirectTo: location.origin + "/reset-password",
                });
                if (error) fail(error.message);
                else
                  setNotice(
                    "If that email is on the team, a reset link is on the way.",
                  );
                wait(false);
              }}
            >
              <h2>Reset password</h2>
              <label>
                Work email
                <input required name="email" type="email" />
              </label>
              <button disabled={busy} className="primary">
                Send reset email
              </button>
              <button type="button" onClick={() => setForgot(false)}>
                Back to sign in
              </button>
            </form>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                wait(true);
                fail("");
                const f = new FormData(e.currentTarget);
                const { error } = await db!.auth.signInWithPassword({
                  email: String(f.get("email")),
                  password: String(f.get("password")),
                });
                if (error) fail(error.message);
                wait(false);
              }}
            >
              <h2>{admin ? "Research studio" : "Team sign in"}</h2>
              <label>
                Work email
                <input required name="email" type="email" />
              </label>
              <label>
                Password
                <input required name="password" type="password" />
              </label>
              <button disabled={busy} className="primary">
                Sign in
              </button>
              <button
                type="button"
                className="forgot"
                onClick={() => {
                  fail("");
                  setNotice("");
                  setForgot(true);
                }}
              >
                Forgot password
              </button>
            </form>
          )
        ) : !error ? (
          "Loading…"
        ) : (
          <>
            <a href="/">Return to feed</a>
            {db && (
              <button
                onClick={() => {
                  fail("");
                  db?.auth.signOut();
                }}
              >
                Sign out
              </button>
            )}
          </>
        )}
        <p role="status">{notice}</p>
        <p role="alert">{error}</p>
      </div>
    );
  const studio = import.meta.env.MODE !== "mobile" && admin;
  const profile = member;
  const showTour = shouldShowViewerTour(profile, { studio, replay });
  async function finishTour(result?: TourResult) {
    const onboarded_at = profile.onboarded_at ?? new Date().toISOString();
    const topics = result
      ? topicsFromTourResult(result.topic)
      : profile.topics;
    const next: Member = {
      ...profile,
      onboarded_at,
      topics,
    };
    await saveMemberProfile(profile.id, {
      onboarded_at,
      ...(result ? { topics } : {}),
    });
    setMember(next);
    setReplay(false);
  }
  return studio ? (
    <Admin items={items} refresh={refresh} user={session!} />
  ) : (
    <Feed
      user={session!}
      items={items.filter((r) => r.live)}
      member={profile}
      touring={showTour}
      onTourFinish={finishTour}
      onReplay={() => setReplay(true)}
      onMember={setMember}
    />
  );
}
createRoot(document.getElementById("root")!).render(<App />);
