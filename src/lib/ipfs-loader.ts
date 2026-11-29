import type { LatestReplayItem } from "@/lib/arcade-stats";
import { trackRomDownload } from "@/lib/analytics";
import { addBreadcrumb, recordNonFatal } from "@/lib/diagnostics";
import {
  buildRomCacheKey,
  selectLruEvictionKeys,
  verifyAssetIntegrity,
  type IntegrityExpectation,
  type LruCacheEntryMeta,
} from "@/lib/ipfs-utils";
import { measureAsync } from "@/lib/performance";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { PublicGame } from "@/types/game";

export const IPFS_GATEWAYS = [
  "https://gateway.pinata.cloud/ipfs/",
  "https://ipfs.io/ipfs/",
  "https://dweb.link/ipfs/",
] as const;

const GATEWAY_TIMEOUT_MS = 15_000;

export interface DownloadedAsset {
  filename: string;
  cid: string;
  data: Uint8Array;
  fromCache: boolean;
}

export interface IpfsDownloadProgress {
  currentFile: string;
  fileIndex: number;
  totalFiles: number;
  loadedBytes: number;
  totalBytes: number;
  percent: number;
  gateway: string;
  fromCache: boolean;
}

interface StoredRomEntry {
  data: Uint8Array;
  sizeBytes: number;
  lastAccessedAt: number;
  filename: string;
  cid: string;
}

const DB_NAME = "balddog-roms-cache";
const STORE_NAME = "roms";
const DB_VERSION = 1;

function openCacheDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function normalizeEntry(raw: unknown): StoredRomEntry | null {
  if (raw instanceof Uint8Array) {
    return {
      data: raw,
      sizeBytes: raw.byteLength,
      lastAccessedAt: 0,
      filename: "unknown.zip",
      cid: "",
    };
  }
  if (
    raw &&
    typeof raw === "object" &&
    "data" in raw &&
    (raw as StoredRomEntry).data instanceof Uint8Array
  ) {
    return raw as StoredRomEntry;
  }
  return null;
}

async function getCachedAsset(key: string): Promise<Uint8Array | null> {
  try {
    const db = await openCacheDb();
    const entry = await new Promise<StoredRomEntry | null>((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(normalizeEntry(req.result));
      req.onerror = () => resolve(null);
    });
    if (!entry) return null;

    // Touch lastAccessedAt for LRU
    void new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(
        { ...entry, lastAccessedAt: Date.now() },
        key
      );
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });

    return entry.data;
  } catch {
    return null;
  }
}

async function deleteCachedAsset(key: string): Promise<void> {
  try {
    const db = await openCacheDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

async function listCacheMetadata(db: IDBDatabase): Promise<LruCacheEntryMeta[]> {
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const items: LruCacheEntryMeta[] = [];
    const req = store.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) {
        resolve(items);
        return;
      }
      const entry = normalizeEntry(cursor.value);
      if (entry) {
        items.push({
          key: String(cursor.key),
          sizeBytes: entry.sizeBytes,
          lastAccessedAt: entry.lastAccessedAt,
        });
      }
      cursor.continue();
    };
    req.onerror = () => resolve(items);
  });
}

async function putCachedAsset(
  key: string,
  filename: string,
  cid: string,
  data: Uint8Array
): Promise<void> {
  try {
    const db = await openCacheDb();
    const record: StoredRomEntry = {
      data,
      sizeBytes: data.byteLength,
      lastAccessedAt: Date.now(),
      filename,
      cid,
    };

    const tryPut = () =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put(record, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });

    try {
      await tryPut();
    } catch (err) {
      if (err instanceof DOMException && err.name === "QuotaExceededError") {
        addBreadcrumb("ipfs_cache", "quota_exceeded_lru_evict");
        const meta = await listCacheMetadata(db);
        const toEvict = selectLruEvictionKeys(meta, data.byteLength * 1.2, key);
        for (const evictKey of toEvict) {
          await deleteCachedAsset(evictKey);
        }
        if (toEvict.length > 0) {
          await tryPut();
        }
      }
    }
  } catch {
    // Ignore errors in private/incognito browsing
  }
}

