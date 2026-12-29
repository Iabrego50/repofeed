import { HttpError } from "./http.js";

function fromAddress() {
  return (
    String(process.env.RESEND_FROM ?? "").trim() ||
    "Snap Snacks <beth.t@example.com>"
  );
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function sendInviteEmail(options: {
  to: string;
  displayName: string | null;
  role: "viewer" | "researcher";
  link: string;
}) {
  const key = String(process.env.RESEND_API_KEY ?? "").trim();
  if (!key) throw new HttpError(503, "RESEND_API_KEY is not configured");
  const name = options.displayName?.trim() || "there";
  const researcher = options.role === "researcher";
  const subject = researcher
    ? "Your Snap Snacks Research studio invite"
    : "Your Snap Snacks invite";
  const intro = researcher
    ? "You have been invited to Research studio, where you publish bite-size research for executives."
    : "You have been invited to Snap Snacks, a bite-size research feed for executives.";
  const html = `<!doctype html>
<html>
  <body style="margin:0;background:#f6f8fb;color:#102d48;font-family:Georgia,serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f8fb;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border-radius:20px;padding:32px;border:1px solid #dfe5ee;">
            <tr><td style="font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#3d5ccf;font-family:Arial,sans-serif;">Snap Snacks</td></tr>
            <tr><td style="padding-top:12px;font-size:28px;line-height:1.15;color:#062d4e;">Hello ${escapeHtml(name)}</td></tr>
            <tr><td style="padding-top:14px;font-size:16px;line-height:1.5;font-family:Arial,sans-serif;">${intro}</td></tr>
            <tr><td style="padding-top:24px;">
              <a href="${escapeHtml(options.link)}" style="display:inline-block;background:#3d5ccf;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:24px;font-family:Arial,sans-serif;font-weight:700;">Set your password</a>
            </td></tr>
            <tr><td style="padding-top:18px;font-size:13px;line-height:1.5;color:#52667d;font-family:Arial,sans-serif;">This link expires in 7 days and can be used once. If you did not expect this invite, you can ignore the email.</td></tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromAddress(),
      to: [options.to],
      subject,
      html,
    }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new HttpError(
      502,
      detail ? "Could not send the invite email." : "Could not send the invite email.",
    );
  }
}
