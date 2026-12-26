const RESEND_API_URL = "https://api.resend.com/emails";

interface SendEmailResult {
  ok: boolean;
  error?: string;
}

async function sendResendEmail(
  to: string,
  subject: string,
  html: string
): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "noreply@bald.dog";
  if (!apiKey) {
    return { ok: false, error: "RESEND_API_KEY not configured" };
  }

  try {
    const res = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `bald.dog ARCADE <${from}>`,
        to: [to],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      return { ok: false, error: `Resend ${res.status}: ${text.slice(0, 200)}` };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Unknown Resend error",
    };
  }
}

function wrapArcadeEmailLayout(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>${title}</title></head>
<body style="margin:0;padding:0;background-color:#0a0a0c;color:#f4f4f6;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#0a0a0c;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#141418;border:1px solid #2a2a32;padding:28px;">
          <tr>
            <td style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#f59e0b;font-weight:bold;padding-bottom:12px;">
              bald.dog ARCADE
            </td>
          </tr>
          <tr>
            <td style="font-size:20px;font-weight:bold;color:#ffffff;padding-bottom:16px;">
              ${title}
            </td>
          </tr>
          <tr>
            <td style="font-size:14px;line-height:1.6;color:#d1d5db;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding-top:24px;border-top:1px solid #2a2a32;font-size:12px;color:#9ca3af;">
              This contribution is 100% voluntary to support the project and does not grant in-game advantages or exclusive features.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendSupporterThankYouEmail(
  to: string,
  username: string
): Promise<SendEmailResult> {
  const html = wrapArcadeEmailLayout(
    "👑 Thank you for supporting bald.dog ARCADE!",
    `<p>Hi <strong>${username}</strong>,</p>
     <p>We have received your voluntary crypto donation to support the project.</p>
     <p>Your visual <strong>👑 Supporter</strong> badge is now active <strong>forever</strong> next to your username across the platform.</p>
     <p>You can view your history and manage your linked wallets from your <a href="https://bald.dog/profile?tab=supporter" style="color:#f59e0b;">bald.dog profile</a>.</p>`
  );
  return sendResendEmail(to, "👑 Thank you for being a lifetime bald.dog Supporter!", html);
}

export async function sendWelcomeEmail(
  to: string,
  username: string
): Promise<SendEmailResult> {
  const html = wrapArcadeEmailLayout(
    "Welcome to bald.dog ARCADE!",
    `<p>Hi <strong>${username}</strong>,</p>
     <p>Your account on <strong>bald.dog ARCADE</strong> is ready.</p>
     <p>Explore the catalog of classic games, play directly in your browser on PC or mobile, save your 1CC replays, and compete on global rankings.</p>
     <p>You can customize your profile anytime from <a href="https://bald.dog/profile" style="color:#f59e0b;">bald.dog/profile</a>.</p>`
  );
  return sendResendEmail(to, "Welcome to bald.dog ARCADE!", html);
}
