export interface PagesEnv {
  ASSETS?: {
    fetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  };
  SUPABASE_URL?: string;
  NEXT_PUBLIC_SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  NEXT_PUBLIC_SUPABASE_ANON_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  DONATION_ADMIN_EMAIL?: string;
  TURNSTILE_SECRET_KEY?: string;
  DISCORD_BUG_WEBHOOK_URL?: string;
  DISCORD_CONTACT_WEBHOOK_URL?: string;
  DISCORD_GOTW_WEBHOOK_URL?: string;
  DISCORD_BOUNTIES_WEBHOOK_URL?: string;
  DISCORD_GUILDS_WEBHOOK_URL?: string;
  DISCORD_MILESTONES_WEBHOOK_URL?: string;
  DISCORD_MODERATION_WEBHOOK_URL?: string;
}

export interface PagesContext<E = PagesEnv> {
  request: Request;
  env: E;
  params: Record<string, string | string[]>;
  waitUntil: (promise: Promise<unknown>) => void;
  next: () => Promise<Response>;
}

export function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders,
    },
  });
}

export function redirectResponse(target: string, status = 302): Response {
  return new Response(null, {
    status,
    headers: {
      Location: target,
    },
  });
}
