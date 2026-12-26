---
id: "privacy-policy"
slug: "politica-de-privacidad"
category: "legal"
order: 10
title: "Política de Privacidad"
summary: "Política de privacidad y compromiso local-first de bald.dog ARCADE. Última actualización: Diciembre 2026 • Plataforma Web/PWA: bald.dog."
readTime: "3 min"
updatedAt: "2026-12-24"
icon: "checked-shield"
---

## 1. Compromiso de Cero Telemetría

bald.dog ARCADE está diseñado bajo una estricta filosofía offline-first. No recopilamos, no vendemos, no almacenamos ni transmitimos datos personales identificables, identificadores publicitarios (GAID) ni perfiles de uso a ningún servidor corporativo ni a intermediarios de analítica.

## 2. Almacenamiento Local en tu Dispositivo

Todas las imágenes de juegos (ROMs), archivos de guardado (save states), registros de puntajes locales y configuraciones de controles permanecen exclusivamente dentro del almacenamiento aislado de tu propio navegador (IndexedDB / Cache API / localStorage). Tienes control total para respaldar o eliminar estos datos en cualquier momento desde tu perfil.

## 3. Conexiones de Red y Multijugador (Netplay)

El acceso a internet en la aplicación se limita exclusivamente a:

1. Descarga opcional de archivos ROM arcade desde la red descentralizada IPFS (Pinata Gateway) con verificación local de integridad (SHA-256/CRC32).
2. Conexión punto a punto (P2P) entre dispositivos de jugadores al crear o ingresar a salas cooperativas multijugador. No se graban ni se monitorean las sesiones de juego.
3. Envío voluntario de récords 1CC certificados al leaderboard global de Supabase cuando el usuario decide compartir su puntuación.

## 4. Permisos del Sistema Operativo

La aplicación solo solicita los permisos estrictamente necesarios para su funcionamiento (acceso a almacenamiento local para cargar partidas y Bluetooth para mandos físicos). Nunca se solicita acceso a contactos, cámara, micrófono ni geolocalización.

## 5. Contacto y Auditoría de Código

Para cualquier inquietud sobre la arquitectura de privacidad o el código fuente, puedes auditar el repositorio abierto en GitHub.

- [github.com/balddogarcade/Balddog-Main-Webpage](https://github.com/balddogarcade/Balddog-Main-Webpage)
- [Términos de Servicio](/wiki/terminos-de-servicio/)
- [Licencia GPL-3.0](/wiki/licencia-gpl-3/)
