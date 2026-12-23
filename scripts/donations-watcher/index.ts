import { WATCHABLE_NETWORKS, type DonationNetwork } from "../../src/lib/donations/networks.ts";
import { watchEvmNetwork } from "./evm.ts";
import { watchBitcoinNetwork } from "./bitcoin.ts";
import { watchSolanaNetwork } from "./solana.ts";
import { watchTronNetwork } from "./tron.ts";
import {
  watchAlgorandNetwork,
  watchPolkadotNetwork,
  watchStellarNetwork,
  watchXrpNetwork,
} from "./non-evm.ts";
import {
  getWatcherState,
  markDonationNotified,
  recordCryptoDonation,
  upsertWatcherState,
  type SupabaseWatcherConfig,
} from "./supabase.ts";
import { notifyAdminNewDonation, notifyDonorThankYou } from "./notify.ts";
import type { NetworkWatchResult, WatcherStateRow } from "./types.ts";

function runAdapter(net: DonationNetwork, state: WatcherStateRow | null): Promise<NetworkWatchResult> {
  switch (net.chainFamily) {
    case "evm":
      return watchEvmNetwork(net, state);
    case "bitcoin":
      return watchBitcoinNetwork(net, state);
    case "solana":
      return watchSolanaNetwork(net, state);
    case "tron":
      return watchTronNetwork(net, state);
    case "xrp":
      return watchXrpNetwork(net, state);
    case "stellar":
      return watchStellarNetwork(net, state);
    case "polkadot":
      return watchPolkadotNetwork(net, state);
    case "algorand":
      return watchAlgorandNetwork(net, state);
    default:
      throw new Error(`Unsupported chainFamily: ${net.chainFamily}`);
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const networkFilter = args.find((a) => a.startsWith("--network="))?.split("=")[1] ?? null;

  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

  const dbCfg: SupabaseWatcherConfig | null =
    supabaseUrl && serviceRoleKey ? { url: supabaseUrl.replace(/\/$/, ""), serviceRoleKey } : null;

  if (!dryRun && !dbCfg) {
    console.error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY (use --dry-run to test without DB)");
    process.exit(1);
  }

  const notifyCfg = {
    resendApiKey: process.env.RESEND_API_KEY,
    emailFrom: process.env.EMAIL_FROM || "noreply@bald.dog",
    adminEmail: process.env.DONATION_ADMIN_EMAIL || "bald.dog.arcade@gmail.com",
  };

  const targets = networkFilter
    ? WATCHABLE_NETWORKS.filter((n) => n.id === networkFilter)
    : WATCHABLE_NETWORKS;

  console.log(`[watcher] Starting scan for ${targets.length} networks (dryRun=${dryRun})`);

  let okCount = 0;
  let failCount = 0;
  let newDonationsCount = 0;

  for (const net of targets) {
    try {
      const state = dbCfg ? await getWatcherState(dbCfg, net.id) : null;
      const result = await runAdapter(net, state);
      okCount += 1;
      console.log(
        `[watcher:${net.id}] OK | donations=${result.donations.length} | cursor=${result.nextCursor ?? "-"} | block=${result.nextBlockNumber ?? "-"}`
      );

      if (!dryRun && dbCfg) {
        for (const d of result.donations) {
          const rec = await recordCryptoDonation(dbCfg, d);
          if (rec.inserted) {
            newDonationsCount += 1;
            const adminOk = await notifyAdminNewDonation(notifyCfg, d, rec);
            if (adminOk) {
              await markDonationNotified(dbCfg, rec.donation_id, "admin_notified");
            }
            if (rec.matched_email) {
              const donorOk = await notifyDonorThankYou(notifyCfg, d, rec);
              if (donorOk) {
                await markDonationNotified(dbCfg, rec.donation_id, "donor_notified");
              }
            }
          }
        }
        await upsertWatcherState(dbCfg, {
          network: net.id,
          last_cursor: result.nextCursor,
          last_block_number: result.nextBlockNumber,
          success: true,
        });
      }
    } catch (err) {
      failCount += 1;
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[watcher:${net.id}] ERROR: ${msg}`);
      if (!dryRun && dbCfg) {
        await upsertWatcherState(dbCfg, {
          network: net.id,
          last_error: msg,
          success: false,
        }).catch(() => {});
      }
    }
  }

  console.log(
    `[watcher] Done | ok=${okCount} | failed=${failCount} | new_donations=${newDonationsCount}`
  );
}

void main();
