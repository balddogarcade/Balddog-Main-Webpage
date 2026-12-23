import type { Locale } from "@/i18n/config";

export type WikiCategoryId = "user-guides" | "arcade-guides";

export interface WikiCategory {
  id: WikiCategoryId;
  label: string;
  description: string;
}

export interface WikiLink {
  label: string;
  href: string;
}

export interface WikiSection {
  heading: string;
  paragraphs?: string[];
  steps?: string[];
  note?: string;
  cta?: {
    label: string;
    href: string;
  };
  links?: WikiLink[];
}

export interface WikiFaqItem {
  question: string;
  answer: string;
}

export interface WikiArticle {
  id: string;
  slug: string;
  category: WikiCategoryId;
  title: string;
  summary: string;
  readTime: string;
  updatedAt: string;
  sections: WikiSection[];
  faq?: WikiFaqItem[];
}

export const WIKI_CATEGORIES: WikiCategory[] = [
  {
    id: "user-guides",
    label: "Guías de Usuario",
    description:
      "Primeros pasos, salas multijugador, configuración de controles y replays en bald.dog ARCADE.",
  },
  {
    id: "arcade-guides",
    label: "Guías Arcade y 1CC",
    description:
      "Netplay Rollback en Android, récords 1CC auditados por RAM y recomendaciones NeoGeo y CPS2.",
  },
];

