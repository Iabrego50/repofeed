import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/bricolage-grotesque";
import "./style.css";
import { db, native, incomplete, load, type Snack } from "./data";
import Feed from "./Feed";
import Admin from "./Admin";
import { AuthGate } from "./Auth";
import Onboarding from "./Onboarding";
import { loadMember, type Member } from "./lib/member";
import { Brand } from "./Brand";

const admin =
  import.meta.env.MODE !== "mobile" &&
  !native &&
  /^\/(admin|studies)(\/|$)/.test(location.pathname);

export default function App() {
  const inviteToken = new URLSearchParams(location.search).get("invite") || "";
  const [session, set] = useState<string | null | undefined>(
    db ? undefined : "preview",
  );
  const [recovery, setRecovery] = useState(
    () =>
      new URLSearchParams(location.hash.slice(1)).get("type") === "recovery",
  );
  const [member, setMember] = useState<Member>();
  const [items, update] = useState<Snack[]>();
  const [error, fail] = useState("");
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
    if (!session || inviteToken || recovery) return;
    let valid = true;
    async function start() {
      const profile = await loadMember(session!);
      if (db && admin && profile.role !== "researcher")
        throw Error("You don’t have access to this workspace.");
      const rows = await load();
      if (valid) {
        setMember(profile);
        update(rows);
      }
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
  }, [session, inviteToken, recovery]);
  if (incomplete) return <p>Check both Supabase settings.</p>;
  if (inviteToken || recovery || !items || !member)
    return session === null || inviteToken || recovery || !items ? (
      session === null || inviteToken || recovery ? (
        <AuthGate
          admin={admin}
          inviteToken={inviteToken}
          recovery={recovery}
          error={error}
          onError={fail}
        />
      ) : (
        <div className="gate">
          <Brand />
          {!error ? (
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
          <p role="alert">{error}</p>
        </div>
      )
    ) : (
      <div className="gate">
        <Brand />
        Loading…
      </div>
    );
  if (!admin && member.role === "viewer" && !member.onboarded_at)
    return (
      <Onboarding
        member={member}
        topics={[
          ...new Set(
            items.filter((item) => item.live).map((item) => item.topic),
          ),
        ]}
        onDone={setMember}
      />
    );
  return import.meta.env.MODE !== "mobile" && admin ? (
    <Admin items={items} refresh={refresh} user={session!} />
  ) : (
    <Feed
      user={session!}
      items={items.filter((r) => r.live)}
      member={member}
      onMember={setMember}
    />
  );
}
createRoot(document.getElementById("root")!).render(<App />);
