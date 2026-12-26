import { DONATION_ADMIN_EMAIL } from "../../src/lib/donations/networks.ts";
import type { DetectedDonation } from "./types.ts";
import type { RecordedDonationResult } from "./supabase.ts";

const RESEND_API_URL = "https://api.resend.com/emails";

export interface NotifyConfig {
  resendApiKey?: string;
  emailFrom?: string;
  adminEmail?: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrapLayout(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background-color:#0a0a0c;color:#f4f4f6;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#0a0a0c;padding:32px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#141418;border:1px solid #2a2a32;padding:28px;">
        <tr><td style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#f59e0b;font-weight:bold;padding-bottom:12px;">bald.dog ARCADE</td></tr>
        <tr><td style="font-size:20px;font-weight:bold;color:#ffffff;padding-bottom:16px;">${escapeHtml(title)}</td></tr>
        <tr><td style="font-size:14px;line-height:1.6;color:#d1d5db;">${bodyHtml}</td></tr>
        <tr><td style="padding-top:24px;border-top:1px solid #2a2a32;font-size:12px;color:#9ca3af;">100% voluntary donation with no competitive advantages or expiration date.</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

async function sendEmail(
  cfg: NotifyConfig,
  to: string,
  subject: string,
  html: string
): Promise<boolean> {
  if (!cfg.resendApiKey) {
    console.log(`[notify] RESEND_API_KEY missing; skipped email to ${to}: ${subject}`);
    return false;
  }
  const from = cfg.emailFrom || "noreply@bald.dog";
  const res = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.resendApiKey}`,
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
    const text = await res.text().catch(() => "");
    console.error(`[notify] Resend HTTP ${res.status} to ${to}: ${text.slice(0, 200)}`);
    return false;
  }
  return true;
}

export function buildAdminEmailSubject(d: DetectedDonation): string {
  return `[bald.dog] Donation received: ${d.amountFormatted} ${d.assetSymbol} (${d.networkLabel})`;
}

export async function notifyAdminNewDonation(
  cfg: NotifyConfig,
  d: DetectedDonation,
  rec: RecordedDonationResult
): Promise<boolean> {
  const adminEmail = cfg.adminEmail || DONATION_ADMIN_EMAIL;
  const userText = rec.matched_username
    ? `<strong>${escapeHtml(rec.matched_username)}</strong> (${rec.newly_granted_supporter ? "👑 Lifetime Supporter granted now" : "Already a Supporter"})`
    : "<em>Anonymous donation (no linked account)</em>";

  const fromText = d.fromAddresses.length > 0 ? d.fromAddresses.join(", ") : "Unknown";
  const html = wrapLayout(
    `💰 New donation: ${d.amountFormatted} ${d.assetSymbol}`,
    `<p>A new donation was detected on <strong>${escapeHtml(d.networkLabel)}</strong>.</p>
     <ul style="line-height:1.8;padding-left:18px;color:#e5e7eb;">
       <li><strong>Amount:</strong> ${escapeHtml(d.amountFormatted)} ${escapeHtml(d.assetSymbol)}</li>
       <li><strong>Network:</strong> ${escapeHtml(d.networkLabel)}</li>
       <li><strong>User:</strong> ${userText}</li>
       <li><strong>From:</strong> <code>${escapeHtml(fromText)}</code></li>
       <li><strong>To:</strong> <code>${escapeHtml(d.toAddress)}</code></li>
       <li><strong>Tx Hash:</strong> <code>${escapeHtml(d.txHash)}</code></li>
     </ul>
     <p><a href="${escapeHtml(d.explorerUrl)}" style="color:#f59e0b;">View transaction in explorer →</a></p>`
  );
  return sendEmail(cfg, adminEmail, buildAdminEmailSubject(d), html);
}

export async function notifyDonorThankYou(
  cfg: NotifyConfig,
  d: DetectedDonation,
  rec: RecordedDonationResult
): Promise<boolean> {
  if (!rec.matched_email || !rec.matched_username) return false;
  const html = wrapLayout(
    "👑 Thank you for supporting bald.dog ARCADE!",
    `<p>Hi <strong>${escapeHtml(rec.matched_username)}</strong>,</p>
     <p>We detected your voluntary donation of <strong>${escapeHtml(d.amountFormatted)} ${escapeHtml(d.assetSymbol)}</strong> on <strong>${escapeHtml(d.networkLabel)}</strong>.</p>
     <p>Your visual <strong>👑 Supporter</strong> badge is active <strong>forever</strong> next to your username across the platform.</p>
     <p><a href="${escapeHtml(d.explorerUrl)}" style="color:#f59e0b;">View transaction in explorer →</a></p>`
  );
  return sendEmail(cfg, rec.matched_email, "👑 Thank you for being a lifetime bald.dog Supporter!", html);
}
