const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

/**
 * Computes IEEE 802.3 CRC32 for a byte array.
 */
export function computeCrc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC32_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Formats a 32-bit CRC32 integer as 8-char lowercase hex.
 */
export function formatCrc32Hex(crc: number): string {
  return (crc >>> 0).toString(16).padStart(8, "0");
}

/**
 * Computes lowercase hex SHA-256 digest using Web Crypto API.
 */
export async function computeSha256Hex(data: Uint8Array): Promise<string> {
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  const hashBuf = await crypto.subtle.digest("SHA-256", copy.buffer);
  const bytes = new Uint8Array(hashBuf);
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

export interface IntegrityExpectation {
  sizeBytes?: number | null;
  sha256?: string | null;
  crc32?: string | null;
}

/**
 * Verifies size_bytes, SHA-256, and CRC32 (case-insensitive) when provided.
 */
export async function verifyAssetIntegrity(
  data: Uint8Array,
  expected: IntegrityExpectation
): Promise<{ ok: boolean; reason?: string }> {
  if (expected.sizeBytes && expected.sizeBytes > 0 && data.byteLength !== expected.sizeBytes) {
    return {
      ok: false,
      reason: `Tamaño inválido: esperado ${expected.sizeBytes} B, recibido ${data.byteLength} B`,
    };
  }

  if (expected.crc32 && expected.crc32.trim().length > 0) {
    const actualCrc = formatCrc32Hex(computeCrc32(data));
    const expectedCrc = expected.crc32.trim().toLowerCase().replace(/^0x/, "").padStart(8, "0");
    if (actualCrc !== expectedCrc) {
      return {
        ok: false,
        reason: `CRC32 inválido: esperado ${expectedCrc}, calculado ${actualCrc}`,
      };
    }
  }

  if (expected.sha256 && expected.sha256.trim().length > 0) {
    const actualSha = await computeSha256Hex(data);
    const expectedSha = expected.sha256.trim().toLowerCase();
    if (actualSha !== expectedSha) {
      return {
        ok: false,
        reason: "SHA-256 no coincide con el catálogo",
      };
    }
  }

  return { ok: true };
}

/**
 * Builds the deterministic IndexedDB cache key for a ROM asset.
 */
export function buildRomCacheKey(
  filename: string,
  sha256: string | null | undefined,
  fallbackCid: string
): string {
  const cleanHash = sha256?.trim().toLowerCase();
  if (cleanHash) {
    return `${filename}:${cleanHash}`;
  }
  return `${filename}:${fallbackCid}`;
}

export interface LruCacheEntryMeta {
  key: string;
  sizeBytes: number;
  lastAccessedAt: number;
}

/**
 * Selects oldest-accessed cache keys to evict until at least `neededBytes` are freed.
 */
export function selectLruEvictionKeys(
  entries: LruCacheEntryMeta[],
  neededBytes: number,
  excludeKey?: string
): string[] {
  const candidates = entries
    .filter((e) => e.key !== excludeKey)
    .sort((a, b) => a.lastAccessedAt - b.lastAccessedAt);

  const evicted: string[] = [];
  let freed = 0;
  for (const entry of candidates) {
    evicted.push(entry.key);
    freed += Math.max(0, entry.sizeBytes);
    if (freed >= neededBytes) break;
  }
  return evicted;
}