export const WIKI_ARTICLES: WikiArticle[] = [
  {
    id: "getting-started",
    slug: "primeros-pasos",
    category: "user-guides",
    title: "Primeros Pasos e Instalación",
    summary:
      "Cómo descargar e instalar bald.dog ARCADE en tu dispositivo Android y dejarlo listo para jugar.",
    readTime: "3 min",
    updatedAt: "2026-11-27",
    sections: [
      {
        heading: "Requisitos del sistema",
        paragraphs: [
          "bald.dog ARCADE está optimizado para dispositivos Android con soporte para emulación arcade y conexión P2P de baja latencia.",
        ],
        steps: [
          "Android 8.0 (Oreo) o superior.",
          "Al menos 150 MB de espacio libre para la aplicación y caché de juegos.",
          "Conexión Wi-Fi o datos móviles estables para salas multijugador en vivo.",
        ],
      },
      {
        heading: "Instalación del APK",
        steps: [
          "Descarga el archivo APK más reciente desde la sección Instalar App en la página de inicio.",
          "Abre el archivo descargado desde tu gestor de archivos o barra de notificaciones.",
          "Si Android solicita permiso para instalar aplicaciones de orígenes desconocidos, habilítalo para tu navegador.",
          "Completa la instalación y abre bald.dog ARCADE.",
        ],
        note: "Puedes verificar la versión instalada en cualquier momento desde el menú Ajustes dentro de la app.",
      },
    ],
  },
  {
    id: "live-rooms",
    slug: "salas-en-vivo",
    category: "user-guides",
    title: "Unirse y Crear Salas en Vivo",
    summary:
      "Aprende a explorar salas abiertas en la web, escanear códigos QR y jugar partidas multijugador en tiempo real.",
    readTime: "4 min",
    updatedAt: "2026-11-27",
    sections: [
      {
        heading: "Unirse desde la web con código QR",
        paragraphs: [
          "La sección Salas en Vivo muestra las partidas abiertas en tiempo real con su juego, estado y jugadores conectados.",
        ],
        steps: [
          "Entra a Salas en Vivo desde la barra de navegación superior.",
          "Elige una sala abierta y haz clic para ver su código QR de acceso directo.",
          "Abre bald.dog ARCADE en tu teléfono y usa el escáner QR para entrar al instante.",
        ],
      },
      {
        heading: "Crear tu propia sala",
        steps: [
          "Selecciona cualquier título compatible desde tu biblioteca en la app.",
          "Elige la opción Crear Sala y define si será pública (visible en Salas en Vivo) o privada.",
          "Comparte el enlace o código QR con tus amigos para que se unan como Jugador 2.",
        ],
        note: "Para mejor latencia, se recomienda que ambos jugadores estén conectados por Wi-Fi estable.",
        links: [
          { label: "Ver Salas Abiertas en Vivo", href: "/rooms/" },
          { label: "Guía de Netplay Rollback en Android", href: "/wiki/arcade-cooperativo-android-rollback-netplay/" },
        ],
      },
    ],
  },
  {
    id: "controls-gamepad",
    slug: "controles-y-mandos",
    category: "user-guides",
    title: "Controles y Mandos (Gamepad / Touch)",
    summary:
      "Configura controles táctiles en pantalla o conecta un mando Bluetooth/USB para una experiencia arcade completa.",
    readTime: "3 min",
    updatedAt: "2026-11-27",
    sections: [
      {
        heading: "Uso de mando Bluetooth o USB",
        paragraphs: [
          "bald.dog ARCADE detecta automáticamente la mayoría de los mandos estándar (Xbox, PlayStation, 8BitDo y genéricos).",
        ],
        steps: [
          "Empareja tu mando en los ajustes de Bluetooth de Android o conéctalo por cable USB-C.",
          "Abre la app y entra a Ajustes > Controles.",
          "Verifica que el mando aparezca activo y prueba los botones de dirección y acción.",
        ],
      },
      {
        heading: "Personalización de controles táctiles",
        steps: [
          "Durante una partida, abre el menú rápido y selecciona Editar Overlay.",
          "Arrastra los botones o ajusta su tamaño y opacidad según la pantalla de tu dispositivo.",
          "Guarda el perfil para aplicarlo automáticamente en futuras sesiones.",
        ],
      },
    ],
  },
  {
    id: "replays-rankings",
    slug: "replays-y-rankings",
    category: "user-guides",
    title: "Replays y Rankings",
    summary:
      "Descubre cómo se guardan tus mejores partidas, cómo ver replays en la web y cómo funcionan los rankings.",
    readTime: "2 min",
    updatedAt: "2026-11-27",
    sections: [
      {
        heading: "Reproducir replays en la web",
        paragraphs: [
          "Las partidas destacadas se publican en la sección de Replays para que puedas revivirlas directamente desde el navegador.",
        ],
        steps: [
          "Accede a la sección Replays o selecciona una partida reciente desde el inicio.",
          "Usa los controles del reproductor para pausar, adelantar o revisar momentos clave.",
        ],
      },
      {
        heading: "Rankings por juego",
        paragraphs: [
          "Cada título en el Catálogo registra actividad y puntuaciones de la comunidad. Mantén tu sesión iniciada en la app para que tus marcas cuenten en la tabla.",
        ],
        links: [
          { label: "Explorar Rankings 1CC", href: "/rankings/" },
          { label: "Catálogo de Juegos Arcade", href: "/games/" },
        ],
      },
    ],
  },
  {
    id: "supporter",
    slug: "rol-supporter",
    category: "user-guides",
    title: "Donaciones y Rol Supporter (👑)",
    summary:
      "Cómo apoyar a bald.dog ARCADE con donaciones cripto voluntarias en 18 redes (sin mínimo ni vencimiento), todas las direcciones oficiales y cómo obtener la corona 👑 vitalicia.",
    readTime: "4 min",
    updatedAt: "2026-12-23",
    sections: [
      {
        heading: "¿Cómo funcionan las donaciones y el rol Supporter?",
        paragraphs: [
          "bald.dog ARCADE se sostiene gracias a donaciones cripto 100% voluntarias, sin monto mínimo ni fecha de expiración. No existen suscripciones ni cobros automáticos.",
          "Quien realice una donación y tenga su dirección remitente vinculada a su cuenta recibe la insignia visual 👑 Supporter para siempre en perfiles, rankings, repeticiones y la barra de navegación.",
        ],
        note: "Ser Supporter no otorga ventajas jugables, puntos extra ni prioridad en rankings 1CC: es un reconocimiento puramente visual y comunitario.",
      },
      {
        heading: "¿Es necesario conectar mi billetera?",
        paragraphs: [
          "NO es necesario conectar tu billetera para donar. Puedes enviar cualquier monto directamente a las direcciones oficiales de forma anónima.",
          "Solo necesitas conectar o registrar tu billetera en tu perfil si deseas recibir la insignia 👑 Supporter, ya que usamos la dirección remitente para detectar automáticamente la procedencia de tu donación. Si no te interesa el reconocimiento, puedes donar sin conectar nada.",
        ],
      },
      {
        heading: "Direcciones oficiales de donación (18 redes)",
        paragraphs: [
          "En redes EVM, Solana y TRON también aceptamos USDT, USDC y WETH además de la moneda nativa de cada red (en Stellar aceptamos XLM/USDC y en Algorand ALGO/USDC/USDT).",
        ],
        steps: [
          "Ethereum, OP Mainnet, Base, Polygon, BSC, Robinhood Chain, Avalanche, Arbitrum One, Gnosis Chain, Ronin: 0xC9939bd7eB890803Ac67C5787ae17689B7076506",
          "Bitcoin (BTC): bc1qlj9m0xdg5zmdgcmuczcfv85rksppnpswkefzf7",
          "Solana (SOL, USDT, USDC, WETH): HxxQWar31uZ4HzSJFz2wJgbdsJS8N8y9Wgv7NDURG4Q",
          "TRON (TRX, USDT, USDC): TLiHy6ZvXJQYsvKJeTsTqxma9yXMEDoAmU",
          "XRP Ledger (XRP): r96zKWyML9EgDuyFsD1QXMmrMgmBcYHzPx",
          "Monero (XMR — 100% anónimo): 48iVXKp9h42eaAFzrQpRKAZrP1FY9TrYtJJk5zQYERuShNiRCKbUuQFGyqva8jyiSrarSYzneXEbXUke2vbhChsa7fTqRDc",
          "Stellar (XLM, USDC): GBEHIORFZK2OJAEMRGM6JVH25YUFW4NVWWWG5PBMPEYF6C777B7TVAYD",
          "Polkadot (DOT): 12mZAsMnfrzbCwMdQzBK7VU1EwhEMY2kJR613Fqs1oA9YVXH",
          "Algorand (ALGO, USDC, USDT): OOA6UDCBI43STNSC5S6AGYF4SCTYSVCLWWR2WEWVW35EERYAWRPJX7DH2E",
        ],
        note: "Monero (XMR) oculta al remitente por diseño criptográfico: las donaciones en XMR son 100% anónimas y no pueden vincularse automáticamente a la insignia 👑.",
      },
      {
        heading: "Cómo obtener la insignia 👑 o iniciar sesión con Wallet (SIWE)",
        steps: [
          "Puedes iniciar sesión con tu cuenta habitual (Google/Email) o directamente con tu billetera Ethereum (SIWE, sin gas ni contraseña).",
          "Si deseas reconocimiento, abre tu perfil → pestaña Supporter y vincula tu billetera EVM (con firma gratuita) o registra tu dirección remitente de BTC/SOL/TRX/XRP/XLM/DOT/ALGO.",
          "Envía tu donación desde esa dirección hacia la dirección oficial correspondiente.",
          "Nuestro watcher periódico revisa las redes cada ~15 minutos, acredita tu corona 👑 vitalicia automáticamente y registra tu aporte en tu historial.",
        ],
        cta: {
          label: "Ir a Donaciones y Billeteras",
          href: "/profile?tab=supporter",
        },
      },
    ],
    faq: [
      {
        question: "¿La insignia Supporter expira?",
        answer: "No. Una vez acreditada, la insignia 👑 Supporter es permanente para toda la vida.",
      },
      {
        question: "¿Hay un monto mínimo para donar?",
        answer: "No hay ningún monto mínimo ni máximo.",
      },
      {
        question: "¿Cuánto tarda en aparecer la corona después de donar?",
        answer: "El watcher automático escanea las 17 redes públicas cada 15 minutos aproximadamente.",
      },
    ],
  },
  {
    id: "rollback-netplay-coop-android",
    slug: "arcade-cooperativo-android-rollback-netplay",
    category: "arcade-guides",
    title: "Cómo jugar arcade cooperativo online en Android con rollback netplay",
    summary:
      "Guía paso a paso para jugar beat 'em ups y run-and-gun clásicos en cooperativo online desde Android sin lag perceptible gracias al netplay rollback.",
    readTime: "4 min",
    updatedAt: "2026-12-14",
    sections: [
      {
        heading: "¿Por qué rollback netplay es clave para jugar arcade en Android?",
        paragraphs: [
          "A diferencia del netplay tradicional basado en delay (donde cada botón pulsado espera la confirmación del otro jugador y congela la partida si hay microcortes), el rollback netplay ejecuta tus entradas al instante de forma local y sincroniza el estado de la memoria del emulador.",
          "En títulos arcade rápidos de NeoGeo y CPS2, esto permite esquivar proyectiles, encadenar combos y coordinar ataques cooperativos desde Android con respuesta inmediata.",
        ],
      },
      {
        heading: "Cómo crear o unirte a una sala cooperativa online",
        steps: [
          "Instala bald.dog ARCADE en tu teléfono Android (vía APK oficial) y descarga la ROM del juego desde el catálogo integrado.",
          "Abre la pestaña Salas en Vivo en bald.dog o dentro de la app para ver partidas públicas esperando Jugador 2.",
          "Escanea el código QR de la sala desde la app o pulsa el enlace mágico de invitación para conectarte automáticamente.",
          "Si prefieres ser anfitrión, abre el juego, pulsa Crear Sala y comparte tu código QR o enlace con tu compañero.",
        ],
        links: [
          { label: "Ver Salas Abiertas en Vivo", href: "/rooms/" },
          { label: "Jugar Cadillacs and Dinosaurs", href: "/games/dino/" },
          { label: "Jugar Metal Slug 3", href: "/games/mslug3/" },
          { label: "Jugar Final Fight", href: "/games/ffight/" },
        ],
      },
      {
        heading: "Consejos para reducir el ping en partidas P2P",
        steps: [
          "Juega conectado a Wi-Fi de 5 GHz siempre que sea posible para evitar fluctuaciones (jitter).",
          "Elige salas de jugadores en tu misma región para mantener el ping por debajo de 60–80 ms.",
          "Conecta un mando Bluetooth o USB-C para mayor comodidad en sesiones cooperativas largas.",
        ],
      },
    ],
    faq: [
      {
        question: "¿Es gratis jugar arcade cooperativo online en bald.dog ARCADE?",
        answer:
          "Sí, el acceso a las salas multijugador con rollback netplay, el catálogo de juegos y los rankings es completamente gratuito en Android.",
      },
      {
        question: "¿Necesito configurar puertos del router para jugar online?",
        answer:
          "No, bald.dog ARCADE gestiona la conexión de salas en vivo mediante código QR y enlaces directos sin configuraciones manuales de red.",
      },
    ],
  },
  {
    id: "1cc-arcade-verificacion",
    slug: "que-es-1cc-arcade-verificar-records",
    category: "arcade-guides",
    title: "Qué es un 1CC en arcade y cómo verificar récords sin trampas",
    summary:
      "Aprende qué significa completar un juego arcade con un solo crédito (1CC) y cómo bald.dog ARCADE audita cada puntuación por RAM y repetición.",
    readTime: "4 min",
    updatedAt: "2026-12-14",
    sections: [
      {
        heading: "¿Qué significa 1CC (One Credit Clear)?",
        paragraphs: [
          "1CC significa 'One Credit Clear': avanzar o completar un juego arcade insertando una sola moneda o crédito, sin usar continues. En la cultura arcade, es el estándar competitivo real porque evita que un jugador infle su puntuación simplemente añadiendo créditos infinitos.",
          "En bald.dog ARCADE, las tablas de clasificación oficiales registran únicamente partidas válidas bajo reglas de 1 crédito.",
        ],
      },
      {
        heading: "Cómo verificamos los récords por RAM y repetición (sin trampas)",
        paragraphs: [
          "En lugar de confiar en capturas de pantalla editables, nuestro núcleo de emulación inspecciona en tiempo real las direcciones exactas de memoria RAM del juego y graba los inputs cuadro a cuadro en una repetición binaria (.bsv).",
        ],
        steps: [
          "Al iniciar partida con tu sesión activa, el auditor monitoriza el contador de créditos y la puntuación en RAM.",
          "Si insertas un segundo crédito durante una partida clasificatoria, el sistema detecta la descalificación 1CC al instante.",
          "Al finalizar, se envía la puntuación junto con el archivo de repetición verificable que cualquiera puede reproducir desde el navegador.",
        ],
        links: [
          { label: "Ver Rankings 1CC Globales", href: "/rankings/" },
          { label: "Practicar 1CC en Metal Slug", href: "/games/mslug/" },
          { label: "Practicar 1CC en Captain Commando", href: "/games/captcomm/" },
          { label: "Practicar 1CC en Ghouls'n Ghosts", href: "/games/ghouls/" },
        ],
      },
      {
        heading: "Consejos para lograr tu primer 1CC",
        steps: [
          "Empieza por títulos accesibles y memoriza las rutas de jefes y ubicación de ítems de vida.",
          "Revisa las repeticiones de los mejores jugadores en Rankings para aprender patrones seguros.",
          "Configura un mando físico o ajusta el overlay táctil para no fallar saltos ni esquivas críticas.",
        ],
      },
    ],
    faq: [
      {
        question: "¿Qué pasa si inserto un segundo crédito en una partida?",
        answer:
          "Puedes seguir jugando libremente, pero la partida deja de contar para el leaderboard oficial 1CC de ese juego.",
      },
      {
        question: "¿Puedo ver las repeticiones de otros jugadores desde el navegador?",
        answer:
          "Sí, todas las repeticiones verificadas se pueden reproducir directamente en la web desde la sección Rankings.",
      },
    ],
  },
  {
    id: "mejores-juegos-mando-bluetooth",
    slug: "mejores-juegos-neogeo-cps2-mando-bluetooth-android",
    category: "arcade-guides",
    title: "Mejores juegos NeoGeo y CPS2 para jugar con mando Bluetooth en Android",
    summary:
      "Selección de los mejores clásicos de NeoGeo y Capcom CPS2 disponibles en bald.dog ARCADE para exprimir con mando Bluetooth o USB-C en Android.",
    readTime: "5 min",
    updatedAt: "2026-12-14",
    sections: [
      {
        heading: "Clásicos imprescindibles de NeoGeo y CPS2 en Android",
        paragraphs: [
          "Aunque el overlay táctil personalizable permite jugar en cualquier momento, conectar un mando Bluetooth (Xbox, DualSense, 8BitDo, Razer Kishi o Backbone) transforma tu teléfono en una consola arcade portátil con latencia mínima.",
        ],
        steps: [
          "Metal Slug 3 (NeoGeo): El pináculo del run-and-gun con rutas alternativas, vehículos y cooperativo para 2 jugadores.",
          "Cadillacs and Dinosaurs (CPS1/Arcade): Beat 'em up frenético ideal para sesiones cooperativas online.",
          "Dungeons & Dragons: Tower of Doom (CPS2): Acción RPG cooperativa de hasta 4 jugadores con magias, rutas y jefes memorables.",
          "The Punisher (Arcade): Combate cuerpo a cuerpo y armas de fuego con ritmo imparable.",
          "Sunset Riders & TMNT: Turtles in Time: Clásicos arcade perfectos para jugar con amigos en salas en vivo.",
        ],
        links: [
          { label: "Explorar Catálogo Completo", href: "/games/" },
          { label: "Metal Slug 3", href: "/games/mslug3/" },
          { label: "Cadillacs and Dinosaurs", href: "/games/dino/" },
          { label: "D&D: Tower of Doom", href: "/games/ddtod/" },
          { label: "The Punisher", href: "/games/punisher/" },
          { label: "Configurar Mandos Bluetooth", href: "/wiki/controles-y-mandos/" },
        ],
      },
    ],
    faq: [
      {
        question: "¿Qué mandos Bluetooth son compatibles con bald.dog ARCADE?",
        answer:
          "Es compatible con la mayoría de mandos estándar en Android, incluyendo Xbox Series/One, PlayStation DualSense/DualShock 4, 8BitDo y mandos telescópicos USB-C.",
      },
    ],
  },
];

