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
