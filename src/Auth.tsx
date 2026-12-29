import { useEffect, useState } from "react";
import { db, native } from "./data";
import { Brand } from "./Brand";
import { acceptInvite, lookupInvite, type Invite } from "./lib/invites";

function recoveryRedirect() {
  const origin = native
    ? String(import.meta.env.VITE_SITE_URL || "https://repofeed.ai").replace(
        /\/$/,
        "",
      )
    : location.origin;
  return origin + "/";
}

export function AuthGate({
  admin,
  inviteToken,
  recovery,
  error,
  onError,
}: {
  admin: boolean;
  inviteToken: string;
  recovery: boolean;
  error: string;
  onError: (message: string) => void;
}) {
  const [mode, setMode] = useState<"signin" | "forgot" | "sent">(
    inviteToken || recovery ? "signin" : "signin",
  );
  const [busy, wait] = useState(false);
  const [invite, setInvite] = useState<Invite | null>(null);
  const [inviteError, setInviteError] = useState("");
  const [displayName, setDisplayName] = useState("");

  useEffect(() => {
    if (!inviteToken) return;
    let active = true;
    lookupInvite(inviteToken)
      .then((row) => {
        if (!active) return;
        setInvite(row);
        setDisplayName(row.display_name);
      })
      .catch((err: Error) => {
        if (active) setInviteError(err.message);
      });
    return () => {
      active = false;
    };
  }, [inviteToken]);

  return (
    <div className="gate">
      <Brand />
      {inviteToken ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            wait(true);
            onError("");
            const form = new FormData(e.currentTarget);
            try {
              const result = await acceptInvite(
                inviteToken,
                String(form.get("password")),
                displayName || invite?.display_name || "",
              );
              if (db) {
                const signed = await db.auth.signInWithPassword({
                  email: result.email,
                  password: String(form.get("password")),
                });
                if (signed.error) throw signed.error;
              }
              location.assign(result.redirect);
            } catch (err) {
              onError(
                err instanceof Error
                  ? err.message
                  : "Could not accept this invite.",
              );
            }
            wait(false);
          }}
        >
          <h2>Set your password</h2>
          <p className="gateCopy">
            {invite
              ? `${invite.display_name}, finish joining Snap Snacks as a ${invite.role}.`
              : "Finish joining Snap Snacks with a password for this invite."}
          </p>
          <label>
            Display name
            <input
              required
              name="displayName"
              maxLength={60}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </label>
          <label>
            Password
            <input required name="password" type="password" minLength={8} />
          </label>
          <button disabled={busy || Boolean(inviteError)} className="primary">
            Save password
          </button>
          {(inviteError || error) && <p role="alert">{inviteError || error}</p>}
        </form>
      ) : recovery ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            wait(true);
            onError("");
            const form = new FormData(e.currentTarget);
            if (!db) {
              location.assign(admin ? "/admin" : "/");
              wait(false);
              return;
            }
            const { error: updateError } = await db.auth.updateUser({
              password: String(form.get("password")),
            });
            if (updateError) onError(updateError.message);
            else location.assign(admin ? "/admin" : "/");
            wait(false);
          }}
        >
          <h2>Set your password</h2>
          <p className="gateCopy">
            Choose a new password for your Snap Snacks account.
          </p>
          <label>
            New password
            <input required name="password" type="password" minLength={8} />
          </label>
          <button disabled={busy} className="primary">
            Save password
          </button>
        </form>
      ) : mode === "forgot" || mode === "sent" ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            wait(true);
            onError("");
            const email = String(new FormData(e.currentTarget).get("email"));
            if (!db) {
              setMode("sent");
              wait(false);
              return;
            }
            const { error: resetError } = await db.auth.resetPasswordForEmail(
              email,
              {
                redirectTo: recoveryRedirect(),
              },
            );
            if (resetError) onError(resetError.message);
            else setMode("sent");
            wait(false);
          }}
        >
          <h2>Forgot password</h2>
          {mode === "sent" ? (
            <p className="gateCopy">
              If that email has an account, a reset link is on its way.
            </p>
          ) : (
            <>
              <label>
                Work email
                <input required name="email" type="email" />
              </label>
              <button disabled={busy} className="primary">
                Send reset link
              </button>
            </>
          )}
          <button
            type="button"
            className="textLink"
            onClick={() => setMode("signin")}
          >
            Back to sign in
          </button>
        </form>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            wait(true);
            onError("");
            const form = new FormData(e.currentTarget);
            const { error: signError } = await db!.auth.signInWithPassword({
              email: String(form.get("email")),
              password: String(form.get("password")),
            });
            if (signError) onError(signError.message);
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
            className="textLink"
            onClick={() => setMode("forgot")}
          >
            Forgot password
          </button>
        </form>
      )}
      {!inviteToken && error && <p role="alert">{error}</p>}
    </div>
  );
}