/**
 * Returns total cached ROM bytes and entry count in IndexedDB.
 */
export async function getRomCacheUsage(): Promise<{
  totalBytes: number;
  count: number;
}> {
  if (typeof indexedDB === "undefined") {
    return { totalBytes: 0, count: 0 };
  }
  try {
    const db = await openCacheDb();
    const meta = await listCacheMetadata(db);
    const totalBytes = meta.reduce((acc, item) => acc + item.sizeBytes, 0);
    return { totalBytes, count: meta.length };
  } catch {
    return { totalBytes: 0, count: 0 };
  }
}

/**
 * Clears all cached ROMs from IndexedDB and returns bytes freed.
 */
export async function clearRomCache(): Promise<number> {
  if (typeof indexedDB === "undefined") return 0;
  try {
    const { totalBytes } = await getRomCacheUsage();
    const db = await openCacheDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    return totalBytes;
  } catch {
    return 0;
  }
}

async function fetchWithTimeout(
  url: string,
  timeoutMs: number,
  outerSignal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error("Gateway timeout")), timeoutMs);
  const onOuterAbort = () => controller.abort(outerSignal?.reason);
  outerSignal?.addEventListener("abort", onOuterAbort, { once: true });

  try {
    return await fetch(url, { signal: controller.signal, mode: "cors" });
  } finally {
    clearTimeout(timer);
    outerSignal?.removeEventListener("abort", onOuterAbort);
  }
}

async function downloadSingleAsset(
  filename: string,
  cid: string,
  expected: IntegrityExpectation,
  fileIndex: number,
  totalFiles: number,
  onProgress: (p: IpfsDownloadProgress) => void,
  signal?: AbortSignal
): Promise<DownloadedAsset> {
  const cacheKey = buildRomCacheKey(filename, expected.sha256, cid);
  const cached = await getCachedAsset(cacheKey);
  if (cached && cached.byteLength > 0) {
    const check = await verifyAssetIntegrity(cached, expected);
    if (check.ok) {
      onProgress({
        currentFile: filename,
        fileIndex,
        totalFiles,
        loadedBytes: cached.byteLength,
        totalBytes: cached.byteLength,
        percent: 100,
        gateway: "Caché local (IndexedDB)",
        fromCache: true,
      });
      return { filename, cid, data: cached, fromCache: true };
    }
    addBreadcrumb("ipfs_cache", `corrupt_cache_purged_${filename}`);
    await deleteCachedAsset(cacheKey);
  }

  let lastError: Error | null = null;

  for (const gateway of IPFS_GATEWAYS) {
    if (signal?.aborted) {
      throw new DOMException("Descarga cancelada", "AbortError");
    }
    const url = `${gateway}${cid}`;
    try {
      const response = await fetchWithTimeout(url, GATEWAY_TIMEOUT_MS, signal);
      if (!response.ok || !response.body) {
        lastError = new Error(`HTTP ${response.status} en ${gateway}`);
        continue;
      }

      const contentLengthHeader = response.headers.get("Content-Length");
      const totalBytes =
        contentLengthHeader && Number(contentLengthHeader) > 0
          ? Number(contentLengthHeader)
          : Math.max(expected.sizeBytes ?? 0, 1);

      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let loadedBytes = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          loadedBytes += value.byteLength;
          const percent = Math.min(99, Math.round((loadedBytes / totalBytes) * 100));
          onProgress({
            currentFile: filename,
            fileIndex,
            totalFiles,
            loadedBytes,
            totalBytes,
            percent,
            gateway: new URL(gateway).hostname,
            fromCache: false,
          });
        }
      }

      const combined = new Uint8Array(loadedBytes);
      let offset = 0;
      for (const chunk of chunks) {
        combined.set(chunk, offset);
        offset += chunk.byteLength;
      }

      const integrity = await verifyAssetIntegrity(combined, expected);
      if (!integrity.ok) {
        lastError = new Error(integrity.reason ?? "Integridad de ROM inválida");
        continue;
      }

      onProgress({
        currentFile: filename,
        fileIndex,
        totalFiles,
        loadedBytes,
        totalBytes: loadedBytes,
        percent: 100,
        gateway: new URL(gateway).hostname,
        fromCache: false,
      });

      await putCachedAsset(cacheKey, filename, cid, combined);
      return { filename, cid, data: combined, fromCache: false };
    } catch (err) {
      if (signal?.aborted) {
        throw new DOMException("Descarga cancelada", "AbortError");
      }
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw (
    lastError ??
    new Error(`No se pudo descargar ${filename} desde ningún gateway IPFS.`)
  );
}

