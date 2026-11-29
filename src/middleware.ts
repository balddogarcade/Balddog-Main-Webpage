import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

/**
 * Scoped strictly to authenticated and callback routes so public pages
 * (/, /games, /games/[slug], /u/[username], /rooms, /wiki) preserve CDN ISR caching.
 */
export const config = {
  matcher: ["/profile/:path*", "/rankings/:path*", "/auth/:path*"],
};
