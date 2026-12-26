# Lineamientos de Layout, Contenedores y Hero

Este documento define las reglas vigentes de arquitectura visual y alineación horizontal para **bald.dog ARCADE Web**.

---

## 1. Contenedor Maestro Unificado

Todas las secciones de la página principal (`/`) y todas las páginas internas deben compartir **exactamente** el mismo ancho máximo y padding lateral para que los bordes izquierdo y derecho formen una línea vertical continua desde el `Navbar` hasta el `Footer`:

```tsx
"mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6"
```

- **Ancho máximo:** `max-w-screen-2xl` (`1536px`).
- **Márgenes laterales:** `16px` (`px-4`) en móvil, `20px` (`sm:px-5`) en tablet y `24px` (`lg:px-6`) en desktop.
- **Componentes cubiertos:**
  - `Navbar` (`src/components/navbar.tsx`)
  - `Hero` (`src/components/hero.tsx`)
  - `GameRankings` (`src/components/game-rankings.tsx`)
  - `LatestReplays` (`src/components/latest-replays.tsx`)
  - `DownloadSection` (`src/components/download-section.tsx`)
  - `Features` (`src/components/features.tsx`)
  - `Philosophy` (`src/components/philosophy.tsx`)
  - `Footer` (`src/components/footer.tsx`)
  - Sub-encabezados (`Volver` + `<Breadcrumb />`) y `<main>` de todas las páginas internas (`/games`, `/rankings`, `/rooms`, `/wiki`, `/profile`, `/u/[username]`, `/replays/[id]`, `/games/[slug]`).

---

## 2. Hero y Navbar Transparente en `/`

- **Fondo unificado:** En la página principal (`/`), `<Navbar transparentOnTop />` inicia transparente (`bg-transparent`) sin borde inferior (`border-b` removido), mientras `<Hero />` utiliza `-mt-16` para extender su ilustración de fondo (`/images/hero_web_bg.webp`) detrás del `Navbar`. Al hacer scroll (`window.scrollY > 20`) o abrir el menú móvil, `Navbar` transiciona a `bg-obsidian/85 backdrop-blur-md`.
- **Altura del Hero:** `min-h-[90svh] lg:min-h-[calc(100svh+80px)] flex items-center pt-24 pb-14 lg:pt-32 lg:pb-20`.
- **Composición:** Columna izquierda (`lg:col-span-7` dentro de `grid-cols-1 lg:grid-cols-12`) con eslogan, titular, descripción en español latino neutro, botones CTA y las 6 métricas comunitarias en vivo. La derecha queda libre para destacar la ilustración de Chopper.
- **Páginas internas:** `<Navbar />` se renderiza sin `transparentOnTop` manteniendo su fondo sólido translúcido sobre la barra de sub-encabezado (`bg-pure-black`).

---

## 3. Orden de Secciones en `/`

1. `Hero` (con estadísticas comunitarias integradas)
2. `GameRankings` (`#top-downloads` y `#most-played`)
3. `LatestReplays`
4. `DownloadSection` (`#download`)
5. `Features`
6. `Philosophy` (con fondo `/images/bg_numeros.webp`)
7. `Footer`

---

## 4. Iconografía Arcade (`src/lib/game-icons-data.ts` + `lucide-react`)

Para hacer la interfaz más amigable y temática sin perder limpieza visual:

- **Subset estático de 14 iconos (`src/lib/game-icons-data.ts`) + `@iconify/react`** *(iconos temáticos arcade y rangos)*:
  - Usar para **géneros**, **controles retro**, **modos de juego**, **logros/insignias** y **estados arcade** donde un icono genérico resulte plano.
  - Ejemplos sugeridos para géneros del catálogo:
    - Beat 'em up: `boxing-glove` / `fist`
    - Shoot 'em up / Shooter / Flying: `space-shuttle` / `retro-controller`
    - Run 'n Gun: `pistol-gun` / `submachine`
    - Fighting: `swords-emblem` / `crossed-swords`
    - Platformer / Action: `running-ninja` / `jump-across`
    - Puzzle: `jigsaw-piece` / `tetris`
    - Racing: `checkered-flag` / `f1-car`
    - Sports: `soccer-ball` / `basketball-ball`
    - Arcade genérico / controles: `joystick`, `arcade-cabinet`, `coin`, `trophy-cup`
- **`lucide-react`** *(iconos de UI estándar)*:
  - Mantener para navegación, acciones y utilidades (`ArrowLeft`, `Share2`, `Check`, `Lock`, `ExternalLink`, `Loader2`, `Search`, etc.).
- **Regla de rendimiento (bundle size y offline-first):**
  - El paquete `@iconify-json/game-icons` (~6.3 MB) fue **desinstalado** en `v0.8.0`. Los 14 iconos utilizados viven en `src/lib/game-icons-data.ts` (~17 KB). **NO** volver a instalar ni importar JSONs completos de Iconify.
  - Extraer e importar únicamente el subconjunto curado (vía un helper centralizado como `src/components/icons/game-icon.tsx` usando `addIcon`/`Icon` con los `IconifyIcon` puntuales que necesite el proyecto) para mantener el bundle liviano y evitar peticiones a CDNs en tiempo de ejecución.
  - Respetar el tamaño y contraste del sistema (`currentColor`, `h-3.5 w-3.5` / `h-4 w-4` en tablas y cabeceras; colores `muted-gray`, `silver-gray`, `arcade-magenta`, `arcade-amber`).
  - Explorar nombres disponibles en https://icones.js.org/.
