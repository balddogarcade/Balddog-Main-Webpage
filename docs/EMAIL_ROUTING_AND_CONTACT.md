# Cloudflare Email Routing (`hola@bald.dog`) y Formulario de Contacto

Documentación técnica integral de la infraestructura de **correo entrante (`hola@bald.dog`)** y del **formulario modal de contacto** de **bald.dog ARCADE** (`bald.dog`).

---

## 1. Arquitectura DNS y Coexistencia con Resend

**bald.dog ARCADE** separa estrictamente el tráfico de correo entrante y saliente en la zona Cloudflare `bald.dog` (`zone_id: 6a220c1b027e1971d6087e7417197ba3`, cuenta `07eb9bd90af35a7a0e9afb4b666e33b3` — `Bald.dog.arcade@gmail.com's Account`):

| Dirección | Proveedor | Registros DNS | Propósito |
|---|---|---|---|
| **Entrante (`@`)** | **Cloudflare Email Routing** | `MX bald.dog` → `route1.mx.cloudflare.net` (7), `route2.mx.cloudflare.net` (3), `route3.mx.cloudflare.net` (2)<br>`TXT bald.dog` → `v=spf1 include:_spf.mx.cloudflare.net ~all`<br>`TXT cf2024-1._domainkey.bald.dog` (DKIM) | Recepción y reenvío de `hola@bald.dog` y `catch_all` (`*@bald.dog`) hacia `bald.dog.arcade@gmail.com` |
| **Saliente (`send.`)** | **Resend (Amazon SES)** | `MX send.bald.dog` → `feedback-smtp.us-east-1.amazonses.com` (10)<br>`TXT send.bald.dog` → `v=spf1 include:amazonses.com ~all`<br>`TXT resend._domainkey.bald.dog` (DKIM) | Envío transaccional (`noreply@bald.dog`: bienvenida, Auth OTP, notificaciones de donaciones) |
| **Política DMARC** | DNS global | `TXT _dmarc.bald.dog` → `v=DMARC1; p=none;` | Supervisión de entregabilidad |

> **Sin colisión DNS:** Resend opera exclusivamente en el subdominio `send.bald.dog` y el selector `resend._domainkey.bald.dog`, mientras que Cloudflare Email Routing opera en la raíz `bald.dog` y `cf2024-1._domainkey.bald.dog`.

### Comandos de verificación DNS

```bash
dig @1.1.1.1 MX bald.dog +short
dig @1.1.1.1 TXT bald.dog +short
dig @1.1.1.1 MX send.bald.dog +short
dig @1.1.1.1 TXT send.bald.dog +short
```

---

## 2. Reglas Activas de Cloudflare Email Routing

- **Dirección de destino verificada:** `bald.dog.arcade@gmail.com` (`id: aef5938942c14ad3939b798d92bd8206`, estado: `verified`, auto-verificada al ser la cuenta dueña de la zona).
- **Reglas configuradas en la zona `bald.dog`:**

| Regla | ID | Matcher | Acción | Prioridad | Estado |
|---|---|---|---|---|---|
| **Contacto directo** | `94ec9fe2b5fd4d069813540a8ccd2953` | `to == "hola@bald.dog"` | `forward` → `bald.dog.arcade@gmail.com` | `0` | `enabled: true` |
| **Catch-all global** | `ebc799bb0c44465bb7cfb84469f337ff` | `all` (`*@bald.dog`) | `forward` → `bald.dog.arcade@gmail.com` | `2147483647` | `enabled: true` |

> **Nota operativa:** Con `catch_all` activo en modo `forward`, **cualquier** dirección `@bald.dog` (incluida `hola@bald.dog`) se reenvía a `bald.dog.arcade@gmail.com`. Si en el futuro aumenta el spam en alias arbitrarios, basta con cambiar la acción de `catch_all` a `drop` sin afectar la regla explícita de `hola@bald.dog`.

### Auditoría vía Cloudflare API

```bash
curl -sS -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  "https://api.cloudflare.com/client/v4/zones/6a220c1b027e1971d6087e7417197ba3/email/routing/rules"
```

