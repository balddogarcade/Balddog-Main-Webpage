# Autenticación SSR y Preservación de Caché en Cloudflare (`@supabase/ssr`)

Este documento detalla cómo funciona la autenticación de usuarios en `Balddog-Main-Webpage` sobre **Next.js App Router** y **Cloudflare Workers (`@opennextjs/cloudflare`)**, preservando el caché CDN de las páginas públicas.

## 1. Estrategia de `middleware.ts` Acotado

En Next.js sobre Cloudflare Workers, cualquier middleware que lea o escriba cabeceras `Set-Cookie` en todas las rutas impide que Cloudflare CDN cachee las páginas estáticas o ISR (`export const revalidate = 120`).

Por esta razón, `src/middleware.ts` define un `matcher` estrictamente acotado:

```ts
export const config = {
  matcher: ["/profile/:path*", "/rankings/:path*", "/auth/:path*"],
};
```

- **Rutas cacheadas intactas:** `/`, `/games`, `/games/[slug]`, `/u/[username]`, `/rooms`, `/wiki` no pasan por `middleware.ts` en el servidor y conservan su caché ISR en Cloudflare.
- **Sesión en páginas públicas:** Los componentes cliente (`Navbar`, `GameDetailView`, etc.) leen y reaccionan a la sesión directamente en el navegador mediante `getSupabaseBrowserClient()` (`@supabase/ssr` `createBrowserClient`), sincronizando las cookies con el servidor.
- **Rutas protegidas/dinámicas:** `/profile` y `/rankings` sí refrescan la cookie de sesión en `middleware.ts` antes de renderizar.

## 2. Doble Flujo en `/auth/callback` (`src/app/auth/callback/route.ts`)

El Route Handler `/auth/callback` soporta los dos mecanismos oficiales de Supabase Auth:

1. **Flujo PKCE / OAuth (`?code=...&next=...`):**
   - Utilizado por Google OAuth (`signInWithOAuth`).
   - Ejecuta `supabase.auth.exchangeCodeForSession(code)` en el servidor, escribiendo la cookie de sesión HTTP.
   - Valida el parámetro `next` mediante `sanitizeRedirectPath()` (`src/lib/auth-utils.ts`) para bloquear *open redirects* (`//`, `https://`, `\`).
2. **Flujo Email OTP (`?token_hash=...&type=...`):**
   - Utilizado por confirmación de registro con correo no-Gmail (`signup` / `email`) y recuperación de contraseña (`recovery`).
   - Ejecuta `supabase.auth.verifyOtp({ token_hash, type })`.
   - Si `type === "recovery"`, redirige automáticamente a `/profile?reset=1` para completar el cambio de contraseña.

## 3. Regla de Cuentas y Post-Login

- **Cero cuentas anónimas:** Toda la plataforma exige `is_anonymous = false`. No existe modo invitado para jugar ni para enviar puntajes.
- **Google OAuth:** El trigger de Postgres (`027` / `037`) crea automáticamente la fila en `public.profiles`, marca `email_verified = true` y genera un `@username` válido si no existe. El usuario puede personalizar su `@username` posteriormente desde `/profile`.
- **Correo de bienvenida idempotente:** Tras autenticar en el cliente, `AuthProvider` consulta `public.profiles.welcome_email_sent`; si es `false`, invoca en segundo plano la Edge Function `POST /functions/v1/send-welcome-email` con el `access_token` de la sesión.
- **URLs permitidas en Supabase Dashboard:**
  - `https://bald.dog/auth/callback`
  - `https://www.bald.dog/auth/callback`
  - `http://localhost:3000/auth/callback`
  - *(Mantener intacto `dog.bald.arcade://login-callback` para la App Android).*
