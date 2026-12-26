# Arquitectura, Despliegue en Cloudflare Pages y Distribución de Releases

Guía técnica completa para el mantenimiento, operación y despliegue de **bald.dog ARCADE — Official Landing Webpage** (`bald.dog`).

---

## 1. Arquitectura de Hosting y Runtime

La web está construida con **Next.js 16 (App Router + Turbopack)** usando exportación estática (`output: "export"`) sobre **Cloudflare Pages** + **Cloudflare Pages Functions**:

- **Frontend Estático (`out/`):**
  - `next.config.ts` define `output: "export"` y `images: { unoptimized: true }`.
  - Todas las páginas (`/`, `/games/`, `/rankings/`, `/wiki/`, `/terms/`, `/privacy/`, `/rooms/`, `/profile/`, `/auth/callback/`) se sirven directo desde la CDN de Cloudflare Pages con **0 ms de CPU**, eliminando errores 1102 en el plan Free.
  - Los datos dinámicos (rankings en vivo, últimas repeticiones, salas abiertas, perfiles públicos) se hidratan y refrescan en el navegador contra Supabase usando `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
  - Las rutas dinámicas infinitas (`/u/*`, `/replays/*`, `/room/*`, y fallback `/games/*`) se resuelven mediante fallbacks ligeros en `functions/{u,replays,room,games}/[[path]].ts` (`functions/_lib/spa-fallback.ts`, soportando `GET` y `HEAD`) hacia sus shells estáticos `_`.
- **Backend Ligero (`functions/api/**`):**
  - Cloudflare Pages Functions escritas en TypeScript puro (sin Next.js/React/OpenNext, `< 2 ms` de CPU) manejan exclusivamente operaciones con secretos de servidor:
    - `functions/api/flow/*`: pagos, webhook (`callback.ts`), retornos, cancelación y cron de expiración con Flow Chile (`HMAC-SHA256` vía `crypto.subtle`).
    - `functions/api/auth/welcome-email.ts`: correo de bienvenida vía Resend validando Bearer JWT de Supabase.
    - `functions/api/bug-report.ts`: reporte de bugs autenticado hacia foro de Discord (`DISCORD_BUG_WEBHOOK_URL`) con Turnstile (`functions/_lib/turnstile.ts`).
    - `functions/api/contact.ts`: formulario de contacto público (`hola@bald.dog` alternativo) hacia foro de Discord (`DISCORD_CONTACT_WEBHOOK_URL`) con Turnstile, honeypot, origin allowlist y timing guard (sin envío de correo).
- **Correo entrante (`Cloudflare Email Routing`):**
  - Regla `hola@bald.dog` y `catch_all` (`*@bald.dog`) reenviadas a `bald.dog.arcade@gmail.com`. Ver [docs/EMAIL_ROUTING_AND_CONTACT.md](EMAIL_ROUTING_AND_CONTACT.md).
- **Configuración de Wrangler (`wrangler.jsonc`):**
  - Proyecto Pages: `balddog-main-webpage` (`pages_build_output_dir: "out"`).
  - Dominios personalizados en Cloudflare Pages: `bald.dog` y `www.bald.dog`.

---

## 2. DNS y Dominio (`Porkbun` → `Cloudflare`)

- **Registrador:** Porkbun (`bald.dog`)
- **Nameservers autoritativos:**
  - `apollo.ns.cloudflare.com`
  - `lilith.ns.cloudflare.com`

### Comandos de Verificación DNS y HTTPS
```bash
dig @1.1.1.1 NS bald.dog +short
dig @1.1.1.1 A bald.dog +short
curl -sI https://bald.dog | head -n 5
```

---

## 3. CI/CD Automático (`.github/workflows/deploy.yml`)

Cada `push` a `main` (o ejecución manual vía `workflow_dispatch`) ejecuta:
1. `actions/checkout@v4` y `actions/setup-node@v4` (Node.js 22 + caché `npm`).
2. `npm ci`
3. `npm run deploy` (`next build && wrangler pages deploy out --project-name=balddog-main-webpage`).

### GitHub Secrets Requeridos (`Settings > Secrets and variables > Actions`)
| Secret | Descripción |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Token de API de Cloudflare con permisos de *Cloudflare Pages: Edit* |
| `CLOUDFLARE_ACCOUNT_ID` | ID de la cuenta de Cloudflare donde vive el proyecto |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Variables públicas inyectadas en el build estático |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Measurement ID público de Google Analytics 4 (`G-9FEJSY8QNF`, inyectado en build local Direct Upload) |

### Secrets de Runtime en Cloudflare Pages (`wrangler pages secret bulk`)
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `FLOW_API_URL`, `FLOW_API_KEY`, `FLOW_API_SECRET`, `FLOW_CRON_SECRET`
- `RESEND_API_KEY`, `EMAIL_FROM`
- `TURNSTILE_SECRET_KEY`
- `DISCORD_BUG_WEBHOOK_URL`, `DISCORD_CONTACT_WEBHOOK_URL`

> **Seguridad:** Nunca commitear `.dev.vars`, `.env.local`, `local.properties`, tokens ni credenciales en el repositorio.

---

## 4. Comandos de Operación y Mantenimiento

```bash
# Servidor local de desarrollo (Next.js)
npm run dev

# Compilación estática (genera out/)
npm run build

# Previsualización local simulando Cloudflare Pages + functions/
npm run preview

# Compilar y desplegar manualmente a Cloudflare Pages
CLOUDFLARE_API_TOKEN="..." CLOUDFLARE_ACCOUNT_ID="..." npm run deploy

# Inspeccionar logs en vivo de Pages Functions
npx wrangler pages deployment tail --project-name=balddog-main-webpage
```

### Aislamiento de Cuenta en Wrangler CLI (`bald.dog`)

Si la máquina se usa con otros proyectos de Cloudflare, evita que Wrangler utilice una cuenta o caché OAuth distinta siguiendo estos pasos:

```bash
cd /media/carlos/DATA1/DEV/BALD-DOG/Balddog-Main-Webpage

# 1. Cerrar cualquier sesión OAuth global previa
npx wrangler logout

# 2. Eliminar cachés locales de Wrangler con cuentas de otros proyectos
rm -rf /media/carlos/DATA1/DEV/BALD-DOG/.wrangler/cache
rm -rf /media/carlos/DATA1/DEV/BALD-DOG/Balddog-Main-Webpage/.wrangler/cache

# 3. Iniciar sesión con Bald.dog.arcade@gmail.com (o usar token + account ID por entorno)
npx wrangler login

# 4. Verificar que solo aparece Bald.dog.arcade@gmail.com's Account (07eb9bd90af35a7a0e9afb4b666e33b3)
npx wrangler whoami
```

Alternativamente, para comandos puntuales sin depender del login OAuth global:

```bash
export CLOUDFLARE_ACCOUNT_ID="07eb9bd90af35a7a0e9afb4b666e33b3"
export CLOUDFLARE_API_TOKEN="<token_de_local.properties>"
npx wrangler whoami
```

---

## 5. Distribución de Releases Android y Transparencia VirusTotal

En `src/components/download-section.tsx`, la web distribuye directamente los artefactos publicados por el repositorio de la app Android (`balddogarcade/Balddog-Android-App`):

| Propósito | URL Oficial |
|---|---|
| Descarga directa del APK (Botón principal y QR) | `https://github.com/balddogarcade/Balddog-Android-App/releases/latest/download/app-release.apk` |
| Página del Release (Notas, Changelog y reporte VirusTotal) | `https://github.com/balddogarcade/Balddog-Android-App/releases/latest` |
| Checksum criptográfico SHA-256 | `https://github.com/balddogarcade/Balddog-Android-App/releases/latest/download/app-release.apk.sha256` |

El banner **Transparencia y Análisis VirusTotal** destaca:
- Compilación reproducible en GitHub Actions.
- Atestación **SLSA Build Provenance** (`actions/attest-build-provenance`).
- Escaneo automático con **VirusTotal API v3** enlazado en cada Release.
- Verificación de integridad **SHA-256** previa a la instalación tanto manual como desde el auto-actualizador in-app.