export function getWikiCategories(locale: Locale = "es"): WikiCategory[] {
  return locale === "en" ? WIKI_CATEGORIES_EN : WIKI_CATEGORIES;
}

export function getWikiArticles(locale: Locale = "es"): WikiArticle[] {
  return locale === "en" ? WIKI_ARTICLES_EN : WIKI_ARTICLES;
}

export function getWikiArticleBySlug(
  slug: string | null | undefined,
  locale: Locale = "es"
): WikiArticle | undefined {
  const normalized = slug?.trim().toLowerCase();
  if (!normalized) return undefined;
  return getWikiArticles(locale).find(
    (article) =>
      article.slug.toLowerCase() === normalized ||
      article.id.toLowerCase() === normalized
  );
}

export function resolveWikiArticleId(
  param: string | null | undefined,
  locale: Locale = "es"
): string {
  const articles = getWikiArticles(locale);
  const match = getWikiArticleBySlug(param, locale);
  if (match) return match.id;
  return articles[0]?.id ?? "";
}
export const WIKI_CATEGORIES_EN: WikiCategory[] = [
  {
    id: "user-guides",
    label: "User Guides",
    description:
      "Getting started, multiplayer rooms, controller setup, and replays on bald.dog ARCADE.",
  },
  {
    id: "arcade-guides",
    label: "Arcade & 1CC Guides",
    description:
      "Rollback Netplay on Android, RAM-audited 1CC records, and NeoGeo & CPS2 picks.",
  },
];

