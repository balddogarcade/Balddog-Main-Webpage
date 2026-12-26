import {
  jsonResponse,
  type PagesContext,
  type PagesEnv,
} from "../_lib/env";
import {
  getSupabaseUserFromRequest,
  SupabaseRestAdmin,
} from "../_lib/supabase-rest";
import { verifyTurnstile } from "../_lib/turnstile";
import {
  CONTACT_TOPIC_LABELS,
  buildContactThreadName,
  isAllowedContactOrigin,
  sanitizeContactSnippet,
  validateContactInput,
  type ContactInput,
  type ContactTopic,
} from "../../src/lib/contact";

const MAX_BODY_BYTES = 16 * 1024;

const TOPIC_COLORS: Record<ContactTopic, number> = {
  general: 0x06b6d4, // Cyan
  support: 0x3b82f6, // Azul
  partnership: 0x10b981, // Esmeralda
  press: 0xf59e0b, // Ámbar
  legal: 0xef4444, // Rojo
  other: 0x64748b, // Gris
};

async function resolveOptionalAccountLabel(
  request: Request,
  env: PagesEnv
): Promise<string | null> {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  try {
    const user = await getSupabaseUserFromRequest(request, env);
    if (!user) return null;

    try {
      const admin = new SupabaseRestAdmin(env);
      const profile = await admin.maybeSingle<{ username?: string | null }>(
        "profiles",
        `id=eq.${encodeURIComponent(user.id)}&select=username&limit=1`
      );
      if (profile?.username?.trim()) {
        return `@${profile.username.trim()}`;
      }
    } catch {
      // Fallback below if service role key is missing or query fails
    }

    if (user.email?.includes("@")) {
      return user.email.split("@")[0];
    }
    return `user:${user.id.slice(0, 8)}`;
  } catch {
    return null;
  }
}

export async function onRequestPost(
  context: PagesContext<PagesEnv>
): Promise<Response> {
  const { request, env } = context;

  const webhookUrl = env.DISCORD_CONTACT_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    return jsonResponse({ ok: false, error: "webhook_not_configured" }, 500);
  }

  const origin = request.headers.get("Origin");
  if (!isAllowedContactOrigin(origin)) {
    return jsonResponse({ ok: false, error: "forbidden_origin" }, 403);
  }

  const contentType = request.headers.get("Content-Type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return jsonResponse({ ok: false, error: "unsupported_media_type" }, 415);
  }

  const rawText = await request.text();
  if (rawText.length > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: "payload_too_large" }, 413);
  }

  let body: ContactInput;
  try {
    body = JSON.parse(rawText) as ContactInput;
  } catch {
    return jsonResponse({ ok: false, error: "invalid_json" }, 400);
  }

  const validation = validateContactInput(body);
  if (!validation.ok) {
    return jsonResponse({ ok: false, error: validation.error }, 400);
  }
  if (validation.skipped) {
    return jsonResponse({ ok: true, skipped: true }, 200);
  }

  const contact = validation.data;

  const turnstileSecret = env.TURNSTILE_SECRET_KEY?.trim();
  if (turnstileSecret) {
    const remoteIp = request.headers.get("CF-Connecting-IP") || "";
    try {
      const captcha = await verifyTurnstile(
        contact.captchaToken,
        turnstileSecret,
        remoteIp
      );
      if (!captcha.ok) {
        return jsonResponse({ ok: false, error: captcha.error }, captcha.status);
      }
    } catch {
      return jsonResponse({ ok: false, error: "captcha_service_error" }, 502);
    }
  }

  const accountLabel = await resolveOptionalAccountLabel(request, env);
  const topicLabel = CONTACT_TOPIC_LABELS[contact.topic].es;
  const userAgent = sanitizeContactSnippet(request.headers.get("User-Agent"));
  const country = sanitizeContactSnippet(request.headers.get("CF-IPCountry"), 8);
  const threadName = buildContactThreadName(contact);

  const fields = [
    { name: "Motivo", value: topicLabel, inline: true },
    { name: "Nombre", value: contact.name, inline: true },
    { name: "Correo de respuesta", value: contact.email, inline: true },
    ...(accountLabel
      ? [{ name: "Cuenta web", value: accountLabel, inline: true }]
      : []),
    { name: "Idioma", value: contact.locale.toUpperCase(), inline: true },
    ...(country ? [{ name: "País", value: country, inline: true }] : []),
    ...(contact.viewport
      ? [{ name: "Pantalla", value: contact.viewport, inline: true }]
      : []),
    ...(contact.pageUrl
      ? [{ name: "Página", value: contact.pageUrl, inline: false }]
      : []),
    ...(userAgent
      ? [{ name: "Navegador", value: userAgent, inline: false }]
      : []),
  ];

  const payload = {
    thread_name: threadName,
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title: contact.subject || `Contacto: ${topicLabel}`,
        description: contact.message,
        color: TOPIC_COLORS[contact.topic],
        fields,
        footer: { text: "bald.dog ARCADE • Contacto" },
        timestamp: new Date().toISOString(),
      },
    ],
  };

  try {
    const discordRes = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!discordRes.ok) {
      const errorText = await discordRes.text().catch(() => "");
      console.error(
        "Discord contact webhook error:",
        discordRes.status,
        errorText.slice(0, 240)
      );
      return jsonResponse(
        { ok: false, error: "discord_delivery_failed" },
        discordRes.status === 429 ? 429 : 502
      );
    }

    return jsonResponse({ ok: true }, 200);
  } catch {
    return jsonResponse({ ok: false, error: "discord_delivery_failed" }, 502);
  }
}
