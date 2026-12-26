"use client";

import * as React from "react";
import type { Session, User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { setAnalyticsUser, trackAuth, trackModal } from "@/lib/analytics";
import { addBreadcrumb, recordNonFatal } from "@/lib/diagnostics";
import { buildDefaultProfilePayload } from "@/lib/profile-defaults";

export interface MyProfile {
  id: string;
  username: string;
  avatar_seed: string | null;
  bio: string | null;
  country_code: string | null;
  is_private: boolean;
  show_live_presence?: boolean;
  social_links: Record<string, string> | null;
  total_plays: number;
  total_play_seconds: number;
  email_verified: boolean;
  welcome_email_sent: boolean;
  is_supporter?: boolean;
  supporter_since?: string | null;
  wallet_address?: string | null;
}

export type AuthModalMode = "login" | "register" | "recovery";

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: MyProfile | null;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  authModalMode: AuthModalMode;
  openAuthModal: (mode?: AuthModalMode, context?: string) => void;
  closeAuthModal: () => void;
  setAuthModalMode: (mode: AuthModalMode) => void;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null);
  const [session, setSession] = React.useState<Session | null>(null);
  const [profile, setProfile] = React.useState<MyProfile | null>(null);
  const [isLoading, setIsLoading] = React.useState(() => isSupabaseConfigured());
  const [isAuthModalOpen, setIsAuthModalOpen] = React.useState(false);
  const [authModalMode, setAuthModalMode] = React.useState<AuthModalMode>("login");

  const welcomeTriggeredRef = React.useRef<Set<string>>(new Set());

  const triggerWelcomeEmailIfNeeded = React.useCallback(
    async (prof: MyProfile, activeSession: Session | null) => {
      if (prof.welcome_email_sent || !activeSession?.access_token) return;
      if (!activeSession.user?.email) return;
      if (welcomeTriggeredRef.current.has(prof.id)) return;
      welcomeTriggeredRef.current.add(prof.id);

      try {
        const res = await fetch("/api/auth/welcome-email", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${activeSession.access_token}`,
          },
          body: "{}",
        });
        if (!res.ok) {
          welcomeTriggeredRef.current.delete(prof.id);
          recordNonFatal(new Error(`send-welcome-email HTTP ${res.status}`), {
            area: "auth",
            action: "send_welcome_email",
          });
        }
      } catch (err) {
        welcomeTriggeredRef.current.delete(prof.id);
        recordNonFatal(err, { area: "auth", action: "send_welcome_email" });
      }
    },
    []
  );

  const loadProfile = React.useCallback(
    async (activeSession: Session | null) => {
      if (!activeSession?.user) {
        setProfile(null);
        return;
      }
      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error } = await supabase
          .from("profiles")
          .select(
            "id,username,avatar_seed,bio,country_code,is_private,show_live_presence,social_links,total_plays,total_play_seconds,email_verified,welcome_email_sent,is_supporter,supporter_since,wallet_address"
          )
          .eq("id", activeSession.user.id)
          .maybeSingle();

        if (error) {
          recordNonFatal(error, { area: "auth", action: "fetch_profile" });
          return;
        }
        if (data) {
          const prof = data as MyProfile;
          setProfile(prof);
          void triggerWelcomeEmailIfNeeded(prof, activeSession);
          return;
        }

        const payload = buildDefaultProfilePayload(
          activeSession.user.id,
          activeSession.user.user_metadata?.username
        );
        const { data: created, error: insertError } = await supabase
          .from("profiles")
          .insert(payload)
          .select(
            "id,username,avatar_seed,bio,country_code,is_private,show_live_presence,social_links,total_plays,total_play_seconds,email_verified,welcome_email_sent,is_supporter,supporter_since,wallet_address"
          )
          .single();

        if (insertError) {
          recordNonFatal(insertError, { area: "auth", action: "create_profile" });
          return;
        }
        if (created) {
          const prof = created as MyProfile;
          setProfile(prof);
          void triggerWelcomeEmailIfNeeded(prof, activeSession);
        }
      } catch (err) {
        recordNonFatal(err, { area: "auth", action: "fetch_profile_exception" });
      }
    },
    [triggerWelcomeEmailIfNeeded]
  );

  React.useEffect(() => {
    if (!isSupabaseConfigured()) {
      return;
    }

    const supabase = getSupabaseBrowserClient();
    let mounted = true;

    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        const active = data.session ?? null;
        setSession(active);
        setUser(active?.user ?? null);
        setAnalyticsUser(active?.user?.id ?? null);
        if (active?.user) {
          void loadProfile(active);
        }
      })
      .catch((err) => {
        recordNonFatal(err, { area: "auth", action: "get_initial_session" });
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      addBreadcrumb("auth", `state_${event}`);
      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);
      const provider =
        (nextSession?.user?.app_metadata?.provider as string | undefined) ?? "email";
      setAnalyticsUser(nextSession?.user?.id ?? null, {
        auth_provider: nextSession?.user ? provider : undefined,
      });

      if (nextSession?.user) {
        void loadProfile(nextSession);
      } else {
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  const openAuthModal = React.useCallback(
    (mode: AuthModalMode = "login", context = "navbar") => {
      setAuthModalMode(mode);
      setIsAuthModalOpen(true);
      trackModal("auth_modal", "open", context);
      addBreadcrumb("auth", `open_modal_${mode}`);
    },
    []
  );

  const closeAuthModal = React.useCallback(() => {
    setIsAuthModalOpen(false);
    trackModal("auth_modal", "close");
  }, []);

  const refreshProfile = React.useCallback(async () => {
    await loadProfile(session);
  }, [loadProfile, session]);

  const signOut = React.useCallback(async () => {
    try {
      const supabase = getSupabaseBrowserClient();
      await supabase.auth.signOut();
      trackAuth("logout", "session");
      addBreadcrumb("auth", "signed_out");
      setProfile(null);
      setUser(null);
      setSession(null);
      setAnalyticsUser(null);
    } catch (err) {
      recordNonFatal(err, { area: "auth", action: "sign_out" });
    }
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      profile,
      isLoading,
      isAuthModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      setAuthModalMode,
      refreshProfile,
      signOut,
    }),
    [
      user,
      session,
      profile,
      isLoading,
      isAuthModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      refreshProfile,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth debe usarse dentro de AuthProvider");
  }
  return ctx;
}