export const WIKI_ARTICLES_EN: WikiArticle[] = [
  {
    id: "getting-started",
    slug: "primeros-pasos",
    category: "user-guides",
    title: "Getting Started & Installation",
    summary:
      "How to download and install bald.dog ARCADE on your Android device and get ready to play.",
    readTime: "3 min",
    updatedAt: "2026-11-27",
    sections: [
      {
        heading: "System requirements",
        paragraphs: [
          "bald.dog ARCADE is optimized for Android devices with arcade emulation support and low-latency P2P networking.",
        ],
        steps: [
          "Android 8.0 (Oreo) or higher.",
          "At least 150 MB of free storage for the app and game cache.",
          "Stable Wi-Fi or mobile data connection for live multiplayer rooms.",
        ],
      },
      {
        heading: "Installing the APK",
        steps: [
          "Download the latest APK file from the Install App section on the home page.",
          "Open the downloaded file from your file manager or notification shade.",
          "If Android prompts for permission to install from unknown sources, allow it for your browser.",
          "Finish installation and launch bald.dog ARCADE.",
        ],
        note: "You can check your installed version anytime from the Settings menu inside the app.",
      },
    ],
  },
  {
    id: "live-rooms",
    slug: "salas-en-vivo",
    category: "user-guides",
    title: "Joining & Hosting Live Rooms",
    summary:
      "Learn how to browse open rooms on the web, scan QR codes, and play real-time multiplayer matches.",
    readTime: "4 min",
    updatedAt: "2026-11-27",
    sections: [
      {
        heading: "Joining from the web with a QR code",
        paragraphs: [
          "The Live Rooms section shows open matches in real time along with their game, status, and connected players.",
        ],
        steps: [
          "Open Live Rooms from the top navigation bar.",
          "Pick an open room and click it to reveal its direct-access QR code.",
          "Open bald.dog ARCADE on your phone and use the QR scanner to jump in instantly.",
        ],
      },
      {
        heading: "Hosting your own room",
        steps: [
          "Select any supported title from your in-app library.",
          "Choose Create Room and set it as public (listed on Live Rooms) or private.",
          "Share the link or QR code with your friends so they can join as Player 2.",
        ],
        note: "For the lowest latency, we recommend both players use a stable Wi-Fi connection.",
        links: [
          { label: "View Live Open Rooms", href: "/rooms/" },
          { label: "Rollback Netplay Guide on Android", href: "/wiki/arcade-cooperativo-android-rollback-netplay/" },
        ],
      },
    ],
  },
  {
    id: "controls-gamepad",
    slug: "controles-y-mandos",
    category: "user-guides",
    title: "Controls & Gamepads (Controller / Touch)",
    summary:
      "Customize on-screen touch controls or connect a Bluetooth/USB controller for a full arcade experience.",
    readTime: "3 min",
    updatedAt: "2026-11-27",
    sections: [
      {
        heading: "Using a Bluetooth or USB controller",
        paragraphs: [
          "bald.dog ARCADE automatically detects most standard controllers (Xbox, PlayStation, 8BitDo, and generic HID gamepads).",
        ],
        steps: [
          "Pair your controller in Android Bluetooth settings or plug it in via USB-C.",
          "Open the app and go to Settings > Controls.",
          "Verify your controller is active and test directional and action buttons.",
        ],
      },
      {
        heading: "Customizing touch controls",
        steps: [
          "During a match, open the quick menu and select Edit Overlay.",
          "Drag buttons or adjust their scale and opacity to match your screen.",
          "Save your layout to apply it automatically in future sessions.",
        ],
      },
    ],
  },
  {
    id: "replays-rankings",
    slug: "replays-y-rankings",
    category: "user-guides",
    title: "Replays & Rankings",
    summary:
      "Learn how your best runs are saved, how to watch replays on the web, and how leaderboards work.",
    readTime: "2 min",
    updatedAt: "2026-11-27",
    sections: [
      {
        heading: "Watching replays in the browser",
        paragraphs: [
          "Featured runs are published in the Replays section so you can watch them directly in your browser.",
        ],
        steps: [
          "Open the Replays tab or pick a recent run from the home page.",
          "Use the player controls to pause, seek, or review key moments.",
        ],
      },
      {
        heading: "Per-game leaderboards",
        paragraphs: [
          "Each title in the Catalog tracks community activity and high scores. Stay signed in on the app so your runs count toward the leaderboard.",
        ],
        links: [
          { label: "Browse 1CC Rankings", href: "/rankings/" },
          { label: "Arcade Game Catalog", href: "/games/" },
        ],
      },
    ],
  },
  {
    id: "supporter",
    slug: "rol-supporter",
    category: "user-guides",
    title: "Donations & Supporter Role (👑)",
    summary:
      "How to support bald.dog ARCADE with voluntary crypto donations across 18 networks (no minimum, no expiration), all official addresses, and how to get the lifetime 👑 crown.",
    readTime: "4 min",
    updatedAt: "2026-12-23",
    sections: [
      {
        heading: "How donations and the Supporter role work",
        paragraphs: [
          "bald.dog ARCADE is sustained by 100% voluntary crypto donations with no minimum amount and no expiration date. There are no subscriptions or automatic charges.",
          "Anyone who donates from a wallet linked to their account receives the visual 👑 Supporter badge forever across profiles, rankings, replays, and the navbar.",
        ],
        note: "Being a Supporter grants zero gameplay advantages, zero extra points, and no 1CC leaderboard priority—it is purely a visual community recognition.",
      },
      {
        heading: "Do I need to connect my wallet?",
        paragraphs: [
          "NO — you do not need to connect your wallet to donate. You can send any amount directly to the official addresses anonymously.",
          "Connecting or registering your wallet in your profile is only required if you want to receive the lifetime 👑 Supporter badge, as we use the sender address to match incoming donations. If you don't care about recognition, you don't need to connect anything.",
        ],
      },
      {
        heading: "Official donation addresses (18 networks)",
        paragraphs: [
          "On EVM networks, Solana, and TRON we also accept USDT, USDC, and WETH in addition to each network's native currency (Stellar supports XLM/USDC and Algorand supports ALGO/USDC/USDT).",
        ],
        steps: [
          "Ethereum, OP Mainnet, Base, Polygon, BSC, Robinhood Chain, Avalanche, Arbitrum One, Gnosis Chain, Ronin: 0xC9939bd7eB890803Ac67C5787ae17689B7076506",
          "Bitcoin (BTC): bc1qlj9m0xdg5zmdgcmuczcfv85rksppnpswkefzf7",
          "Solana (SOL, USDT, USDC, WETH): HxxQWar31uZ4HzSJFz2wJgbdsJS8N8y9Wgv7NDURG4Q",
          "TRON (TRX, USDT, USDC): TLiHy6ZvXJQYsvKJeTsTqxma9yXMEDoAmU",
          "XRP Ledger (XRP): r96zKWyML9EgDuyFsD1QXMmrMgmBcYHzPx",
          "Monero (XMR — 100% anonymous): 48iVXKp9h42eaAFzrQpRKAZrP1FY9TrYtJJk5zQYERuShNiRCKbUuQFGyqva8jyiSrarSYzneXEbXUke2vbhChsa7fTqRDc",
          "Stellar (XLM, USDC): GBEHIORFZK2OJAEMRGM6JVH25YUFW4NVWWWG5PBMPEYF6C777B7TVAYD",
          "Polkadot (DOT): 12mZAsMnfrzbCwMdQzBK7VU1EwhEMY2kJR613Fqs1oA9YVXH",
          "Algorand (ALGO, USDC, USDT): OOA6UDCBI43STNSC5S6AGYF4SCTYSVCLWWR2WEWVW35EERYAWRPJX7DH2E",
        ],
        note: "Monero (XMR) hides senders cryptographically: XMR donations remain 100% anonymous and cannot grant the automatic 👑 badge.",
      },
      {
        heading: "How to get the 👑 badge or sign in with Wallet (SIWE)",
        steps: [
          "Sign in with your regular account (Google/Email) or directly with your Ethereum wallet (SIWE, zero gas and no password).",
          "If you want recognition, open Profile → Supporter tab and link your EVM wallet (free off-chain signature) or register your BTC/SOL/TRX/XRP/XLM/DOT/ALGO sender address.",
          "Send your donation from that address to the matching official receiving address.",
          "Our periodic watcher scans the networks roughly every 15 minutes, grants your lifetime 👑 crown automatically, and logs it in your history.",
        ],
        cta: {
          label: "Go to Donations & Wallets",
          href: "/profile?tab=supporter",
        },
      },
    ],
    faq: [
      {
        question: "Does the Supporter badge expire?",
        answer: "No. Once granted, the 👑 Supporter badge is permanent for life.",
      },
      {
        question: "Is there a minimum donation amount?",
        answer: "There is no minimum or maximum amount.",
      },
      {
        question: "How long until the crown appears after donating?",
        answer: "The automatic watcher scans all 17 publicly auditable networks roughly every 15 minutes.",
      },
    ],
  },
  {
    id: "rollback-netplay-coop-android",
    slug: "arcade-cooperativo-android-rollback-netplay",
    category: "arcade-guides",
    title: "How to play online co-op arcade on Android with rollback netplay",
    summary:
      "Step-by-step guide to playing classic beat 'em ups and run-and-gun titles in online co-op on Android with minimal lag thanks to rollback netplay.",
    readTime: "4 min",
    updatedAt: "2026-12-14",
    sections: [
      {
        heading: "Why rollback netplay matters for mobile arcade",
        paragraphs: [
          "Unlike traditional delay-based netplay (where every button press waits for the other player's confirmation and freezes on micro-stutters), rollback netplay executes your inputs locally in real time and synchronizes emulator memory state.",
          "In fast-paced NeoGeo and CPS2 titles, this lets you dodge projectiles, chain combos, and coordinate co-op attacks on Android with crisp responsiveness.",
        ],
      },
      {
        heading: "How to host or join an online co-op room",
        steps: [
          "Install bald.dog ARCADE on your Android phone (via official APK) and download the game ROM from the built-in catalog.",
          "Open Live Rooms on bald.dog or inside the app to browse public lobbies waiting for Player 2.",
          "Scan the room's QR code in the app or tap the invite magic link to connect automatically.",
          "If you prefer to host, open the game, tap Create Room, and share your QR code or link with your teammate.",
        ],
        links: [
          { label: "View Live Open Rooms", href: "/rooms/" },
          { label: "Play Cadillacs and Dinosaurs", href: "/games/dino/" },
          { label: "Play Metal Slug 3", href: "/games/mslug3/" },
          { label: "Play Final Fight", href: "/games/ffight/" },
        ],
      },
      {
        heading: "Tips to reduce ping in P2P matches",
        steps: [
          "Play over 5 GHz Wi-Fi whenever possible to minimize jitter.",
          "Join rooms hosted by players in your region to keep ping below 60–80 ms.",
          "Connect a Bluetooth or USB-C controller for comfort during longer co-op runs.",
        ],
      },
    ],
    faq: [
      {
        question: "Is online co-op arcade free on bald.dog ARCADE?",
        answer:
          "Yes, access to rollback netplay multiplayer rooms, the game catalog, and leaderboards is completely free on Android.",
      },
      {
        question: "Do I need to configure router port forwarding?",
        answer:
          "No, bald.dog ARCADE handles live room connections via QR codes and direct links without manual network setup.",
      },
    ],
  },
  {
    id: "1cc-arcade-verificacion",
    slug: "que-es-1cc-arcade-verificar-records",
    category: "arcade-guides",
    title: "What is a 1CC in arcade and how records are verified without cheats",
    summary:
      "Learn what clearing an arcade game on One Credit Clear (1CC) means and how bald.dog ARCADE audits every score via RAM and replay.",
    readTime: "4 min",
    updatedAt: "2026-12-14",
    sections: [
      {
        heading: "What does 1CC (One Credit Clear) mean?",
        paragraphs: [
          "1CC stands for 'One Credit Clear': progressing through or beating an arcade game using a single coin/credit, with zero continues. In arcade culture, it is the true competitive standard because it prevents inflating scores by feeding infinite credits.",
          "On bald.dog ARCADE, official leaderboards only accept runs played under strict 1-credit rules.",
        ],
      },
      {
        heading: "How we verify records via RAM and replay (anti-cheat)",
        paragraphs: [
          "Instead of trusting editable screenshots, our emulation core inspects exact in-game RAM addresses in real time and records frame-by-frame inputs into a binary replay (.bsv).",
        ],
        steps: [
          "When you start a run while signed in, the auditor monitors the credit counter and score in RAM.",
          "If you insert a second credit during a ranked run, the system immediately flags 1CC disqualification.",
          "When the run ends, your score is submitted alongside the verifiable replay file anyone can watch in the browser.",
        ],
        links: [
          { label: "View Global 1CC Rankings", href: "/rankings/" },
          { label: "Practice 1CC on Metal Slug", href: "/games/mslug/" },
          { label: "Practice 1CC on Captain Commando", href: "/games/captcomm/" },
          { label: "Practice 1CC on Ghouls'n Ghosts", href: "/games/ghouls/" },
        ],
      },
      {
        heading: "Tips for getting your first 1CC",
        steps: [
          "Start with approachable titles and memorize boss patterns and health pickup locations.",
          "Watch top players' replays in Rankings to learn safe routes.",
          "Use a physical controller or tune your touch overlay to avoid missed jumps or dodges.",
        ],
      },
    ],
    faq: [
      {
        question: "What happens if I insert a second credit during a run?",
        answer:
          "You can keep playing freely, but that session will no longer count toward the official 1CC leaderboard for that game.",
      },
      {
        question: "Can I watch other players' replays in my browser?",
        answer:
          "Yes, all verified replays can be played back directly on the web from the Rankings section.",
      },
    ],
  },
  {
    id: "mejores-juegos-mando-bluetooth",
    slug: "mejores-juegos-neogeo-cps2-mando-bluetooth-android",
    category: "arcade-guides",
    title: "Best NeoGeo & CPS2 games to play with a Bluetooth controller on Android",
    summary:
      "A curated pick of the best NeoGeo and Capcom CPS2 classics on bald.dog ARCADE to enjoy with a Bluetooth or USB-C controller on Android.",
    readTime: "5 min",
    updatedAt: "2026-12-14",
    sections: [
      {
        heading: "Essential NeoGeo & CPS2 classics on Android",
        paragraphs: [
          "While the customizable touch overlay lets you play anywhere, pairing a Bluetooth controller (Xbox, DualSense, 8BitDo, Razer Kishi, or Backbone) turns your phone into a low-latency portable arcade cabinet.",
        ],
        steps: [
          "Metal Slug 3 (NeoGeo): The pinnacle of run-and-gun action with branching paths, vehicles, and 2-player co-op.",
          "Cadillacs and Dinosaurs (CPS1/Arcade): Fast-paced beat 'em up ideal for online co-op sessions.",
          "Dungeons & Dragons: Tower of Doom (CPS2): 4-player co-op action RPG with spells, branching paths, and memorable bosses.",
          "The Punisher (Arcade): Non-stop melee and firearm brawler pacing.",
          "Sunset Riders & TMNT: Turtles in Time: Arcade classics built for live co-op rooms with friends.",
        ],
        links: [
          { label: "Browse Full Catalog", href: "/games/" },
          { label: "Metal Slug 3", href: "/games/mslug3/" },
          { label: "Cadillacs and Dinosaurs", href: "/games/dino/" },
          { label: "D&D: Tower of Doom", href: "/games/ddtod/" },
          { label: "The Punisher", href: "/games/punisher/" },
          { label: "Set Up Bluetooth Controllers", href: "/wiki/controles-y-mandos/" },
        ],
      },
    ],
    faq: [
      {
        question: "Which Bluetooth controllers work with bald.dog ARCADE?",
        answer:
          "Most standard Android controllers work out of the box, including Xbox Series/One, PlayStation DualSense/DualShock 4, 8BitDo, and USB-C telescopic controllers.",
      },
    ],
  },
];
