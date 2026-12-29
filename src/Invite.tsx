import { useEffect, useState } from "react";
import { Brand } from "./Brand";
import { db } from "./data";
import { acceptInvite, lookupInvite, type InviteRole } from "./lib/invites";

export default function InviteAccept() {
  const token = new URLSearchParams(location.search).get("token") || "";
  const [invite, setInvite] = useState<{
    email: string;
    displayName: string | null;
    role: InviteRole;
  }>();
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  useEffect(() => {
    lookupInvite(token)
      .then(setInvite)
      .catch((e) => fail(e.message));
  }, [token]);
  return (
    <div className="gate inviteGate">
      <Brand />
      {!invite && !error ? (
        <p>Checking your invite…</p>
      ) : invite ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            wait(true);
            fail("");
            const password = String(new FormData(e.currentTarget).get("password"));
            const confirm = String(new FormData(e.currentTarget).get("confirm"));
            try {
              if (password.length < 8)
                throw Error("Use a password with at least 8 characters.");
              if (password !== confirm) throw Error("Those passwords do not match.");
              const accepted = await acceptInvite(token, password);
              if (db) {
                const signed = await db.auth.signInWithPassword({
                  email: accepted.email,
                  password,
                });
                if (signed.error) throw signed.error;
              }
              location.replace(accepted.role === "researcher" ? "/admin" : "/");
            } catch (err) {
              fail(err instanceof Error ? err.message : "Please try again.");
              wait(false);
            }
          }}
        >
          <h2>
            {invite.role === "researcher"
              ? "Join Research studio"
              : "Join Snap Snacks"}
          </h2>
          <p>
            {invite.role === "researcher"
              ? "Set a password to open Research studio. You will land in /admin with no viewer tour."
              : "Set a password to open your executive research feed."}
          </p>
          <label>
            Work email
            <input value={invite.email} readOnly />
          </label>
          {invite.displayName && (
            <label>
              Display name
              <input value={invite.displayName} readOnly />
            </label>
          )}
          <label>
            Password
            <input required name="password" type="password" minLength={8} />
          </label>
          <label>
            Confirm password
            <input required name="confirm" type="password" minLength={8} />
          </label>
          <button disabled={busy} className="primary">
            {busy ? "Saving…" : "Set password and continue"}
          </button>
        </form>
      ) : (
        <a href="/">Return to sign in</a>
      )}
      <p role="alert">{error}</p>
    </div>
  );
}

export function ResetPassword({ done }: { done: () => void }) {
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  return (
    <div className="gate">
      <Brand />
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          fail("");
          const password = String(new FormData(e.currentTarget).get("password"));
          const confirm = String(new FormData(e.currentTarget).get("confirm"));
          try {
            if (!db) throw Error("Password reset is unavailable in preview.");
            if (password.length < 8)
              throw Error("Use a password with at least 8 characters.");
            if (password !== confirm) throw Error("Those passwords do not match.");
            const { error } = await db.auth.updateUser({ password });
            if (error) throw error;
            done();
          } catch (err) {
            fail(err instanceof Error ? err.message : "Please try again.");
          } finally {
            wait(false);
          }
        }}
      >
        <h2>Choose a new password</h2>
        <label>
          New password
          <input required name="password" type="password" minLength={8} />
        </label>
        <label>
          Confirm password
          <input required name="confirm" type="password" minLength={8} />
        </label>
        <button disabled={busy} className="primary">
          {busy ? "Saving…" : "Update password"}
        </button>
      </form>
      <p role="alert">{error}</p>
    </div>
  );
}
