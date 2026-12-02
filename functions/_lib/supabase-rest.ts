import type { PagesEnv } from "./env";

export interface AuthenticatedSupabaseUser {
  id: string;
  email?: string;
  email_confirmed_at?: string | null;
}

function getSupabaseUrl(env: PagesEnv): string {
  const url = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) throw new Error("Missing SUPABASE_URL");
  return url.replace(/\/+$/, "");
}

function getServiceRoleKey(env: PagesEnv): string {
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
  return key;
}

function getAnonKey(env: PagesEnv): string {
  const key = env.SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key) throw new Error("Missing SUPABASE_ANON_KEY");
  return key;
}

export async function getSupabaseUserFromRequest(
  request: Request,
  env: PagesEnv
): Promise<AuthenticatedSupabaseUser | null> {
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length).trim()
    : "";
  if (!token) return null;

  const res = await fetch(`${getSupabaseUrl(env)}/auth/v1/user`, {
    method: "GET",
    headers: {
      apikey: getAnonKey(env),
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) return null;
  const user = (await res.json()) as AuthenticatedSupabaseUser | null;
  return user?.id ? user : null;
}

export class SupabaseRestAdmin {
  private readonly baseUrl: string;
  private readonly serviceKey: string;

  constructor(env: PagesEnv) {
    this.baseUrl = getSupabaseUrl(env);
    this.serviceKey = getServiceRoleKey(env);
  }

  private headers(extra?: Record<string, string>): Record<string, string> {
    return {
      apikey: this.serviceKey,
      Authorization: `Bearer ${this.serviceKey}`,
      "Content-Type": "application/json",
      ...extra,
    };
  }

  async select<T>(table: string, query: string): Promise<T[]> {
    const res = await fetch(`${this.baseUrl}/rest/v1/${table}?${query}`, {
      method: "GET",
      headers: this.headers(),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Supabase select ${table} failed (${res.status}): ${text.slice(0, 200)}`);
    }
    return (await res.json()) as T[];
  }

  async maybeSingle<T>(table: string, query: string): Promise<T | null> {
    const rows = await this.select<T>(table, query);
    return rows[0] ?? null;
  }

  async insert<T = Record<string, unknown>>(
    table: string,
    payload: Record<string, unknown>,
    returning = false
  ): Promise<T | null> {
    const res = await fetch(`${this.baseUrl}/rest/v1/${table}`, {
      method: "POST",
      headers: this.headers({
        Prefer: returning ? "return=representation" : "return=minimal",
      }),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Supabase insert ${table} failed (${res.status}): ${text.slice(0, 200)}`);
    }
    if (!returning) return null;
    const rows = (await res.json()) as T[];
    return rows[0] ?? null;
  }

  async upsert<T = Record<string, unknown>>(
    table: string,
    payload: Record<string, unknown>,
    onConflict: string,
    returning = false
  ): Promise<T | null> {
    const res = await fetch(
      `${this.baseUrl}/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`,
      {
        method: "POST",
        headers: this.headers({
          Prefer: `resolution=merge-duplicates,${returning ? "return=representation" : "return=minimal"}`,
        }),
        body: JSON.stringify(payload),
      }
    );
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Supabase upsert ${table} failed (${res.status}): ${text.slice(0, 200)}`);
    }
    if (!returning) return null;
    const rows = (await res.json()) as T[];
    return rows[0] ?? null;
  }

  async update<T = Record<string, unknown>>(
    table: string,
    query: string,
    payload: Record<string, unknown>,
    returning = false
  ): Promise<T[]> {
    const res = await fetch(`${this.baseUrl}/rest/v1/${table}?${query}`, {
      method: "PATCH",
      headers: this.headers({
        Prefer: returning ? "return=representation" : "return=minimal",
      }),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Supabase update ${table} failed (${res.status}): ${text.slice(0, 200)}`);
    }
    if (!returning) return [];
    return (await res.json()) as T[];
  }

  async getUserEmailById(userId: string): Promise<string | null> {
    const res = await fetch(
      `${this.baseUrl}/auth/v1/admin/users/${encodeURIComponent(userId)}`,
      {
        method: "GET",
        headers: this.headers(),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { email?: string };
    return data.email ?? null;
  }
}