---

## 3. Arquitectura del Formulario de Contacto (`POST /api/contact`)

El formulario modal de contacto (`src/components/contact-modal.tsx`) está ubicado en el **Footer** (columna *Legal & Políticas*, inmediatamente encima de *Reportar bug*). **No envía correos electrónicos** (ni vía Resend ni SMTP): publica exclusivamente un **hilo nuevo** en el canal tipo **Foro** de Discord configurado mediante el secret `DISCORD_CONTACT_WEBHOOK_URL`.

```mermaid
flowchart LR
  U["Visitante / Jugador"] -->|"Footer > Contacto"| MODAL["ContactModal\n(hola@bald.dog + Turnstile + Honeypot)"]
  MODAL -->|"POST /api/contact"| FN["Pages Function\nfunctions/api/contact.ts"]
  FN -->|"Origin + JSON + Size <= 16KB"| VAL["validateContactInput\n(src/lib/contact.ts)"]
  VAL -->|"siteverify"| TS["Cloudflare Turnstile\n(functions/_lib/turnstile.ts)"]
  FN -->|"Opcional: Bearer JWT"| SB["Supabase Auth / profiles"]
  FN -->|"POST thread_name + embed"| DC["Discord Forum Webhook\n(DISCORD_CONTACT_WEBHOOK_URL)"]
```

### Correo directo alternativo
En la cabecera del formulario (y en la pantalla de confirmación) se muestra **`hola@bald.dog`** con:
- Enlace directo `mailto:hola@bald.dog`.
- Botón de copia rápida al portapapeles con feedback visual (`Copiar correo` / `Copiado`).

---

## 4. Capas de Protección Anti-Spam y Seguridad

| Capa | Implementación | Respuesta |
|---|---|---|
| **Acceso público seguro** | Disponible para visitantes anónimos o autenticados | Sin fricción de login; si hay sesión JWT válida adjunta `@username` |
| **Origin Allowlist** | `isAllowedContactOrigin()` (`bald.dog`, `www.bald.dog`, `*.balddog-main-webpage.pages.dev`, `localhost`, `127.0.0.1`) | `403 forbidden_origin` |
| **Content-Type estricto** | Requiere `application/json` | `415 unsupported_media_type` |
| **Límite de tamaño** | Máximo `16 KB` (`MAX_BODY_BYTES`) | `413 payload_too_large` |
| **Honeypot invisible** | Campo oculto `contact-website` (`aria-hidden="true"`, `tabIndex={-1}`) | `200 { ok: true, skipped: true }` (silencioso) |
| **Timing Guard** | `elapsedMs < 1200` ms desde la apertura del modal | `200 { ok: true, skipped: true }` (silencioso) |
| **Validación de campos** | Categoría válida, nombre ≥ 2 chars, email regex RFC-like, mensaje 10–2000 chars, URL `http(s)` | `400 <error_code>` |
| **Cloudflare Turnstile** | Widget `<TurnstileWidget />` en cliente + `verifyTurnstile()` server-side (`functions/_lib/turnstile.ts`) | `400 missing_captcha_token` / `403 captcha_failed` |
| **Menciones desactivadas** | `allowed_mentions: { parse: [] }` en payload de Discord | Bloquea inyección de `@everyone` / `@here` / roles |
| **Sin secretos en repo** | `DISCORD_CONTACT_WEBHOOK_URL` solo en Cloudflare Pages Secrets, `.dev.vars` y `local.properties` | Cero exposición pública |

---

## 5. Contrato de API `POST /api/contact`

### Request Body (JSON)
```json
{
  "topic": "general",
  "name": "Carlos",
  "email": "jugador@example.com",
  "subject": "Consulta sobre el torneo",
  "message": "Hola, me gustaría participar en el próximo evento.",
  "pageUrl": "https://bald.dog/es/",
  "locale": "es",
  "viewport": "1440x900",
  "captchaToken": "<turnstile-token>",
  "honeypot": "",
  "elapsedMs": 8420
}
```

