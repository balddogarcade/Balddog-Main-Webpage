# Membresía Supporter Acumulable (Flow Chile + Cloudflare + Supabase)

Guía operativa y técnica de la membresía voluntaria **Supporter (`👑`)** de **$5.000 CLP / mes** (`30 días` por mes, acumulables entre `1` y `24` meses, insignia visual **👑** sin beneficios extra).

---

## 1. Secrets en Cloudflare Pages (`wrangler pages secret bulk`) y GitHub Actions (`gh secret set`)

### Producción (activo)
- `FLOW_API_URL`: `https://www.flow.cl/api`
- `FLOW_API_KEY` / `FLOW_API_SECRET`: credenciales de Flow Producción
- `FLOW_CRON_SECRET`: secreto compartido entre GitHub Actions y Cloudflare Pages para proteger `POST /api/flow/expire-cron`
- `RESEND_API_KEY`: llave de Resend
- `EMAIL_FROM`: `noreply@bald.dog`
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`: credenciales Supabase

### Sandbox (para pruebas locales o staging)
Reemplazar únicamente `FLOW_API_URL` (`https://sandbox.flow.cl/api`), `FLOW_API_KEY` y `FLOW_API_SECRET` en Cloudflare Pages (`npx wrangler pages secret bulk --project-name=balddog-main-webpage`) y GitHub Actions (`gh secret set`).

---

## 2. Flujo de Abonos Acumulables (`POST /payment/create` en Pages Functions)

1. **`POST /api/flow/subscribe` (`functions/api/flow/subscribe.ts`):** Valida el Bearer JWT del usuario contra Supabase Auth (`getSupabaseUserFromRequest`), email verificado y `months` (`1..24`). Calcula `amount = months * 5000`, registra la transacción pendiente en `flow_invoices_transactions` (`months`, `flow_token`, `credited = false`) y llama a `POST /payment/create` en Flow con firma `HMAC-SHA256` (`crypto.subtle`):
   - `urlConfirmation`: `https://bald.dog/api/flow/callback/`
   - `urlReturn`: `https://bald.dog/api/flow/payment-return/`
2. **`GET|POST /api/flow/payment-return` y `POST /api/flow/callback`:** Ambos invocan `creditSupporterPaymentFromToken()` (`functions/_lib/flow-sync.ts`), que consulta `GET /payment/getStatus?token=...` en Flow, reclama atómicamente `credited = false -> true` para evitar acreditaciones duplicadas y envía el correo de agradecimiento (`sendSupporterThankYouEmail`) vía Resend.
3. **Acumulación de tiempo (`computeAccumulatedPeriod`):**
   - Si `profiles.supporter_expires_at` está en el futuro, suma `months * 30 días` sobre ese vencimiento.
   - Si no tiene período vigente, inicia desde `now` hasta `now + months * 30 días`.
4. **Insignia `👑` y UI:**
   - El perfil (`SupporterTab` y bloque **`👑 Supporter Activo`** sobre *Caché Local de ROMs*) muestra un contador regresivo en vivo (`XXd XXh XXm XXs`) y barra de progreso.
   - Las vistas públicas (Navbar, Últimas 12 repeticiones, Detalle de replay, Rankings y `/u/[username]`) resuelven `👑` mediante `<UsernameWithBadge />` y el RPC `get_supporter_usernames`.

---

## 3. Cron Diario (`.github/workflows/flow-expire-cron.yml`)

Un workflow programado en GitHub Actions (`0 4 * * *` UTC) ejecuta diariamente `POST https://bald.dog/api/flow/expire-cron` para desactivar `profiles.is_supporter = false` cuando `supporter_expires_at < now()` (y también suscripciones canceladas vencidas).

---

## 4. Esquema de Base de Datos

Las migraciones SQL viven centralizadas en `Balddog-Database-Info/supabase/migrations/`:
- `062_flow_subscriptions.sql`
- `063_get_supporter_usernames_rpc.sql`
- `064_supporter_prepaid_months.sql`
