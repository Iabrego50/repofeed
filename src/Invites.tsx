import { useEffect, useState } from "react";
import {
  createInvite,
  listInvites,
  resendInvite,
  revokeInvite,
  type Invite,
  type InviteRole,
} from "./lib/invites";
import { db } from "./data";

export default function Invites() {
  const [rows, setRows] = useState<Invite[]>([]);
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const [link, setLink] = useState("");
  const [viewerEmail, setViewerEmail] = useState("");
  const [viewerName, setViewerName] = useState("");
  const [researcherEmail, setResearcherEmail] = useState("");
  const [researcherName, setResearcherName] = useState("");

  async function refresh() {
    setRows(await listInvites());
  }
  useEffect(() => {
    let active = true;
    listInvites()
      .then((next) => {
        if (active) setRows(next);
      })
      .catch((e) => {
        if (active) fail(e.message);
      });
    return () => {
      active = false;
    };
  }, []);

  async function run(task: () => Promise<void>) {
    wait(true);
    fail("");
    try {
      await task();
      await refresh();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Please try again.");
    } finally {
      wait(false);
    }
  }

  function invite(role: InviteRole, sendEmail: boolean) {
    const email = role === "viewer" ? viewerEmail : researcherEmail;
    const displayName = role === "viewer" ? viewerName : researcherName;
    return run(async () => {
      const created = await createInvite({
        email,
        displayName,
        role,
        sendEmail,
      });
      setLink(created.link || "");
      if (role === "viewer") {
        setViewerEmail("");
        setViewerName("");
      } else {
        setResearcherEmail("");
        setResearcherName("");
      }
    });
  }

  const pending = rows.filter((row) => row.status === "pending" || row.status === "expired");
  const accepted = rows.filter((row) => row.status === "accepted");
  const closed = rows.filter((row) => row.status === "revoked");

  return (
    <section className="invites">
      {!db && (
        <div className="notice">
          Preview invites stay in this browser. Open a copied researcher link to
          try the set-password screen.
        </div>
      )}
      <div className="inviteGrid">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void invite("viewer", true);
          }}
        >
          <h2>Invite a viewer</h2>
          <p>Executives get an email, set a password, then see the viewer tour.</p>
          <label>
            Work email
            <input
              required
              type="email"
              value={viewerEmail}
              onChange={(e) => setViewerEmail(e.target.value)}
            />
          </label>
          <label>
            Display name
            <input
              required
              maxLength={60}
              value={viewerName}
              onChange={(e) => setViewerName(e.target.value)}
            />
          </label>
          <button className="primary" disabled={busy}>
            Send viewer invite
          </button>
        </form>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void invite("researcher", true);
          }}
        >
          <h2>Invite a researcher</h2>
          <p>
            Researchers get a special link to /admin. Email it, or copy the link
            instead.
          </p>
          <label>
            Work email
            <input
              required
              type="email"
              value={researcherEmail}
              onChange={(e) => setResearcherEmail(e.target.value)}
            />
          </label>
          <label>
            Display name
            <input
              maxLength={60}
              value={researcherName}
              onChange={(e) => setResearcherName(e.target.value)}
            />
          </label>
          <div className="pair">
            <button className="primary" disabled={busy}>
              Email researcher invite
            </button>
            <button
              type="button"
              disabled={busy || !researcherEmail}
              onClick={() => void invite("researcher", false)}
            >
              Create copyable link
            </button>
          </div>
        </form>
      </div>
      {link && (
        <div className="inviteLink">
          <label>
            Researcher invite link
            <input readOnly value={link} />
          </label>
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText(link)}
          >
            Copy link
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <InviteTable
        title="Pending invites"
        rows={pending}
        busy={busy}
        onResend={(id, sendEmail) =>
          run(async () => {
            const resent = await resendInvite(id, sendEmail);
            if (resent.link) setLink(resent.link);
          })
        }
        onRevoke={(id) => run(async () => void (await revokeInvite(id)))}
      />
      <InviteTable title="Accepted invites" rows={accepted} busy={busy} />
      {!!closed.length && (
        <InviteTable title="Revoked invites" rows={closed} busy={busy} />
      )}
    </section>
  );
}

function InviteTable({
  title,
  rows,
  busy,
  onResend,
  onRevoke,
}: {
  title: string;
  rows: Invite[];
  busy: boolean;
  onResend?: (id: string, sendEmail: boolean) => void;
  onRevoke?: (id: string) => void;
}) {
  return (
    <div className="inviteList">
      <h2>{title}</h2>
      {!rows.length && <p>None yet.</p>}
      {rows.map((row) => (
        <div className="inviteRow" key={row.id}>
          <div>
            <strong>{row.displayName || row.email}</strong>
            <small>
              {row.email} · {row.role} · {row.status}
            </small>
          </div>
          {onResend && (
            <button
              disabled={busy}
              onClick={() => onResend(row.id, true)}
            >
              Resend
            </button>
          )}
          {onResend && row.role === "researcher" && (
            <button
              disabled={busy}
              onClick={() => onResend(row.id, false)}
            >
              New link
            </button>
          )}
          {onRevoke && row.status !== "revoked" && (
            <button disabled={busy} onClick={() => onRevoke(row.id)}>
              Revoke
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