/**
 * Descarga y verifica una ROM autocontenida para Single-Player Web,
 * incrementando el contador de descargas solo cuando no proviene de caché.
 */
export async function downloadStandaloneGameRom(
  game: PublicGame,
  onProgress: (p: IpfsDownloadProgress) => void,
  signal?: AbortSignal
): Promise<DownloadedAsset> {
  if (!game.ipfs_cid || !game.rom_filename) {
    throw new Error("Este juego aún no tiene ROM IPFS configurada.");
  }

  trackRomDownload("started", game.slug);
  addBreadcrumb("ipfs", `download_start_${game.slug}`);

  try {
    const asset = await measureAsync(
      "ipfs_rom_fetch_verify",
      () =>
        downloadSingleAsset(
          game.rom_filename!,
          game.ipfs_cid!,
          {
            sizeBytes: game.size_bytes,
            sha256: game.sha256,
            crc32: game.crc32,
          },
          1,
          1,
          onProgress,
          signal
        ),
      { game_slug: game.slug }
    );

    trackRomDownload("completed", game.slug, asset.fromCache);

    if (!asset.fromCache) {
      void getSupabaseBrowserClient()
        .rpc("increment_game_download", { p_game_id: game.id })
        .then(({ error }) => {
          if (error) {
            recordNonFatal(error, { area: "ipfs", action: "increment_download" });
          }
        });
    }

    return asset;
  } catch (err) {
    if (!(err instanceof DOMException && err.name === "AbortError")) {
      trackRomDownload("failed", game.slug);
      recordNonFatal(err, { area: "ipfs", action: "download_standalone" });
    }
    throw err;
  }
}

/**
 * Descarga ordenadamente BIOS (si aplica), ROM padre (si es clon) y ROM principal desde IPFS
 * para reproducción de replays históricos en ReplayPlayer.
 */
export async function downloadGameAssetsFromIpfs(
  replay: LatestReplayItem,
  onProgress: (p: IpfsDownloadProgress) => void,
  signal?: AbortSignal
): Promise<DownloadedAsset[]> {
  const queue: Array<{
    filename: string;
    cid: string;
    expected: IntegrityExpectation;
  }> = [];

  if (replay.bios) {
    queue.push({
      filename: replay.bios.rom_filename,
      cid: replay.bios.ipfs_cid,
      expected: { sizeBytes: replay.bios.size_bytes },
    });
  }
  if (replay.parent) {
    queue.push({
      filename: replay.parent.rom_filename,
      cid: replay.parent.ipfs_cid,
      expected: { sizeBytes: replay.parent.size_bytes },
    });
  }
  queue.push({
    filename: replay.rom_filename,
    cid: replay.ipfs_cid,
    expected: {
      sizeBytes: replay.size_bytes,
      sha256: replay.sha256,
      crc32: replay.crc32,
    },
  });

  const results: DownloadedAsset[] = [];
  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    const asset = await downloadSingleAsset(
      item.filename,
      item.cid,
      item.expected,
      i + 1,
      queue.length,
      onProgress,
      signal
    );
    results.push(asset);
  }

  return results;
}