### Categorías (`topic`)
- `general` (Cyan `#06b6d4`) — Consulta general / General inquiry
- `support` (Azul `#3b82f6`) — Soporte / Cuenta / Support / Account
- `partnership` (Esmeralda `#10b981`) — Colaboración / Alianzas / Partnership / Collab
- `press` (Ámbar `#f59e0b`) — Prensa / Media / Press / Media
- `legal` (Rojo `#ef4444`) — Legal / Privacidad / Legal / Privacy
- `other` (Gris `#64748b`) — Otro / Other

### Códigos de Respuesta
| HTTP | Payload | Significado |
|---|---|---|
| `200` | `{ "ok": true }` | Hilo creado exitosamente en el foro de Discord |
| `200` | `{ "ok": true, "skipped": true }` | Filtrado silenciosamente por honeypot o timing guard |
| `400` | `{ "ok": false, "error": "invalid_topic \| name_too_short \| invalid_email \| message_too_short \| message_too_long \| invalid_page_url \| invalid_json \| missing_captcha_token" }` | Validación fallida |
| `403` | `{ "ok": false, "error": "forbidden_origin \| captcha_failed" }` | Origen no permitido o captcha inválido |
| `413` | `{ "ok": false, "error": "payload_too_large" }` | Payload > 16 KB |
| `415` | `{ "ok": false, "error": "unsupported_media_type" }` | `Content-Type` no es JSON |
| `429` | `{ "ok": false, "error": "discord_delivery_failed" }` | Rate limit de Discord |
| `500` | `{ "ok": false, "error": "webhook_not_configured" }` | Falta secret `DISCORD_CONTACT_WEBHOOK_URL` |
| `502` | `{ "ok": false, "error": "captcha_service_error \| discord_delivery_failed" }` | Error externo al contactar Turnstile o Discord |

---

## 6. Estructura del Hilo en Discord (Forum Channel)

- `thread_name`: `[<Motivo>] <Nombre> — <Asunto o inicio del mensaje>` (truncado a `<= 100` caracteres con `…`).
- `allowed_mentions`: `{ "parse": [] }`.
- `embeds[0]`:
  - `title`: asunto ingresado o `Contacto: <Motivo>`.
  - `description`: texto completo del mensaje.
  - `color`: color hexadecimal por categoría.
  - `fields`: `Motivo`, `Nombre`, `Correo de respuesta`, `Cuenta web` (opcional si autenticado), `Idioma`, `País` (`CF-IPCountry`), `Pantalla`, `Página`, `Navegador`.
  - `footer`: `{ "text": "bald.dog ARCADE • Contacto" }`.
  - `timestamp`: ISO-8601 UTC.

---

## 7. Observabilidad GA4 Nativa (3 Pilares sin PII)

| Pilar | Eventos / Trazas / Contexto |
|---|---|
| **Analytics** | `trackModal("contact", "open" \| "close")`, `trackEvent("contact_submitted", { topic, locale, authenticated })`, `trackEvent("contact_email_copied", { locale })`, `trackEvent("contact_email_clicked", { locale })` |
| **Performance** | `measureAsync("contact_submit", ..., { topic })` |
| **Diagnostics** | `addBreadcrumb("contact", "modal_open:es \| email_copied \| submitted:<topic>")`, `recordNonFatal(err, { area: "contact", action })` |

> **Privacidad:** Ningún evento, traza ni breadcrumb envía `name`, `email`, `subject` ni `message`.

---

## 8. Runbook de Operación y Rotación de Webhook

### Rotar `DISCORD_CONTACT_WEBHOOK_URL`
```bash
cd /media/carlos/DATA1/DEV/BALD-DOG/Balddog-Main-Webpage
export CLOUDFLARE_ACCOUNT_ID="07eb9bd90af35a7a0e9afb4b666e33b3"
export CLOUDFLARE_API_TOKEN="<token_de_local.properties>"
printf '%s' "https://discord.com/api/webhooks/..." | \
  npx wrangler pages secret put DISCORD_CONTACT_WEBHOOK_URL --project-name=balddog-main-webpage
```
Actualizar también `.dev.vars` y `local.properties` (nunca commitearlos).

