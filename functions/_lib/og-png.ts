/**
 * Zero-dependency pure-JS PNG encoder for Cloudflare Pages Functions.
 * Renders crisp 600x315 RGB PNG cards with embedded 5x7 arcade bitmap typography
 * so Discord, X/Twitter, and WhatsApp display readable dynamic titles & metrics.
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
  const blocks: Uint8Array[] = [new Uint8Array([0x78, 0x01])];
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

// Compact 5x7 uppercase pixel-arcade bitmap font
const FONT_5X7: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "00100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "#": ["01010", "11111", "01010", "01010", "11111", "01010", "00000"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  "[": ["01110", "01000", "01000", "01000", "01000", "01000", "01110"],
  "]": ["01110", "00010", "00010", "00010", "00010", "00010", "01110"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

function normalizeAsciiUpper(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("·", "-")
    .toUpperCase();
}

function drawText(
  pixels: Uint8Array,
  width: number,
  height: number,
  text: string,
  x0: number,
  y0: number,
  scale: number,
  rgb: [number, number, number],
  maxChars: number
) {
  const clean = normalizeAsciiUpper(text).slice(0, maxChars);
  let cursorX = x0;
  for (const ch of clean) {
    const glyph = FONT_5X7[ch] ?? FONT_5X7[" "]!;
    for (let row = 0; row < 7; row++) {
      const line = glyph[row]!;
      for (let col = 0; col < 5; col++) {
        if (line[col] === "1") {
          fillRect(pixels, width, height, cursorX + col * scale, y0 + row * scale, scale, scale, rgb);
        }
      }
    }
    cursorX += 6 * scale;
    if (cursorX > width - 36) break;
  }
}

export interface OgPngPayload {
  accentHex: string;
  kicker?: string;
  title?: string;
  subtitle?: string;
  metric?: string;
  tag?: string;
}

export function renderOgPng(input: string | OgPngPayload): Uint8Array {
  const params: OgPngPayload =
    typeof input === "string" ? { accentHex: input } : input;

  const width = 600;
  const height = 315;
  const bg: [number, number, number] = [5, 5, 6];
  const card: [number, number, number] = [16, 16, 18];
  const border: [number, number, number] = [42, 42, 48];
  const accent = hexToRgb(params.accentHex);
  const white: [number, number, number] = [250, 250, 250];
  const silver: [number, number, number] = [200, 200, 208];
  const muted: [number, number, number] = [130, 130, 142];

  const pixels = new Uint8Array(width * height * 3);
  fillRect(pixels, width, height, 0, 0, width, height, bg);
  fillRect(pixels, width, height, 14, 14, width - 28, height - 28, border);
  fillRect(pixels, width, height, 16, 16, width - 32, height - 32, card);
  fillRect(pixels, width, height, 16, 16, width - 32, 6, accent);

  const kicker = params.kicker || "BALD.DOG ARCADE";
  const title = params.title || "BALD.DOG ARCADE";
  const subtitle = params.subtitle || "BROWSER-NATIVE ARCADE PRESERVATION";
  const metric = params.metric || "";
  const tag = params.tag || "BALD.DOG";

  drawText(pixels, width, height, kicker, 42, 48, 2, accent, 38);

  const normalizedTitle = normalizeAsciiUpper(title);
  if (normalizedTitle.length > 20) {
    const splitIdx = normalizedTitle.lastIndexOf(" ", 20);
    const line1 = splitIdx > 0 ? normalizedTitle.slice(0, splitIdx) : normalizedTitle.slice(0, 20);
    const line2 = splitIdx > 0 ? normalizedTitle.slice(splitIdx + 1) : normalizedTitle.slice(20);
    drawText(pixels, width, height, line1, 42, 86, 3, white, 26);
    drawText(pixels, width, height, line2, 42, 118, 3, white, 26);
  } else {
    drawText(pixels, width, height, normalizedTitle, 42, 92, 4, white, 20);
  }

  drawText(pixels, width, height, subtitle, 42, 156, 2, silver, 42);

  if (metric.trim()) {
    const boxW = Math.min(516, Math.max(180, normalizeAsciiUpper(metric).slice(0, 22).length * 18 + 36));
    fillRect(pixels, width, height, 42, 192, boxW, 48, accent);
    fillRect(pixels, width, height, 44, 194, boxW - 4, 44, bg);
    drawText(pixels, width, height, metric, 60, 206, 3, accent, 22);
  }

  drawText(pixels, width, height, tag, 42, 268, 2, muted, 24);
  drawText(pixels, width, height, "BALD.DOG", 458, 268, 2, white, 12);

  const stride = width * 3 + 1;
  const raw = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    raw.set(pixels.subarray(y * width * 3, (y + 1) * width * 3), y * stride + 1);
  }

  const ihdr = new Uint8Array(13);
  ihdr.set(u32be(width), 0);
  ihdr.set(u32be(height), 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return concatBytes([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", zlibStore(raw)),
    pngChunk("IEND", new Uint8Array(0)),
  ]);
}
