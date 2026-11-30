# Suscripción Mensual Supporter (Flow Chile + Cloudflare + Supabase)

Guía operativa y técnica de la suscripción mensual autorenovable de **$5.000 CLP / mes** (duración indefinida, primer cobro día 0, insignia visual **👑** sin beneficios extra).

---

## 1. Secrets en Cloudflare Workers (`wrangler secret put`)

Ejecutar en `Balddog-Main-Webpage` según el entorno:

### Sandbox
```bash
npx wrangler secret put FLOW_API_URL          # https://sandbox.flow.cl/api
npx wrangler secret put FLOW_API_KEY          # <FLOW_SANDBOX_API_KEY>
npx wrangler secret put FLOW_API_SECRET       # <FLOW_SANDBOX_API_SECRET>
npx wrangler secret put RESEND_API_KEY        # <RESEND_API_KEY>
npx wrangler secret put EMAIL_FROM            # noreply@bald.dog
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put FLOW_CRON_SECRET
```

### Producción
Reemplazar únicamente:
- `FLOW_API_URL`: `https://www.flow.cl/api`
- `FLOW_API_KEY`: llave de producción Flow
- `FLOW_API_SECRET`: secreto de producción Flow

*(Recordar solicitar preaprobación previa a `compliance-Flow@Flow.cl` indicando que es membresía voluntaria de apoyo con insignia estética, sin apuestas ni ventajas de juego).*

---

## 2. Flujo de Suscripción y Retorno (`flow_status=pending`)

1. `POST /api/flow/subscribe` valida sesión (`supabase.auth.getUser()`), email verificado y ausencia de suscripción vigente.
2. Verifica/crea el plan fijo `supporter_5000_clp` (`amount: 5000`, `interval: 3`, `periods_number: 0`, `trial_period_days: 0`, `urlCallback: https://bald.dog/api/flow/callback`).
3. Si el usuario ya tiene `flow_customer_id`, consulta `GET /customer/get` en Flow para confirmar `pay_mode === "automatic"` antes de suscribir directo; si no, inicia `POST /customer/register`.
4. Al volver de Flow, `/api/flow/register-return` redirige a `/profile?tab=supporter&flow_status=pending` (o `card_updated` si fue cambio de tarjeta).
5. La UI ejecuta polling corto (cada 2s hasta 15s) **solo** cuando `flow_status=pending`, además de ofrecer el botón **Actualizar estado**.

---

## 3. Cron Diario (`.github/workflows/flow-expire-cron.yml`)

Un workflow programado en GitHub Actions (`0 4 * * *` UTC) ejecuta diariamente `POST https://bald.dog/api/flow/expire-cron` para desactivar `profiles.is_supporter = false` cuando `cancel_at_period_end = true` y `period_end < now()`.

---

## 4. Esquema de Base de Datos

La migración SQL vive centralizada en `Balddog-Android-App/supabase/migrations/062_flow_subscriptions.sql`.