### Troubleshooting rápido
- **No llegan correos a `hola@bald.dog`:** verificar `dig @1.1.1.1 MX bald.dog +short` (`route1/2/3.mx.cloudflare.net`), estado `verified` de `bald.dog.arcade@gmail.com` y regla `94ec9fe2b5fd4d069813540a8ccd2953` en `enabled: true`.
- **Error `500 webhook_not_configured`:** confirmar que `DISCORD_CONTACT_WEBHOOK_URL` existe en *Cloudflare Pages → `balddog-main-webpage` → Settings → Variables and Secrets*.
- **Error `403 captcha_failed`:** verificar que `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (build) y `TURNSTILE_SECRET_KEY` (runtime Pages) correspondan al mismo widget de Turnstile en la cuenta `Bald.dog.arcade@gmail.com`.
- **Error `502 discord_delivery_failed`:** si el canal tipo foro de Discord exige *tags* obligatorios en el futuro, desactivar *Require tag* en los ajustes del foro o añadir `applied_tags` al payload.

---

## 9. Evidencia de Verificación en Producción

- **Fecha de despliegue:** `2026-12-26` (UTC)
- **Cloudflare Pages Deployment:** `https://217fd426.balddog-main-webpage.pages.dev` (`balddog-main-webpage`, cuenta `07eb9bd90af35a7a0e9afb4b666e33b3`)
- **Discord Forum Webhook:** `HTTP 200` (hilo de verificación `1586183304955043861` creado sin requerir `applied_tags`).
- **Smoke tests en `https://bald.dog`:**
  - `GET /es/` → `HTTP/2 200` (`Contacto` posicionado antes de `Reportar bug`).
  - `GET /en/` → `HTTP/2 200` (`Contact` posicionado antes de `Report a bug`).
  - `POST /api/contact` (`topic: "nope"`) → `HTTP 400 {"ok":false,"error":"invalid_topic"}`.
  - `POST /api/contact` (honeypot relleno) → `HTTP 200 {"ok":true,"skipped":true}`.
  - `POST /api/contact` (`Origin: https://evil.example`) → `HTTP 403 {"ok":false,"error":"forbidden_origin"}`.
- **Calidad CI local:** `eslint` (`0` errores), `npm test` (`109/109`), `tsc --noEmit` (`0` errores), `next build` (`576/576` páginas estáticas).

---

## 10. Checklist Final de Producción

- [x] Caché local de Wrangler limpia y verificada contra `Bald.dog.arcade@gmail.com's Account` (`07eb9bd90af35a7a0e9afb4b666e33b3`).
- [x] Cloudflare Email Routing habilitado en `bald.dog` (`MX route1/2/3.mx.cloudflare.net`, `TXT SPF`, `cf2024-1._domainkey`).
- [x] Registros DNS de Resend (`send.bald.dog`) verificados intactos sin colisiones.
- [x] Destino `bald.dog.arcade@gmail.com` verificado (`verified`).
- [x] Regla `hola@bald.dog` → `bald.dog.arcade@gmail.com` activa (`enabled: true`).
- [x] Regla `catch_all` (`*@bald.dog`) → `bald.dog.arcade@gmail.com` activa (`enabled: true`).
- [x] Secret `DISCORD_CONTACT_WEBHOOK_URL` cargado en Cloudflare Pages (`balddog-main-webpage`).
- [x] `POST /api/contact` desplegado sin envío de correo y con todas las protecciones anti-spam.
- [x] Modal `ContactModal` visible sobre *Reportar bug* en el footer en `/es/` y `/en/` con aviso directo `hola@bald.dog`, copia rápida, Turnstile y observabilidad GA4 nativa sin PII.
- [x] Documentación completa (`docs/EMAIL_ROUTING_AND_CONTACT.md`, `docs/CLOUDFLARE_AND_RELEASES.md`, `README.md`, `AGENTS.md`, `CHANGELOG.md`).
