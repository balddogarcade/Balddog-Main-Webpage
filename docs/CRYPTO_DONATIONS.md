# Donaciones Cripto Directas Multi-Chain y Supporter Vitalicio (`👑`)

Documentación técnica oficial del sistema de donaciones cripto de **bald.dog ARCADE**. El antiguo sistema de suscripciones mensuales con **Flow Chile** fue purgado completamente (código, secretos, cron y tablas SQL).

---

## 1. Modelo Actual

- **Sin contratos inteligentes desplegados**, sin monto mínimo y sin fecha de expiración.
- Quien done hacia una dirección oficial y tenga su dirección remitente vinculada en `public.user_wallets` (o `public.profiles.wallet_address`) recibe la insignia visual **`👑 Supporter` de por vida** (`is_supporter = TRUE`).
- **No es necesario conectar billetera para donar:** la conexión solo es necesaria para recibir el reconocimiento `👑`.
- Cada nueva donación detectada dispara un correo de notificación a **`bald.dog.arcade@gmail.com`** vía Resend (y un correo de agradecimiento al donante si tiene email registrado).

---

## 2. Direcciones Oficiales (18 Redes)

| Red | Familia | Dirección | Activos Monitoreados |
| :--- | :--- | :--- | :--- |
| Ethereum, OP Mainnet, Base, Polygon, BSC, Robinhood Chain, Avalanche, Arbitrum One, Gnosis Chain, Ronin | EVM (10) | `0xC9939bd7eB890803Ac67C5787ae17689B7076506` | Nativo (`ETH`/`POL`/`BNB`/`AVAX`/`XDAI`/`RON`) + `USDT`, `USDC`, `WETH` |
| Bitcoin | UTXO | `bc1qlj9m0xdg5zmdgcmuczcfv85rksppnpswkefzf7` | `BTC` |
| Solana | SVM | `HxxQWar31uZ4HzSJFz2wJgbdsJS8N8y9Wgv7NDURG4Q` | `SOL` + SPL `USDC`, `USDT`, `WETH` |
| TRON (TRX) | TVM | `TLiHy6ZvXJQYsvKJeTsTqxma9yXMEDoAmU` | `TRX` + TRC-20 `USDT`, `USDC` |
| XRP Ledger | XRPL | `r96zKWyML9EgDuyFsD1QXMmrMgmBcYHzPx` | `XRP` |
| Monero | Privacy | `48iVXKp9h42eaAFzrQpRKAZrP1FY9TrYtJJk5zQYERuShNiRCKbUuQFGyqva8jyiSrarSYzneXEbXUke2vbhChsa7fTqRDc` | `XMR` *(100% anónimo, no auditable)* |
| Stellar | Stellar | `GBEHIORFZK2OJAEMRGM6JVH25YUFW4NVWWWG5PBMPEYF6C777B7TVAYD` | `XLM` + `USDC` |
| Polkadot | Substrate | `12mZAsMnfrzbCwMdQzBK7VU1EwhEMY2kJR613Fqs1oA9YVXH` | `DOT` |
| Algorand | Algorand | `OOA6UDCBI43STNSC5S6AGYF4SCTYSVCLWWR2WEWVW35EERYAWRPJX7DH2E` | `ALGO` + ASA `USDC`, `USDT` |

---

## 3. Watcher Periódico (GitHub Actions)

- **Workflow:** `.github/workflows/donations-watcher.yml` (cron `*/15 * * * *` + `workflow_dispatch`).
- **Script:** `scripts/donations-watcher/index.ts`.
- **Cursores:** `public.donation_watcher_state` (en la primera corrida se ancla en el bloque/tx actual para no alertar sobre historia previa).
- **RPC idempotente:** `public.record_crypto_donation(...)`.
- **Secrets requeridos:** `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`.
- **Secrets opcionales:** `TRONGRID_API_KEY`, `SOLANA_RPC_URL`, `SUBSCAN_API_KEY`.

---

## 4. Web3 Auth (SIWE) y Vinculación de Wallets

- **Supabase Auth:** `external_web3_ethereum_enabled = true` (migración `085_web3_auth_handle_new_user.sql`).
- **Login Web:** Botón **"Continuar con Billetera (SIWE)"** en `src/components/auth/auth-modal.tsx`.
- **Endpoint de vinculación:** `functions/api/wallets/link.ts` (`POST` verifica firma `viem` para EVM o formato de dirección para non-EVM; `DELETE` desvincula sin revocar la corona `👑`).
- **Aislamiento de bundle (`v0.8.0`):** `Web3Provider` (`wagmi`/`viem`/`@tanstack/react-query`) vive exclusivamente dentro de `SupporterTab` (cargado con `next/dynamic(..., { ssr: false })`) y `CryptoNetworkIcon` se carga diferido en `Philosophy` para no penalizar el bundle inicial del resto del sitio.
