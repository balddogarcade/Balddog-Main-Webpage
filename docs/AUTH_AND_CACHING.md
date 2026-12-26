# Autenticación Client-Side y Caché Estático en Cloudflare Pages

Este documento detalla cómo funciona la autenticación de usuarios en `Balddog-Main-Webpage` sobre **Next.js Static Export (`output: "export"`)** y **Cloudflare Pages + Pages Functions**.

## 1. Cero Middleware SSR = Caché CDN Completo

Al exportar la aplicación estáticamente (`out/`), **todas las páginas públicas** (`/`, `/games`, `/games/[slug]`, `/u/[username]`, `/rooms`, `/wiki`, `/terms`, `/privacy`) se sirven directamente desde la CDN de Cloudflare Pages sin middleware SSR ni cookies de servidor (`0 ms` de CPU).

- Los componentes cliente (`Navbar`, `AuthProvider`, `Profile`, `SupporterTab`) gestionan la sesión directamente en el navegador mediante `getSupabaseBrowserClient()`.
- Las llamadas autenticadas a Cloudflare Pages Functions (`/api/auth/welcome-email`, `/api/wallets/link`, `/api/bug-report`, `/api/contact`) envían el header `Authorization: Bearer <access_token>` cuando aplica.
- `AuthModal` y Turnstile se cargan bajo demanda mediante `AuthModalHost` (`next/dynamic(..., { ssr: false })`) únicamente cuando el usuario abre el modal.

## 2. Doble Flujo en `/auth/callback` (`src/app/auth/callback/page.tsx`)

La página estática cliente `/auth/callback` soporta los dos mecanismos oficiales de Supabase Auth:

1. **Flujo PKCE / OAuth (`?code=...&next=...`):**
   - Utilizado por Google OAuth (`signInWithOAuth`).
   - Ejecuta `supabase.auth.exchangeCodeForSession(code)` en el navegador.
   - Valida el parámetro `next` mediante `sanitizeRedirectPath()` (`src/lib/auth-utils.ts`) para bloquear *open redirects* (`//`, `https://`, `\`).
2. **Flujo Email OTP (`?token_hash=...&type=...`):**
   - Utilizado por confirmación de registro con correo no-Gmail (`signup` / `email`) y recuperación de contraseña (`recovery`).
   - Ejecuta `supabase.auth.verifyOtp({ token_hash, type })`.
   - Si `type === "recovery"`, redirige automáticamente a `/profile?reset=1` para completar el cambio de contraseña.

## 3. Regla de Cuentas y Correo de Bienvenida

- **Cero cuentas anónimas:** Toda la plataforma exige `is_anonymous = false`.
- **Correo de bienvenida idempotente:** Tras autenticar en el cliente, `AuthProvider` consulta `public.profiles.welcome_email_sent`; si es `false`, invoca `POST /api/auth/welcome-email` (Pages Function en `functions/api/auth/welcome-email.ts`) con `Authorization: Bearer <access_token>` para enviar el correo vía Resend y marcar `welcome_email_sent = true`.
- **URLs permitidas en Supabase Dashboard:**
  - `https://bald.dog/auth/callback`
  - `https://www.bald.dog/auth/callback`
  - `http://localhost:3000/auth/callback`
  - *(Los deep links legacy `dog.bald.arcade://*` se retiran al descontinuarse la app Android).*
