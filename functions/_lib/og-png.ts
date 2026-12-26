/**
 * Zero-dependency pure-JS PNG encoder for Cloudflare Pages Functions.
 * Generates a valid 600x315 (2:1 OpenGraph aspect ratio, scaled cleanly by Discord/X/WhatsApp)
 * RGB PNG with arcade frame, accent bar, and crisp geometric pixel badge layout.
 */

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]!) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function adler32(bytes: Uint8Array): number {
  let s1 = 1;
  let s2 = 0;
  for (let i = 0; i < bytes.length; i++) {
    s1 = (s1 + bytes[i]!) % 65521;
    s2 = (s2 + s1) % 65521;
  }
  return ((s2 << 16) | s1) >>> 0;
}

function u32be(n: number): Uint8Array {
  return new Uint8Array([(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff]);
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const typeBytes = new TextEncoder().encode(type);
  const crcInput = concatBytes([typeBytes, data]);
  return concatBytes([u32be(data.length), typeBytes, data, u32be(crc32(crcInput))]);
}

function zlibStore(raw: Uint8Array): Uint8Array {
  const MAX_BLOCK = 65535;
  const blocks: Uint8Array[] = [new Uint8Array([0x78, 0x01])]; // zlib header
  for (let offset = 0; offset < raw.length; offset += MAX_BLOCK) {
    const end = Math.min(offset + MAX_BLOCK, raw.length);
    const len = end - offset;
    const isFinal = end === raw.length ? 1 : 0;
    const header = new Uint8Array([
      isFinal,
      len & 0xff,
      (len >>> 8) & 0xff,
      (~len) & 0xff,
      ((~len) >>> 8) & 0xff,
    ]);
    blocks.push(header, raw.subarray(offset, end));
  }
  blocks.push(u32be(adler32(raw)));
  return concatBytes(blocks);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = Number.parseInt(clean.length === 6 ? clean : "FF8A00", 16);
  return [(num >>> 16) & 0xff, (num >>> 8) & 0xff, num & 0xff];
}

function fillRect(
  pixels: Uint8Array,
  width: number,
  height: number,
  x0: number,
  y0: number,
  w: number,
  h: number,
  rgb: [number, number, number]
) {
  const xStart = Math.max(0, x0);
  const yStart = Math.max(0, y0);
  const xEnd = Math.min(width, x0 + w);
  const yEnd = Math.min(height, y0 + h);
  for (let y = yStart; y < yEnd; y++) {
    let idx = (y * width + xStart) * 3;
    for (let x = xStart; x < xEnd; x++) {
      pixels[idx++] = rgb[0];
      pixels[idx++] = rgb[1];
      pixels[idx++] = rgb[2];
    }
  }
}

export function renderOgPng(accentHex: string): Uint8Array {
  const width = 600;
  const height = 315;
  const bg: [number, number, number] = [5, 5, 6];
  const card: [number, number, number] = [16, 16, 18];
  const border: [number, number, number] = [42, 42, 48];
  const accent = hexToRgb(accentHex);
  const white: [number, number, number] = [250, 250, 250];
  const muted: [number, number, number] = [110, 110, 120];

  const pixels = new Uint8Array(width * height * 3);
  fillRect(pixels, width, height, 0, 0, width, height, bg);
  // Subtle arcade border + card body
  fillRect(pixels, width, height, 16, 16, width - 32, height - 32, border);
  fillRect(pixels, width, height, 18, 18, width - 36, height - 36, card);
  // Top accent strip
  fillRect(pixels, width, height, 18, 18, width - 36, 8, accent);
  // Geometric arcade badge emblem + title bands
  fillRect(pixels, width, height, 48, 66, 120, 10, accent);
  fillRect(pixels, width, height, 48, 110, 380, 28, white);
  fillRect(pixels, width, height, 48, 152, 260, 12, muted);
  // Metric highlight frame
  fillRect(pixels, width, height, 48, 196, 220, 48, accent);
  fillRect(pixels, width, height, 50, 198, 216, 44, bg);
  fillRect(pixels, width, height, 66, 212, 140, 16, accent);
  // Right pixel-art accent blocks
  for (let i = 0; i < 6; i++) {
    fillRect(pixels, width, height, 470 + (i % 3) * 28, 105 + Math.floor(i / 3) * 28, 20, 20, i % 2 === 0 ? accent : border);
  }
  // Bottom brand bar
  fillRect(pixels, width, height, 48, 272, 90, 6, muted);
  fillRect(pixels, width, height, 456, 270, 96, 10, white);

  // Build filtered scanlines (filter byte 0 per row)
  const stride = width * 3 + 1;
  const raw = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    raw.set(pixels.subarray(y * width * 3, (y + 1) * width * 3), y * stride + 1);
  }

  const ihdr = new Uint8Array(13);
  ihdr.set(u32be(width), 0);
  ihdr.set(u32be(height), 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return concatBytes([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", zlibStore(raw)),
    pngChunk("IEND", new Uint8Array(0)),
  ]);
}
