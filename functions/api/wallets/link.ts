import { verifyMessage } from "viem";
import {
  jsonResponse,
  type PagesContext,
  type PagesEnv,
} from "../../_lib/env";
import { getSupabaseUserFromRequest } from "../../_lib/supabase-rest";
import {
  isValidWalletAddress,
  normalizeWalletAddress,
  type LinkableChainFamily,
} from "../../../src/lib/donations/address-validation";

function getAdminConfig(env: PagesEnv): { url: string; key: string } | null {
  const url = (env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
  const key = env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !key) return null;
  return { url, key };
}

function getAdminHeaders(key: string): Record<string, string> {
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
}

const VALID_FAMILIES = new Set<LinkableChainFamily>([
  "evm",
  "bitcoin",
  "solana",
  "tron",
  "xrp",
  "stellar",
  "polkadot",
  "algorand",
]);

export function buildWalletLinkMessage(userId: string, address: string): string {
  return `Vinculo esta billetera (${address.toLowerCase()}) a mi cuenta bald.dog ARCADE (${userId}) para recibir la insignia Supporter.`;
}

export async function onRequestPost(
  context: PagesContext<PagesEnv>
): Promise<Response> {
  const { request, env } = context;
  const user = await getSupabaseUserFromRequest(request, env);
  if (!user) {
    return jsonResponse({ error: "No autenticado" }, 401);
  }

  let body: {
    chainFamily?: string;
    address?: string;
    signature?: string;
    message?: string;
    label?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonResponse({ error: "JSON inválido" }, 400);
  }

  const family = (body.chainFamily ?? "").trim().toLowerCase() as LinkableChainFamily;
  const rawAddress = (body.address ?? "").trim();
  const label = body.label ? body.label.trim().slice(0, 48) : null;

  if (!VALID_FAMILIES.has(family)) {
    return jsonResponse({ error: "Familia de red no soportada" }, 400);
  }
  if (!isValidWalletAddress(family, rawAddress)) {
    return jsonResponse({ error: "Formato de dirección inválido" }, 400);
  }

  const normalized = normalizeWalletAddress(family, rawAddress);
  let verifiedSignature = false;

  if (family === "evm") {
    if (body.signature) {
      const expectedMsg = body.message || buildWalletLinkMessage(user.id, normalized);
      try {
        const ok = await verifyMessage({
          address: normalized as `0x${string}`,
          message: expectedMsg,
          signature: body.signature as `0x${string}`,
        });
        if (!ok) {
          return jsonResponse({ error: "Firma criptográfica inválida" }, 400);
        }
        verifiedSignature = true;
      } catch {
        return jsonResponse({ error: "No se pudo verificar la firma" }, 400);
      }
    } else {
      return jsonResponse(
        { error: "Se requiere firma criptográfica para vincular una billetera EVM" },
        400
      );
    }
  }

  const cfg = getAdminConfig(env);
  if (!cfg) {
    return jsonResponse({ error: "Configuración de Supabase faltante" }, 500);
  }
  const headers = getAdminHeaders(cfg.key);

  // Check if wallet is already linked to another account
  const existingRes = await fetch(
    `${cfg.url}/rest/v1/user_wallets?chain_family=eq.${encodeURIComponent(family)}&address_normalized=eq.${encodeURIComponent(normalized)}&select=id,user_id`,
    { headers }
  );
  if (existingRes.ok) {
    const existing = (await existingRes.json()) as Array<{ id: string; user_id: string }>;
    if (existing[0] && existing[0].user_id !== user.id) {
      return jsonResponse(
        { error: "Esta dirección ya está vinculada a otra cuenta" },
        409
      );
    }
  }

  const upsertRes = await fetch(
    `${cfg.url}/rest/v1/user_wallets?on_conflict=chain_family,address_normalized`,
    {
      method: "POST",
      headers: {
        ...headers,
        Prefer: "resolution=merge-duplicates,return=representation",
      },
      body: JSON.stringify({
        user_id: user.id,
        chain_family: family,
        address: family === "evm" ? normalized : rawAddress,
        address_normalized: normalized,
        verified_signature: verifiedSignature,
        label,
        updated_at: new Date().toISOString(),
      }),
    }
  );

  if (!upsertRes.ok) {
    const text = await upsertRes.text().catch(() => "");
    return jsonResponse({ error: `Error al guardar billetera: ${text.slice(0, 160)}` }, 500);
  }

  if (family === "evm" && verifiedSignature) {
    await fetch(
      `${cfg.url}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&wallet_address=is.null`,
      {
        method: "PATCH",
        headers: { ...headers, Prefer: "return=minimal" },
        body: JSON.stringify({ wallet_address: normalized }),
      }
    ).catch(() => {});
  }

  const saved = (await upsertRes.json()) as unknown[];
  return jsonResponse({ ok: true, wallet: saved[0] ?? null });
}

export async function onRequestDelete(
  context: PagesContext<PagesEnv>
): Promise<Response> {
  const { request, env } = context;
  const user = await getSupabaseUserFromRequest(request, env);
  if (!user) {
    return jsonResponse({ error: "No autenticado" }, 401);
  }
  const url = new URL(request.url);
  const id = url.searchParams.get("id")?.trim();
  if (!id) {
    return jsonResponse({ error: "Falta parámetro id" }, 400);
  }

  const cfg = getAdminConfig(env);
  if (!cfg) {
    return jsonResponse({ error: "Configuración de Supabase faltante" }, 500);
  }

  const delRes = await fetch(
    `${cfg.url}/rest/v1/user_wallets?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(user.id)}`,
    {
      method: "DELETE",
      headers: getAdminHeaders(cfg.key),
    }
  );

  if (!delRes.ok) {
    return jsonResponse({ error: "No se pudo desvincular la billetera" }, 500);
  }
  return jsonResponse({ ok: true });
}
