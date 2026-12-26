---
id: "clans"
slug: "clans"
category: "user-guides"
order: 13
title: "Clanes Mecha (Voxel-Bot)"
summary: "Cómo fundar tu clan de hasta 50 miembros, personalizar el robot mascota y subir el chasis de MK-I a MK-V."
readTime: "4 min"
updatedAt: "2026-12-26"
icon: "robot-golem"
---

## Tu Robot Mascota (`voxel-bot`)

Cada clan en **bald.dog ARCADE** es un escuadrón representado por un **Mecha Voxel-Bot** único. El líder y los oficiales pueden cambiar su apariencia y nombre en cualquier momento **gratis**.

## Evolución del Chasis

El Mecha sube de clase automáticamente con el **poder acumulado** que generan sus miembros *mientras forman parte del clan*:

| Clase | Nombre | Poder acumulado |
| --- | --- | --- |
| `MK-I` | Prototipo | `0` |
| `MK-II` | Callejero | `5.000` |
| `MK-III` | Overclock | `20.000` |
| `MK-IV` | Titán | `50.000` |
| `MK-V` | Mecha Supremo | `150.000+` |

## Reglas Clave

- Máximo **50 miembros** por clan y 1 clan por jugador.
- **`[TAG]` único** de `2–4` caracteres alfanuméricos en mayúsculas (mostrado en rankings, replays, pulso y perfil).
- **Búsqueda y filtros:** En `/clans/` puedes buscar por nombre, `[TAG]` o nombre del Mecha y filtrar por política de ingreso (*Todos*, *Abiertos*, *Por aprobación*).
- **Política de ingreso configurable:** *Abierto* (cualquiera entra) o *Por aprobación* (requiere solicitud revisada por líder/oficiales), visible como insignia en la cabecera del clan. Al aprobar o rechazar una solicitud, el solicitante recibe una **notificación interna** en la campana del Navbar.
- **Límite estricto de 50 miembros:** Garantizado de forma atómica en base de datos.
- **Disolución de clanes vacíos (`1/50`):** Si eres el único miembro de tu clan, puedes disolverlo en 2 clics desde la ficha del clan.
- **Editor libre del Robot Voxel-Bot:** En *Ajustes del clan* puedes escribir una semilla personalizada o generar una aleatoria con **vista previa en vivo** antes de guardar.
- **Roles y contribución:** Líder, Oficiales (promovibles/degradables desde la ficha del clan) y Miembros, ordenados por su **poder aportado (`+PWR`)**.
- Fundar un clan quema **`100 AP`**; cambiar nombre o `[TAG]` quema **`75 AP`**.
- Jugar o registrar actividad semanal mantiene activa la **actividad del líder**; si permanece **30 días sin actividad**, el liderazgo pasa automáticamente al oficial o miembro activo más antiguo.
- Desde la ficha del clan puedes descargar la **Tarjeta Mecha en PNG**.
