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
    title: "Rol Supporter (👑)",
    summary:
      "Conoce qué significa la corona 👑 junto a los nombres de usuario, cómo ayuda a sostener bald.dog ARCADE y cómo activar tu membresía.",
    readTime: "2 min",
    updatedAt: "2026-12-02",
    sections: [
      {
        heading: "¿Qué es ser Supporter en bald.dog ARCADE?",
        paragraphs: [
          "Los Supporters son miembros de la comunidad que deciden aportar económicamente para cubrir los costos de servidores, almacenamiento de replays, distribución y desarrollo continuo de bald.dog ARCADE.",
          "Como agradecimiento, su nombre de usuario luce la insignia visual de corona 👑 en perfiles, rankings, repeticiones y en la barra de navegación.",
        ],
        note: "Ser Supporter no otorga ventajas jugables, puntos extra ni prioridad en rankings 1CC: es un reconocimiento puramente visual y comunitario.",
      },
      {
        heading: "¿Cómo funciona la membresía?",
        paragraphs: [
          "El aporte funciona mediante abonos mensuales acumulables de $5.000 CLP / mes (30 días) procesados de forma segura con Flow Chile.",
          "No existen cobros automáticos sorpresa: tú eliges cuántos meses abonar (de 1 a 24 meses) y, si ya tienes una membresía activa, los nuevos días se suman a tu tiempo restante.",
        ],
      },
      {
        heading: "Cómo activar o extender tu membresía",
        steps: [
          "Inicia sesión con tu cuenta de bald.dog ARCADE.",
          "Abre tu perfil y dirígete a la pestaña Suscripción (Supporter).",
          "Elige la cantidad de meses que deseas abonar y completa el pago en Flow Chile.",
          "Tu corona 👑 se activará automáticamente en toda la plataforma apenas se confirme el abono.",
        ],
        cta: {
          label: "Ir a mi Suscripción Supporter",
          href: "/profile?tab=supporter",
        },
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

export function getWikiArticleBySlug(slug: string | null | undefined): WikiArticle | undefined {
  const normalized = slug?.trim().toLowerCase();
  if (!normalized) return undefined;
  return WIKI_ARTICLES.find(
    (article) =>
      article.slug.toLowerCase() === normalized ||
      article.id.toLowerCase() === normalized
  );
}

export function resolveWikiArticleId(param: string | null | undefined): string {
  const match = getWikiArticleBySlug(param);
  if (match) return match.id;
  return WIKI_ARTICLES[0]?.id ?? "";
}
