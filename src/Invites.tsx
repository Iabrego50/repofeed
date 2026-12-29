import { useEffect, useState } from "react";
import {
  createInvite,
  listInvites,
  resendInvite,
  revokeInvite,
  type Invite,
  type InviteRole,
} from "./lib/invites";

export default function Invites() {
  const [rows, setRows] = useState<Invite[]>([]);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<InviteRole>("viewer");
  const [link, setLink] = useState("");
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const [notice, setNotice] = useState("");

  async function refresh() {
    setRows(await listInvites());
  }

  useEffect(() => {
    let active = true;
    listInvites()
      .then((next) => {
        if (active) setRows(next);
      })
      .catch((err: Error) => {
        if (active) fail(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="invites">
      <div className="heading">
        <h1>Invites</h1>
      </div>
      <form
        className="inviteForm"
        onSubmit={(e) => {
          e.preventDefault();
          wait(true);
          fail("");
          void createInvite(email, name, role)
            .then(async (result) => {
              setLink(result.link);
              setNotice(
                result.emailSent
                  ? "Invite email sent. You can also copy the link."
                  : "Invite created. Copy the link if email is not available.",
              );
              setEmail("");
              setName("");
              await refresh();
            })
            .catch((err: Error) => fail(err.message))
            .finally(() => wait(false));
        }}
      >
        <label>
          Work email
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Display name
          <input
            required
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <fieldset>
          <legend>Invite type</legend>
          <label>
            <input
              type="radio"
              name="role"
              checked={role === "viewer"}
              onChange={() => setRole("viewer")}
            />
            Viewer
          </label>
          <label>
            <input
              type="radio"
              name="role"
              checked={role === "researcher"}
              onChange={() => setRole("researcher")}
            />
            Researcher
          </label>
        </fieldset>
        <button className="primary" disabled={busy}>
          {role === "researcher" ? "Create researcher invite" : "Invite viewer"}
        </button>
      </form>
      {link && (
        <div className="inviteLink">
          <input readOnly value={link} aria-label="Invite link" />
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(link);
              setNotice("Invite link copied.");
            }}
          >
            Copy link
          </button>
        </div>
      )}
      {notice && <p className="notice">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      <div className="library">
        {rows.map((row) => (
          <div key={row.id} className="inviteRow">
            <span>
              <strong>{row.display_name}</strong>
              <small>
                {row.email} · {row.role} · {row.status}
              </small>
            </span>
            {row.status !== "accepted" && (
              <span className="pair">
                <button
                  type="button"
                  onClick={() =>
                    void resendInvite(row.id)
                      .then(async (result) => {
                        setLink(result.link);
                        setNotice(
                          "New invite link ready. The previous link no longer works.",
                        );
                        await refresh();
                      })
                      .catch((err: Error) => fail(err.message))
                  }
                >
                  Resend
                </button>
                {row.status === "pending" && (
                  <button
                    type="button"
                    onClick={() =>
                      void revokeInvite(row.id)
                        .then(refresh)
                        .catch((err: Error) => fail(err.message))
                    }
                  >
                    Revoke
                  </button>
                )}
              </span>
            )}
          </div>
        ))}
        {!rows.length && <p>No invites yet.</p>}
      </div>
    </section>
  );
}
