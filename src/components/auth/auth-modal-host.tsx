"use client";

import dynamic from "next/dynamic";
import { useAuth } from "@/components/auth/auth-context";

const AuthModal = dynamic(
  () => import("@/components/auth/auth-modal").then((m) => m.AuthModal),
  { ssr: false }
);

/**
 * Lightweight host mounted in RootLayout so AuthModal + Turnstile
 * are only downloaded and hydrated when the user actually opens the modal.
 */
export function AuthModalHost() {
  const { isAuthModalOpen } = useAuth();
  if (!isAuthModalOpen) return null;
  return <AuthModal />;
}
