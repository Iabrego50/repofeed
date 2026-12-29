import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/bricolage-grotesque";
import "./style.css";
import { db, native, incomplete, load, type Snack } from "./data";
import Feed from "./Feed";
import Admin from "./Admin";

const admin =
  import.meta.env.MODE !== "mobile" &&
  !native &&
  /^\/(admin|studies)(\/|$)/.test(location.pathname);
import { Brand } from "./Brand";
export default function App() {
  const [session, set] = useState<string | null | undefined>(
    db ? undefined : "preview",
  );
  const [items, update] = useState<Snack[]>();
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  useEffect(() => {
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((_, s) => {
      set(s?.user.id ?? null);
      if (!s) update(undefined);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  async function refresh() {
    update(await load());
  }
  useEffect(() => {
    if (!session) return;
    let valid = true;
    async function start() {
      if (db) {
        const { data, error } = await db
          .from("snack_members")
          .select("role")
          .eq("id", session)
          .maybeSingle();
        if (error) throw error;
        if (!data || (admin && data.role !== "researcher"))
          throw Error("You don’t have access to this workspace.");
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
  if (!items)
    return (
      <div className="gate">
        <Brand />
        {session === null ? (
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
          </form>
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
        <p role="alert">{error}</p>
      </div>
    );
  return import.meta.env.MODE !== "mobile" && admin ? (
    <Admin items={items} refresh={refresh} user={session!} />
  ) : (
    <Feed user={session!} items={items.filter((r) => r.live)} />
  );
}
createRoot(document.getElementById("root")!).render(<App />);
