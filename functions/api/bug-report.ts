import {
  jsonResponse,
  type PagesContext,
  type PagesEnv,
} from "../_lib/env";
import {
  getSupabaseUserFromRequest,
  SupabaseRestAdmin,
} from "../_lib/supabase-rest";
import {
  BUG_CATEGORY_LABELS,
  buildBugReportThreadName,
  sanitizeHeaderSnippet,
  validateBugReportInput,
  type BugCategory,
  type BugReportInput,
} from "../../src/lib/bug-report";

const TURNSTILE_VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

interface TurnstileVerifyResponse {
  success: boolean;
  "error-codes"?: string[];
}

const CATEGORY_COLORS: Record<BugCategory, number> = {
  game_rom: 0xef4444, // Rojo
  leaderboard: 0xf59e0b, // Ámbar
  web_ui: 0x3b82f6, // Azul
  netplay: 0xa855f7, // Violeta
  other: 0x64748b, // Gris
};

async function verifyTurnstile(
  token: string,
  secret: string,
  remoteIp: string
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  if (!token) {
    return { ok: false, status: 400, error: "missing_captcha_token" };
  }

  const form = new URLSearchParams();
  form.set("secret", secret);
  form.set("response", token);
  if (remoteIp) form.set("remoteip", remoteIp);

  const verifyRes = await fetch(TURNSTILE_VERIFY_URL, {
    method: "POST",
    body: form,
  });

  if (!verifyRes.ok) {
    return {
      ok: false,
      status: 502,
      error: "captcha_service_error",
    };
  }

  const result = (await verifyRes.json()) as TurnstileVerifyResponse;
  if (!result.success) {
    return {
      ok: false,
      status: 403,
      error: "captcha_failed",
    };
  }

  return { ok: true };
}

async function resolveReporterLabel(
  env: PagesEnv,
  userId: string,
  email?: string
): Promise<string> {
  try {
    const admin = new SupabaseRestAdmin(env);
    const profile = await admin.maybeSingle<{ username?: string | null }>(
      "profiles",
      `id=eq.${encodeURIComponent(userId)}&select=username&limit=1`
    );
    if (profile?.username?.trim()) {
      return `@${profile.username.trim()}`;
    }
  } catch {
    // Fallback abajo si no hay service key o falla consulta
  }

  if (email?.includes("@")) {
    return email.split("@")[0];
  }
  return `user:${userId.slice(0, 8)}`;
}

export async function onRequestPost(
  context: PagesContext<PagesEnv>
): Promise<Response> {
  const { request, env } = context;

  const webhookUrl = env.DISCORD_BUG_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    return jsonResponse({ ok: false, error: "webhook_not_configured" }, 500);
  }

  const user = await getSupabaseUserFromRequest(request, env);
  if (!user) {
    return jsonResponse({ ok: false, error: "unauthorized" }, 401);
  }

  let body: BugReportInput;
  try {
    body = (await request.json()) as BugReportInput;
  } catch {
    return jsonResponse({ ok: false, error: "invalid_json" }, 400);
  }

  const validation = validateBugReportInput(body);
  if (!validation.ok) {
    return jsonResponse({ ok: false, error: validation.error }, 400);
  }
  if (validation.skipped) {
    return jsonResponse({ ok: true, skipped: true }, 200);
  }

  const report = validation.data;

  const turnstileSecret = env.TURNSTILE_SECRET_KEY?.trim();
  if (turnstileSecret) {
    const remoteIp = request.headers.get("CF-Connecting-IP") || "";
    try {
      const captcha = await verifyTurnstile(
        report.captchaToken,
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

  const reporterLabel = await resolveReporterLabel(env, user.id, user.email);
  const categoryLabel = BUG_CATEGORY_LABELS[report.category].es;
  const userAgent = sanitizeHeaderSnippet(request.headers.get("User-Agent"));
  const threadName = buildBugReportThreadName(report);

  const fields = [
    { name: "Categoría", value: categoryLabel, inline: true },
    { name: "Usuario", value: reporterLabel, inline: true },
    { name: "Idioma", value: report.locale.toUpperCase(), inline: true },
    ...(report.game ? [{ name: "Juego", value: report.game, inline: true }] : []),
    ...(report.viewport
      ? [{ name: "Pantalla", value: report.viewport, inline: true }]
      : []),
    ...(report.pageUrl
      ? [{ name: "Página", value: report.pageUrl, inline: false }]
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
        title: report.title || `Reporte: ${categoryLabel}`,
        description: report.description,
        color: CATEGORY_COLORS[report.category],
        fields,
        footer: { text: "bald.dog ARCADE • Bug Report" },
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
        "Discord bug webhook error:",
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
