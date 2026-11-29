const BSV_HEADER_LEN = 16;
const BYTES_PER_FRAME = 8; // [u16; 4] little-endian

/**
 * Parses an 8-char hex CRC32 string (e.g. "a1b2c3d4") into a 32-bit unsigned integer.
 */
export function parseCrc32Hex(crcHex: string | null | undefined): number {
  if (!crcHex) return 0;
  const cleaned = crcHex.trim().replace(/^0x/i, "");
  const parsed = Number.parseInt(cleaned, 16);
  return Number.isFinite(parsed) ? parsed >>> 0 : 0;
}

/**
 * Encodes recorded [p0, p1, p2, p3] frames into standard Libretro BSV1 binary format
 * with state_size = 0 (clean cold-boot run).
 */
export function encodeBsv1(
  romCrc32: number,
  frames: Array<[number, number, number, number]>
): Uint8Array {
  const totalBytes = BSV_HEADER_LEN + frames.length * BYTES_PER_FRAME;
  const out = new Uint8Array(totalBytes);
  const view = new DataView(out.buffer);

  // Magic "BSV1"
  out[0] = 0x42; // B
  out[1] = 0x53; // S
  out[2] = 0x56; // V
  out[3] = 0x31; // 1

  view.setUint32(4, romCrc32 >>> 0, true);
  view.setUint32(8, 0, true); // state_size = 0 (cold boot)
  view.setUint32(12, 0, true); // reserved = 0

  let offset = BSV_HEADER_LEN;
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    view.setUint16(offset, f[0] & 0xffff, true);
    view.setUint16(offset + 2, f[1] & 0xffff, true);
    view.setUint16(offset + 4, f[2] & 0xffff, true);
    view.setUint16(offset + 6, f[3] & 0xffff, true);
    offset += BYTES_PER_FRAME;
  }

  return out;
}
