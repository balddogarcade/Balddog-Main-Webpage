import type { Locale } from "@/i18n/config";

export type WikiCategoryId = "user-guides" | "arcade-guides" | "legal";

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
      "Netplay Rollback WebRTC en navegador, récords 1CC auditados por RAM y recomendaciones NeoGeo y CPS2.",
  },
  {
    id: "legal",
    label: "Legal y Políticas",
    description:
      "Política de privacidad, términos de servicio, aviso de preservación y licencia GPL-3.0.",
  },
];

export const WIKI_ARTICLES: WikiArticle[] = [
  {
    id: "getting-started",
    slug: "primeros-pasos",
    category: "user-guides",
    title: "Primeros Pasos en el Navegador",
    summary:
      "Cómo jugar bald.dog ARCADE al instante desde tu PC, Android o iOS sin instalar aplicaciones ni APKs.",
    readTime: "3 min",
    updatedAt: "2026-12-24",
    sections: [
      {
        heading: "Requisitos del sistema",
        paragraphs: [
          "bald.dog ARCADE funciona 100% en tu navegador moderno mediante WebAssembly (FBNeo determinista) y WebRTC para partidas multijugador.",
        ],
        steps: [
          "Navegador actualizado: Chrome, Edge, Firefox o Safari (en desktop, Android o iOS).",
          "Aceleración gráfica WebGL2 habilitada (activa por defecto en navegadores actuales).",
          "Conexión Wi-Fi, Ethernet o 4G/5G estable para salas Netplay WebRTC en vivo.",
        ],
      },
      {
        heading: "Jugar en 3 pasos",
        steps: [
          "Explora el catálogo y abre cualquier juego clásico NeoGeo, CPS2 o arcade.",
          "Inicia sesión con tu cuenta para guardar récords 1CC, replays y crear salas Netplay.",
          "Pulsa JUGAR para partidas 1CC individuales o Crear Sala Netplay para jugar de 2 a 4 jugadores.",
        ],
        note: "La app nativa de Android fue dada de baja para concentrar todo el desarrollo en la experiencia web unificada.",
      },
    ],
  },
  {
    id: "live-rooms",
    slug: "salas-en-vivo",
    category: "user-guides",
    title: "Unirse y Crear Salas en Vivo",
    summary:
      "Aprende a crear salas públicas o privadas de 2 a 4 jugadores, compartir código o QR y jugar multijugador directo en el navegador.",
    readTime: "4 min",
    updatedAt: "2026-12-24",
    sections: [
      {
        heading: "Crear tu propia sala (2–4 jugadores)",
        paragraphs: [
          "Las salas en vivo permiten jugar cooperativo o competitivo directo en el navegador mediante WebRTC (P2P con fallback automático Cloudflare TURN).",
        ],
        steps: [
          "Entra a Salas en Vivo desde la barra superior o pulsa Crear Sala Netplay en la ficha de cualquier juego.",
          "Elige cantidad máxima de jugadores (2, 3 o 4), visibilidad (pública o privada) y modo de sincronización (Rollback o Delay Lockstep).",
          "Comparte el enlace, el código de 6 caracteres (#XXXXXX) o el código QR para que tus amigos entren desde su navegador.",
        ],
      },
      {
        heading: "Unirse a una sala existente",
        steps: [
          "Explora las salas abiertas en Salas en Vivo y pulsa Entrar, o escribe el código #XXXXXX en la barra superior.",
          "Elige un asiento libre (P1–P4), usa el chat de texto de la sala para coordinar y pulsa Estoy Listo.",
          "Cuando todos estén listos, el Host pulsa Iniciar Partida y la conexión WebRTC se establece automáticamente.",
        ],
        note: "Para mejor latencia en Rollback Netplay, se recomienda Wi-Fi 5 GHz o Ethernet.",
        links: [
          { label: "Ver Salas Abiertas en Vivo", href: "/rooms/" },
          { label: "Guía de Netplay Web y Rollback", href: "/wiki/netplay-web/" },
        ],
      },
    ],
  },
  {
    id: "netplay-web",
    slug: "netplay-web",
    category: "arcade-guides",
    title: "Guía de Netplay Web y Rollback (2–4 Jugadores)",
    summary:
      "Todo sobre cómo funciona el Netplay WebRTC de bald.dog ARCADE: Rollback vs. Delay Lockstep, HUD de red, P2P vs. TURN y solución de problemas.",
    readTime: "5 min",
    updatedAt: "2026-12-24",
    sections: [
      {
        heading: "Rollback vs. Delay Lockstep",
        paragraphs: [
          "bald.dog ARCADE ofrece dos modos de sincronización determinista sobre canales de datos WebRTC:",
        ],
        steps: [
          "Rollback: predice los controles remotos y re-simula rápidamente cuando llega un paquete atrasado. Ideal para partidas con ping entre 30 y 150 ms.",
          "Delay Lockstep: espera el input confirmado de todos los jugadores con un pequeño retraso fijo. Recomendado para juegos muy pesados o dispositivos móviles antiguos.",
        ],
      },
      {
        heading: "Cómo leer el HUD en partida",
        steps: [
          "Ping (ms): verde (≤60 ms), amarillo (61–120 ms), rojo (>120 ms).",
          "P2P / TURN: P2P indica conexión directa entre jugadores; TURN indica relay automático cifrado vía Cloudflare para atravesar firewalls o NAT simétrico.",
          "D# / RB#: D indica los frames de input delay configurados; RB muestra la cantidad de correcciones Rollback aplicadas.",
        ],
      },
      {
        heading: "Partidas Netplay y Récords 1CC",
        paragraphs: [
          "Las partidas multijugador se registran en tu historial de actividad y estadísticas globales, pero los récords de clasificación 1CC continúan siendo exclusivos del modo individual para garantizar verificación exacta por replay.",
        ],
        note: "Si minimizas la pestaña en móvil, el navegador puede pausar la conexión WebRTC; la sala notificará temporalmente a los demás jugadores.",
        links: [
          { label: "Explorar Salas en Vivo", href: "/rooms/" },
          { label: "Controles y Mandos", href: "/wiki/controles-y-mandos/" },
        ],
      },
    ],
    faq: [
      {
        question: "¿Necesito abrir puertos en mi router?",
        answer:
          "No. bald.dog ARCADE negocia conexiones P2P automáticamente con WebRTC y, si tu red o firewall bloquea P2P directo, cambia automáticamente a Cloudflare TURN.",
      },
      {
        question: "¿Hay chat de voz integrado?",
        answer:
          "No por el momento. El lobby incluye chat de texto en tiempo real para priorizar la estabilidad y la baja latencia del Netplay.",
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
          "Abre bald.dog ARCADE en tu navegador (PC o móvil) y entra a la ficha del juego desde el catálogo integrado.",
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
  {
    id: "privacy-policy",
    slug: "politica-de-privacidad",
    category: "legal",
    title: "Política de Privacidad",
    summary:
      "Política de privacidad y compromiso local-first de bald.dog ARCADE. Última actualización: Diciembre 2026 • Plataforma Web/PWA: bald.dog.",
    readTime: "3 min",
    updatedAt: "2026-12-24",
    sections: [
      {
        heading: "1. Compromiso de Cero Telemetría",
        paragraphs: [
          "bald.dog ARCADE está diseñado bajo una estricta filosofía offline-first. No recopilamos, no vendemos, no almacenamos ni transmitimos datos personales identificables, identificadores publicitarios (GAID) ni perfiles de uso a ningún servidor corporativo ni a intermediarios de analítica.",
        ],
      },
      {
        heading: "2. Almacenamiento Local en tu Dispositivo",
        paragraphs: [
          "Todas las imágenes de juegos (ROMs), archivos de guardado (save states), registros de puntajes locales y configuraciones de controles permanecen exclusivamente dentro del almacenamiento aislado de tu propio navegador (IndexedDB / Cache API / localStorage). Tienes control total para respaldar o eliminar estos datos en cualquier momento desde tu perfil.",
        ],
      },
      {
        heading: "3. Conexiones de Red y Multijugador (Netplay)",
        paragraphs: [
          "El acceso a internet en la aplicación se limita exclusivamente a:",
        ],
        steps: [
          "Descarga opcional de archivos ROM arcade desde la red descentralizada IPFS (Pinata Gateway) con verificación local de integridad (SHA-256/CRC32).",
          "Conexión punto a punto (P2P) entre dispositivos de jugadores al crear o ingresar a salas cooperativas multijugador. No se graban ni se monitorean las sesiones de juego.",
          "Envío voluntario de récords 1CC certificados al leaderboard global de Supabase cuando el usuario decide compartir su puntuación.",
        ],
      },
      {
        heading: "4. Permisos del Sistema Operativo",
        paragraphs: [
          "La aplicación solo solicita los permisos estrictamente necesarios para su funcionamiento (acceso a almacenamiento local para cargar partidas y Bluetooth para mandos físicos). Nunca se solicita acceso a contactos, cámara, micrófono ni geolocalización.",
        ],
      },
      {
        heading: "5. Contacto y Auditoría de Código",
        paragraphs: [
          "Para cualquier inquietud sobre la arquitectura de privacidad o el código fuente, puedes auditar el repositorio abierto en GitHub.",
        ],
        links: [
          {
            label: "github.com/balddogarcade/Balddog-Main-Webpage",
            href: "https://github.com/balddogarcade/Balddog-Main-Webpage",
          },
          { label: "Términos de Servicio", href: "/wiki/terminos-de-servicio/" },
          { label: "Licencia GPL-3.0", href: "/wiki/licencia-gpl-3/" },
        ],
      },
    ],
  },
  {
    id: "terms-of-service",
    slug: "terminos-de-servicio",
    category: "legal",
    title: "Términos de Servicio y Aviso Legal",
    summary:
      "Términos de uso y aviso legal de preservación arcade para bald.dog ARCADE. Versión 1.0 • Noviembre 2026.",
    readTime: "3 min",
    updatedAt: "2026-12-24",
    sections: [
      {
        heading: "1. Naturaleza y Propósito del Software",
        paragraphs: [
          "bald.dog ARCADE es un frontend de emulación de código abierto desarrollado para propósitos de investigación histórica, preservación cultural del software de recreativas y compatibilidad con juegos independientes / homebrew creados para plataformas clásicas (como SNK NeoGeo y Capcom CPS1/2).",
        ],
      },
      {
        heading: "2. Propiedad Intelectual y ROMs",
        paragraphs: [
          "bald.dog ARCADE NO aloja ni distribuye software comercial protegido por derechos de autor sin autorización. Todas las marcas registradas, nombres de sistemas y propiedades intelectuales pertenecen a sus respectivos fabricantes (SNK, Capcom, etc.). Es responsabilidad exclusiva del usuario disponer de copias de seguridad legítimas de los juegos que decida ejecutar en el emulador conforme a las leyes aplicables en su territorio.",
        ],
      },
      {
        heading: "3. Licenciamiento de Código Abierto",
        paragraphs: [
          "El código del frontend y los módulos nativos se distribuyen bajo la Licencia Pública General GNU (GPL-3.0). Tienes derecho a inspeccionar, compilar, modificar y bifurcar el código fuente de acuerdo con los términos de dicha licencia.",
        ],
      },
      {
        heading: "4. Exención de Garantías",
        paragraphs: [
          'El software se proporciona "tal cual" (AS IS), sin garantías explícitas ni implícitas de funcionamiento ininterrumpido en todos los navegadores o dispositivos existentes. El equipo de bald.dog ARCADE no se hace responsable por daños o pérdidas de datos derivados del uso indebido del software.',
        ],
        links: [
          { label: "Política de Privacidad", href: "/wiki/politica-de-privacidad/" },
          { label: "Licencia GPL-3.0", href: "/wiki/licencia-gpl-3/" },
        ],
      },
    ],
  },
  {
    id: "gpl-3-license",
    slug: "licencia-gpl-3",
    category: "legal",
    title: "Licencia GPL-3.0",
    summary:
      "Información sobre la Licencia Pública General GNU v3.0 bajo la que se distribuye el código fuente de bald.dog ARCADE.",
    readTime: "2 min",
    updatedAt: "2026-12-24",
    sections: [
      {
        heading: "GNU General Public License — Versión 3",
        paragraphs: [
          "Copyright (C) 2007 Free Software Foundation, Inc. (https://fsf.org/). Todo el mundo está autorizado a copiar y distribuir copias literales de este documento de licencia, pero no se permite modificarlo.",
          "La Licencia Pública General GNU es una licencia libre y de copyleft para software y otros tipos de obras. Está diseñada para garantizar tu libertad de compartir y cambiar todas las versiones de un programa, asegurando que siga siendo software libre para todos sus usuarios.",
        ],
      },
      {
        heading: "Libertades garantizadas",
        paragraphs: [
          "Cuando hablamos de software libre nos referimos a la libertad, no al precio. La licencia GPL-3.0 garantiza que tienes:",
        ],
        steps: [
          "La libertad de distribuir copias de software libre (y cobrar por ellas si lo deseas).",
          "Acceso al código fuente o la posibilidad de obtenerlo siempre que lo necesites.",
          "La libertad de modificar el software o utilizar partes de él en nuevos programas libres.",
          "La certeza de conocer estos derechos y poder ejercerlos.",
        ],
        note: "Para proteger tus derechos, si distribuyes copias del software o lo modificas, tienes ciertas responsabilidades orientadas a respetar la libertad de los demás (copyleft).",
      },
      {
        heading: "Texto oficial y código fuente",
        paragraphs: [
          "Para consultar los términos y condiciones completos de la licencia GPL-3.0, visita el texto oficial de la Free Software Foundation o audita directamente el código fuente de bald.dog ARCADE en GitHub.",
        ],
        links: [
          {
            label: "Texto completo GPL-3.0 (gnu.org)",
            href: "https://www.gnu.org/licenses/gpl-3.0.txt",
          },
          {
            label: "Repositorios en GitHub",
            href: "https://github.com/balddogarcade/",
          },
          { label: "Términos de Servicio", href: "/wiki/terminos-de-servicio/" },
          { label: "Política de Privacidad", href: "/wiki/politica-de-privacidad/" },
        ],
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
      "WebRTC Rollback Netplay in the browser, RAM-audited 1CC records, and NeoGeo & CPS2 picks.",
  },
  {
    id: "legal",
    label: "Legal & Policies",
    description:
      "Privacy policy, terms of service, preservation notice, and GPL-3.0 license.",
  },
];

export const WIKI_ARTICLES_EN: WikiArticle[] = [
  {
    id: "getting-started",
    slug: "primeros-pasos",
    category: "user-guides",
    title: "Getting Started in Your Browser",
    summary:
      "How to play bald.dog ARCADE instantly on PC, Android, or iOS without installing apps or APKs.",
    readTime: "3 min",
    updatedAt: "2026-12-24",
    sections: [
      {
        heading: "System requirements",
        paragraphs: [
          "bald.dog ARCADE runs 100% in your modern browser using deterministic WebAssembly (FBNeo) and WebRTC for multiplayer sessions.",
        ],
        steps: [
          "Up-to-date browser: Chrome, Edge, Firefox, or Safari (desktop, Android, or iOS).",
          "WebGL2 hardware acceleration enabled (default on modern browsers).",
          "Stable Wi-Fi, Ethernet, or 4G/5G connection for live WebRTC Netplay rooms.",
        ],
      },
      {
        heading: "Play in 3 steps",
        steps: [
          "Browse the catalog and open any classic NeoGeo, CPS2, or arcade title.",
          "Sign in with your account to save 1CC records, replays, and host Netplay rooms.",
          "Click PLAY for solo 1CC runs or Create Netplay Room for 2-4 player sessions.",
        ],
        note: "The native Android app has been retired so all development focuses on the unified web experience.",
      },
    ],
  },
  {
    id: "live-rooms",
    slug: "salas-en-vivo",
    category: "user-guides",
    title: "Joining & Hosting Live Rooms",
    summary:
      "Learn how to create public or private 2-4 player rooms, share a code or QR link, and play multiplayer directly in your browser.",
    readTime: "4 min",
    updatedAt: "2026-12-24",
    sections: [
      {
        heading: "Hosting your own room (2-4 players)",
        paragraphs: [
          "Live rooms let you play co-op or versus directly in the browser via WebRTC (P2P with automatic Cloudflare TURN fallback).",
        ],
        steps: [
          "Open Live Rooms from the top navigation bar or click Create Netplay Room on any game page.",
          "Pick max players (2, 3, or 4), visibility (public or private), and sync mode (Rollback or Delay Lockstep).",
          "Share the link, 6-character code (#XXXXXX), or QR code so friends join straight from their browser.",
        ],
      },
      {
        heading: "Joining an existing room",
        steps: [
          "Browse open rooms on Live Rooms and click Join, or enter the #XXXXXX code at the top.",
          "Take an open slot (P1-P4), coordinate in live room text chat, and click Mark Ready.",
          "Once everyone is ready, the Host clicks Start Match and WebRTC connects automatically.",
        ],
        note: "For the lowest latency in Rollback Netplay, we recommend 5 GHz Wi-Fi or Ethernet.",
        links: [
          { label: "View Live Open Rooms", href: "/rooms/" },
          { label: "Web Netplay & Rollback Guide", href: "/wiki/netplay-web/" },
        ],
      },
    ],
  },
  {
    id: "netplay-web",
    slug: "netplay-web",
    category: "arcade-guides",
    title: "Web Netplay & Rollback Guide (2-4 Players)",
    summary:
      "Everything about bald.dog ARCADE WebRTC Netplay: Rollback vs. Delay Lockstep, network HUD, P2P vs. TURN, and troubleshooting.",
    readTime: "5 min",
    updatedAt: "2026-12-24",
    sections: [
      {
        heading: "Rollback vs. Delay Lockstep",
        paragraphs: [
          "bald.dog ARCADE supports two deterministic sync modes over WebRTC data channels:",
        ],
        steps: [
          "Rollback: predicts remote inputs and re-simulates rapidly when late packets arrive. Best for 30-150 ms ping.",
          "Delay Lockstep: waits for confirmed inputs from all players with a small fixed delay. Recommended for heavy ROMs or older mobile devices.",
        ],
      },
      {
        heading: "Reading the in-game HUD",
        steps: [
          "Ping (ms): green (≤60 ms), yellow (61-120 ms), red (>120 ms).",
          "P2P / TURN: P2P means direct peer connection; TURN means automatic encrypted Cloudflare relay to traverse firewalls or symmetric NAT.",
          "D# / RB#: D shows configured input delay frames; RB tracks rollback corrections applied.",
        ],
      },
      {
        heading: "Netplay Matches & 1CC Records",
        paragraphs: [
          "Multiplayer matches are logged in your activity history and global stats, while 1CC leaderboard records remain solo-only for exact replay verification.",
        ],
        note: "Minimizing the tab on mobile may pause WebRTC; the room temporarily notifies other players.",
        links: [
          { label: "Browse Live Rooms", href: "/rooms/" },
          { label: "Controls & Gamepads", href: "/wiki/controles-y-mandos/" },
        ],
      },
    ],
    faq: [
      {
        question: "Do I need to forward router ports?",
        answer:
          "No. bald.dog ARCADE negotiates P2P automatically via WebRTC and seamlessly falls back to Cloudflare TURN when blocked by firewalls or symmetric NAT.",
      },
      {
        question: "Is voice chat included?",
        answer:
          "Not at this time. The lobby includes real-time text chat to keep Netplay stability and latency as tight as possible.",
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
          "Open bald.dog ARCADE in your browser (desktop or mobile) and select the game from the built-in catalog.",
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
  {
    id: "privacy-policy",
    slug: "politica-de-privacidad",
    category: "legal",
    title: "Privacy Policy",
    summary:
      "Privacy policy and local-first commitment for bald.dog ARCADE. Last updated: December 2026 • Web/PWA platform: bald.dog.",
    readTime: "3 min",
    updatedAt: "2026-12-24",
    sections: [
      {
        heading: "1. Zero Telemetry Commitment",
        paragraphs: [
          "bald.dog ARCADE is built under a strict offline-first philosophy. We do not collect, sell, store, or transmit personally identifiable data, advertising IDs (GAID), or usage profiles to any corporate server or analytics broker.",
        ],
      },
      {
        heading: "2. Local Device Storage",
        paragraphs: [
          "All game images (ROMs), save states, local score logs, and controller configurations stay exclusively inside your browser's isolated storage (IndexedDB / Cache API / localStorage). You have full control to back up or delete this data at any time from your profile.",
        ],
      },
      {
        heading: "3. Network Connections & Multiplayer (Netplay)",
        paragraphs: [
          "Internet access in the app is strictly limited to:",
        ],
        steps: [
          "Optional download of arcade ROM files from the decentralized IPFS network (Pinata Gateway) with local integrity verification (SHA-256/CRC32).",
          "Peer-to-peer (P2P) connections between player devices when creating or joining co-op multiplayer rooms. Gameplay sessions are neither recorded nor monitored.",
          "Voluntary submission of certified 1CC records to the global Supabase leaderboard when the user chooses to share their score.",
        ],
      },
      {
        heading: "4. Operating System Permissions",
        paragraphs: [
          "The app only requests permissions strictly required to function (local storage access to load games and Bluetooth for physical controllers). We never request access to contacts, camera, microphone, or geolocation.",
        ],
      },
      {
        heading: "5. Contact & Source Code Audit",
        paragraphs: [
          "For any questions about our privacy architecture or source code, you can audit the open-source repository on GitHub.",
        ],
        links: [
          {
            label: "github.com/balddogarcade/Balddog-Main-Webpage",
            href: "https://github.com/balddogarcade/Balddog-Main-Webpage",
          },
          { label: "Terms of Service", href: "/wiki/terminos-de-servicio/" },
          { label: "GPL-3.0 License", href: "/wiki/licencia-gpl-3/" },
        ],
      },
    ],
  },
  {
    id: "terms-of-service",
    slug: "terminos-de-servicio",
    category: "legal",
    title: "Terms of Service & Legal Notice",
    summary:
      "Terms of use and arcade preservation legal notice for bald.dog ARCADE. Version 1.0 • November 2026.",
    readTime: "3 min",
    updatedAt: "2026-12-24",
    sections: [
      {
        heading: "1. Nature and Purpose of the Software",
        paragraphs: [
          "bald.dog ARCADE is an open-source emulation frontend developed for historical research, cultural preservation of arcade software, and compatibility with independent / homebrew games created for classic platforms (such as SNK NeoGeo and Capcom CPS1/2).",
        ],
      },
      {
        heading: "2. Intellectual Property and ROMs",
        paragraphs: [
          "bald.dog ARCADE does NOT host or distribute copyrighted commercial software without authorization. All trademarks, system names, and intellectual properties belong to their respective manufacturers (SNK, Capcom, etc.). It is the user's sole responsibility to hold legitimate backup copies of any games they run in the emulator in accordance with applicable local laws.",
        ],
      },
      {
        heading: "3. Open-Source Licensing",
        paragraphs: [
          "The frontend source code and native modules are distributed under the GNU General Public License (GPL-3.0). You have the right to inspect, compile, modify, and fork the source code in accordance with the terms of that license.",
        ],
      },
      {
        heading: "4. Disclaimer of Warranties",
        paragraphs: [
          'The software is provided "AS IS", without express or implied warranties of uninterrupted operation across all existing browsers or devices. The bald.dog ARCADE team is not liable for damages or data loss resulting from improper use of the software.',
        ],
        links: [
          { label: "Privacy Policy", href: "/wiki/politica-de-privacidad/" },
          { label: "GPL-3.0 License", href: "/wiki/licencia-gpl-3/" },
        ],
      },
    ],
  },
  {
    id: "gpl-3-license",
    slug: "licencia-gpl-3",
    category: "legal",
    title: "GPL-3.0 License",
    summary:
      "Overview of the GNU General Public License v3.0 under which the bald.dog ARCADE source code is distributed.",
    readTime: "2 min",
    updatedAt: "2026-12-24",
    sections: [
      {
        heading: "GNU General Public License — Version 3",
        paragraphs: [
          "Copyright (C) 2007 Free Software Foundation, Inc. (https://fsf.org/). Everyone is permitted to copy and distribute verbatim copies of this license document, but changing it is not allowed.",
          "The GNU General Public License is a free, copyleft license for software and other kinds of works. It is intended to guarantee your freedom to share and change all versions of a program—to make sure it remains free software for all its users.",
        ],
      },
      {
        heading: "Guaranteed freedoms",
        paragraphs: [
          "When we speak of free software, we are referring to freedom, not price. Our General Public License is designed to make sure that you have:",
        ],
        steps: [
          "The freedom to distribute copies of free software (and charge for them if you wish).",
          "Source code availability so you receive it or can get it whenever you want it.",
          "The freedom to change the software or use pieces of it in new free programs.",
          "The certainty that you know you can do these things.",
        ],
        note: "To protect your rights, if you distribute copies of the software or modify it, you have certain responsibilities to respect the freedom of others (copyleft).",
      },
      {
        heading: "Official text and source code",
        paragraphs: [
          "For the full terms and conditions of the GPL-3.0 license, read the official Free Software Foundation text or audit the bald.dog ARCADE source code directly on GitHub.",
        ],
        links: [
          {
            label: "Full GPL-3.0 text (gnu.org)",
            href: "https://www.gnu.org/licenses/gpl-3.0.txt",
          },
          {
            label: "GitHub repositories",
            href: "https://github.com/balddogarcade/",
          },
          { label: "Terms of Service", href: "/wiki/terminos-de-servicio/" },
          { label: "Privacy Policy", href: "/wiki/politica-de-privacidad/" },
        ],
      },
    ],
  },
];
