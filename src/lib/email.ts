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
  to: string,
  username: string
): Promise<SendEmailResult> {
  const html = wrapArcadeEmailLayout(
    "👑 ¡Gracias por apoyar a bald.dog ARCADE!",
    `<p>Hola <strong>${username}</strong>,</p>
     <p>Tu suscripción mensual voluntaria de <strong>$5.000 CLP / mes</strong> ha quedado activa.</p>
     <p>A partir de ahora verás la insignia visual <strong>👑</strong> junto a tu nombre de usuario en toda la plataforma como reconocimiento por apoyar el proyecto.</p>
     <p>Recuerda que puedes revisar tus cobros o cancelar la renovación en cualquier momento desde tu <a href="https://bald.dog/profile?tab=supporter" style="color:#f59e0b;">perfil en bald.dog</a>.</p>`
  );
  return sendResendEmail(to, "👑 ¡Gracias por ser Supporter de bald.dog!", html);
}

export async function sendSupporterPaymentFailedEmail(
  to: string,
  username: string
): Promise<SendEmailResult> {
  const html = wrapArcadeEmailLayout(
    "Aviso sobre tu suscripción Supporter en bald.dog",
    `<p>Hola <strong>${username}</strong>,</p>
     <p>No pudimos procesar el cobro automático de tu suscripción mensual (<strong>$5.000 CLP</strong>).</p>
     <p>Flow realizará reintentos automáticos en los próximos días. Mientras tanto, tu insignia <strong>👑</strong> seguirá activa. Si necesitas cambiar tu tarjeta, puedes hacerlo desde tu <a href="https://bald.dog/profile?tab=supporter" style="color:#f59e0b;">perfil en bald.dog</a>.</p>`
  );
  return sendResendEmail(to, "Problema con la renovación de tu apoyo en bald.dog", html);
}

export async function sendSupporterCanceledEmail(
  to: string,
  username: string,
  periodEndFormatted: string
): Promise<SendEmailResult> {
  const html = wrapArcadeEmailLayout(
    "Suscripción cancelada en bald.dog",
    `<p>Hola <strong>${username}</strong>,</p>
     <p>Confirmamos la cancelación de la renovación automática de tu suscripción Supporter.</p>
     <p>Mantendrás tu insignia visual <strong>👑</strong> hasta el final del período ya pagado (<strong>${periodEndFormatted}</strong>).</p>
     <p>¡Muchas gracias por haber apoyado a bald.dog ARCADE!</p>`
  );
  return sendResendEmail(to, "Confirmación de cancelación — bald.dog", html);
}

export async function sendWelcomeEmail(
  to: string,
  username: string
): Promise<SendEmailResult> {
  const html = wrapArcadeEmailLayout(
    "¡Bienvenido a bald.dog ARCADE!",
    `<p>Hola <strong>${username}</strong>,</p>
     <p>Tu cuenta en <strong>bald.dog ARCADE</strong> ya está lista.</p>
     <p>Explora el catálogo de juegos clásicos, juega directo desde tu navegador o desde la app Android, guarda tus replays 1CC y compite en los rankings globales.</p>
     <p>Puedes personalizar tu perfil en cualquier momento desde <a href="https://bald.dog/profile" style="color:#f59e0b;">bald.dog/profile</a>.</p>`
  );
  return sendResendEmail(to, "¡Bienvenido a bald.dog ARCADE!", html);
}
