import type { PagesEnv } from "./env";

const RESEND_API_URL = "https://api.resend.com/emails";

export interface SendEmailResult {
  ok: boolean;
  error?: string;
}

async function sendResendEmail(
  env: PagesEnv,
  to: string,
  subject: string,
  html: string
): Promise<SendEmailResult> {
  const apiKey = env.RESEND_API_KEY;
  const from = env.EMAIL_FROM || "noreply@bald.dog";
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
  env: PagesEnv,
  to: string,
  username: string,
  details?: {
    networkLabel?: string;
    amountFormatted?: string;
    assetSymbol?: string;
    explorerUrl?: string;
  }
): Promise<SendEmailResult> {
  const txLine =
    details?.amountFormatted && details?.assetSymbol
      ? `<p>We detected your voluntary donation of <strong>${details.amountFormatted} ${details.assetSymbol}</strong>${details.networkLabel ? ` on <strong>${details.networkLabel}</strong>` : ""}.</p>`
      : `<p>We have received your voluntary donation to support the project.</p>`;
  const explorerLine = details?.explorerUrl
    ? `<p><a href="${details.explorerUrl}" style="color:#f59e0b;">View transaction on block explorer</a></p>`
    : "";

  const html = wrapArcadeEmailLayout(
    "👑 Thank you for supporting bald.dog ARCADE!",
    `<p>Hi <strong>${username}</strong>,</p>
     ${txLine}
     <p>Your visual <strong>👑 Supporter</strong> badge is now active <strong>forever</strong> next to your username across the platform.</p>
     ${explorerLine}
     <p>You can view your donation history and manage your linked wallets from your <a href="https://bald.dog/profile?tab=supporter" style="color:#f59e0b;">bald.dog profile</a>.</p>`
  );
  return sendResendEmail(env, to, "👑 Thank you for being a lifetime bald.dog Supporter!", html);
}

export async function sendAdminDonationNotificationEmail(
  env: PagesEnv,
  params: {
    networkLabel: string;
    amountFormatted: string;
    assetSymbol: string;
    fromAddress: string | null;
    toAddress: string;
    txHash: string;
    explorerUrl: string;
    matchedUsername: string | null;
  }
): Promise<SendEmailResult> {
  const adminEmail = env.DONATION_ADMIN_EMAIL || "bald.dog.arcade@gmail.com";
  const donorLine = params.matchedUsername
    ? `<strong>${params.matchedUsername}</strong> (Lifetime 👑 badge granted)`
    : "<em>Anonymous donation (no linked account)</em>";

  const html = wrapArcadeEmailLayout(
    `💰 New donation received: ${params.amountFormatted} ${params.assetSymbol}`,
    `<p>A new donation was detected on <strong>${params.networkLabel}</strong>.</p>
     <ul style="line-height:1.8;padding-left:18px;color:#e5e7eb;">
       <li><strong>Amount:</strong> ${params.amountFormatted} ${params.assetSymbol}</li>
       <li><strong>Network:</strong> ${params.networkLabel}</li>
       <li><strong>User:</strong> ${donorLine}</li>
       <li><strong>From:</strong> <code>${params.fromAddress || "N/A"}</code></li>
       <li><strong>To:</strong> <code>${params.toAddress}</code></li>
       <li><strong>Hash:</strong> <code>${params.txHash}</code></li>
     </ul>
     <p><a href="${params.explorerUrl}" style="color:#f59e0b;">Open transaction in explorer →</a></p>`
  );
  return sendResendEmail(
    env,
    adminEmail,
    `[bald.dog] Donation received: ${params.amountFormatted} ${params.assetSymbol} (${params.networkLabel})`,
    html
  );
}

export async function sendWelcomeEmail(
  env: PagesEnv,
  to: string,
  username: string
): Promise<SendEmailResult> {
  const html = wrapArcadeEmailLayout(
    "🕹️ Welcome to bald.dog ARCADE!",
    `<p>Hi <strong>${username}</strong>,</p>
     <p>Your account is ready on <strong>bald.dog ARCADE</strong>: the playground for bald dogs.</p>
     <p>You can now compete on RAM-audited 1CC leaderboards, watch live replays, join rollback netplay rooms, and customize your profile.</p>
     <p>Explore the catalog at <a href="https://bald.dog/games" style="color:#f59e0b;">bald.dog/games</a> or check out the <a href="https://bald.dog/wiki" style="color:#f59e0b;">official Wiki</a>.</p>`
  );
  return sendResendEmail(env, to, "🕹️ Welcome to bald.dog ARCADE!", html);
}
