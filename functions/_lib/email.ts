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
<html lang="es">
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
              Este aporte es 100% voluntario para apoyar el proyecto y no otorga ventajas en juegos ni funciones exclusivas.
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
      ? `<p>Hemos detectado tu donación voluntaria de <strong>${details.amountFormatted} ${details.assetSymbol}</strong>${details.networkLabel ? ` en <strong>${details.networkLabel}</strong>` : ""}.</p>`
      : `<p>Hemos recibido tu donación voluntaria para apoyar el proyecto.</p>`;
  const explorerLine = details?.explorerUrl
    ? `<p><a href="${details.explorerUrl}" style="color:#f59e0b;">Ver transacción en el explorador de bloques</a></p>`
    : "";

  const html = wrapArcadeEmailLayout(
    "👑 ¡Gracias por apoyar a bald.dog ARCADE!",
    `<p>Hola <strong>${username}</strong>,</p>
     ${txLine}
     <p>Tu insignia visual <strong>👑 Supporter</strong> ha quedado activa <strong>para siempre</strong> junto a tu nombre de usuario en toda la plataforma.</p>
     ${explorerLine}
     <p>Puedes ver tu historial de donaciones y gestionar tus billeteras vinculadas desde tu <a href="https://bald.dog/profile?tab=supporter" style="color:#f59e0b;">perfil en bald.dog</a>.</p>`
  );
  return sendResendEmail(env, to, "👑 ¡Gracias por ser Supporter vitalicio de bald.dog!", html);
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
    ? `<strong>${params.matchedUsername}</strong> (Insignia 👑 vitalicia asignada)`
    : "<em>Donación anónima (sin cuenta asociada)</em>";

  const html = wrapArcadeEmailLayout(
    `💰 Nueva donación recibida: ${params.amountFormatted} ${params.assetSymbol}`,
    `<p>Se detectó una nueva donación en <strong>${params.networkLabel}</strong>.</p>
     <ul style="line-height:1.8;padding-left:18px;color:#e5e7eb;">
       <li><strong>Monto:</strong> ${params.amountFormatted} ${params.assetSymbol}</li>
       <li><strong>Red:</strong> ${params.networkLabel}</li>
       <li><strong>Usuario:</strong> ${donorLine}</li>
       <li><strong>Remitente:</strong> <code>${params.fromAddress || "N/A"}</code></li>
       <li><strong>Destino:</strong> <code>${params.toAddress}</code></li>
       <li><strong>Hash:</strong> <code>${params.txHash}</code></li>
     </ul>
     <p><a href="${params.explorerUrl}" style="color:#f59e0b;">Abrir transacción en el explorador →</a></p>`
  );
  return sendResendEmail(
    env,
    adminEmail,
    `[bald.dog] Donación recibida: ${params.amountFormatted} ${params.assetSymbol} (${params.networkLabel})`,
    html
  );
}

export async function sendWelcomeEmail(
  env: PagesEnv,
  to: string,
  username: string
): Promise<SendEmailResult> {
  const html = wrapArcadeEmailLayout(
    "🕹️ ¡Bienvenido a bald.dog ARCADE!",
    `<p>Hola <strong>${username}</strong>,</p>
     <p>Tu cuenta ya está lista en <strong>bald.dog ARCADE</strong>: el patio de recreo de los perros calvos.</p>
     <p>Ya puedes competir en leaderboards 1CC auditados por RAM, ver repeticiones en vivo, unirte a salas con rollback netplay y personalizar tu perfil.</p>
     <p>Explora el catálogo en <a href="https://bald.dog/games" style="color:#f59e0b;">bald.dog/games</a> o revisa la <a href="https://bald.dog/wiki" style="color:#f59e0b;">Wiki oficial</a>.</p>`
  );
  return sendResendEmail(env, to, "🕹️ ¡Bienvenido a bald.dog ARCADE!", html);
}
