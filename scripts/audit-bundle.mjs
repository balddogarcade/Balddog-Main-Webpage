#!/usr/bin/env node
/**
 * Automated bundle, HTML, RSC, SVG, and static asset auditor for `out/`.
 *
 * Usage:
 *   node scripts/audit-bundle.mjs
 *   node scripts/audit-bundle.mjs --json docs/baselines/2026-12-baseline.json
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "out");
const PUBLIC_DIR = path.join(ROOT, "public");

const KEY_PAGES = [
  "es/index.html",
  "en/index.html",
  "es/games/index.html",
  "es/rankings/index.html",
  "es/profile/index.html",
  "es/wiki/index.html",
  "es/rooms/index.html",
  "es/u/_/index.html",
];

function formatKB(bytes) {
  return Number((bytes / 1024).toFixed(1));
}

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop();
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else if (entry.isFile()) {
        results.push(fullPath);
      }
    }
  }
  return results;
}

function getDirSize(dir) {
  return walkFiles(dir).reduce((sum, file) => sum + fs.statSync(file).size, 0);
}

function analyzePage(relPath) {
  const fullPath = path.join(OUT_DIR, relPath);
  if (!fs.existsSync(fullPath)) return null;

  const html = fs.readFileSync(fullPath, "utf8");
  const scripts = [
    ...new Set(
      [...html.matchAll(/\/_next\/static\/chunks\/[^"\\]+\.js/g)].map(
        (m) => m[0]
      )
    ),
  ];
  const styles = [
    ...new Set(
      [...html.matchAll(/\/_next\/static\/chunks\/[^"\\]+\.css/g)].map(
        (m) => m[0]
      )
    ),
  ];

  let jsBytes = 0;
  const jsFiles = [];
  for (const s of scripts) {
    const fp = path.join(OUT_DIR, s);
    const size = fs.existsSync(fp) ? fs.statSync(fp).size : 0;
    jsBytes += size;
    jsFiles.push({ file: path.basename(s), bytes: size, kb: formatKB(size) });
  }
  jsFiles.sort((a, b) => b.bytes - a.bytes);

  let cssBytes = 0;
  for (const c of styles) {
    const fp = path.join(OUT_DIR, c);
    cssBytes += fs.existsSync(fp) ? fs.statSync(fp).size : 0;
  }

  const rscMatches =
    html.match(/self\.__next_f\.push\(\[[\s\S]*?\]\)<\/script>/g) || [];
  const rscBytes = rscMatches.reduce((sum, chunk) => sum + chunk.length, 0);

  const svgMatches = html.match(/<svg[\s\S]*?<\/svg>/g) || [];
  const svgBytes = svgMatches.reduce((sum, svg) => sum + svg.length, 0);

  return {
    page: relPath,
    htmlBytes: html.length,
    htmlKB: formatKB(html.length),
    rscBytes,
    rscKB: formatKB(rscBytes),
    svgCount: svgMatches.length,
    svgBytes,
    svgKB: formatKB(svgBytes),
    jsCount: scripts.length,
    jsBytes,
    jsKB: formatKB(jsBytes),
    cssCount: styles.length,
    cssBytes,
    cssKB: formatKB(cssBytes),
    largestJs: jsFiles.slice(0, 5),
  };
}

function main() {
  if (!fs.existsSync(OUT_DIR)) {
    console.error("ERROR: out/ directory not found. Run `npm run build` first.");
    process.exit(1);
  }

  const args = process.argv.slice(2);
  const jsonFlagIndex = args.indexOf("--json");
  const jsonOutputPath =
    jsonFlagIndex >= 0 && args[jsonFlagIndex + 1]
      ? path.resolve(ROOT, args[jsonFlagIndex + 1])
      : null;

  const pages = KEY_PAGES.map(analyzePage).filter(Boolean);

  const chunkDir = path.join(OUT_DIR, "_next", "static", "chunks");
  const allChunks = walkFiles(chunkDir)
    .filter((fp) => fp.endsWith(".js") || fp.endsWith(".css"))
    .map((fp) => {
      const size = fs.statSync(fp).size;
      return {
        file: path.relative(OUT_DIR, fp).replaceAll("\\", "/"),
        bytes: size,
        kb: formatKB(size),
      };
    })
    .sort((a, b) => b.bytes - a.bytes);

  const outHtmlFiles = walkFiles(OUT_DIR).filter((fp) =>
    fp.endsWith("index.html")
  );

  const logoPath = path.join(PUBLIC_DIR, "images", "brand-logo-arcade.webp");
  const logo128Path = path.join(
    PUBLIC_DIR,
    "images",
    "brand-logo-arcade-128.webp"
  );
  const ogPath = path.join(PUBLIC_DIR, "images", "og-default.png");

  const report = {
    generatedAt: new Date().toISOString(),
    totals: {
      htmlPageCount: outHtmlFiles.length,
      outDirMB: Number((getDirSize(OUT_DIR) / (1024 * 1024)).toFixed(2)),
      publicImagesMB: Number(
        (getDirSize(path.join(PUBLIC_DIR, "images")) / (1024 * 1024)).toFixed(2)
      ),
      publicFlagsCount: walkFiles(path.join(PUBLIC_DIR, "flags")).length,
      publicWasmMB: Number(
        (getDirSize(path.join(PUBLIC_DIR, "wasm")) / (1024 * 1024)).toFixed(2)
      ),
      largestChunk: allChunks[0] ?? null,
      logoFullKB: fs.existsSync(logoPath)
        ? formatKB(fs.statSync(logoPath).size)
        : null,
      logo128KB: fs.existsSync(logo128Path)
        ? formatKB(fs.statSync(logo128Path).size)
        : null,
      ogDefaultKB: fs.existsSync(ogPath)
        ? formatKB(fs.statSync(ogPath).size)
        : null,
    },
    pages,
    topChunks: allChunks.slice(0, 15),
  };

  console.log("=== BALD.DOG BUNDLE & HTML AUDIT ===");
  console.log(`Generated: ${report.generatedAt}`);
  console.log(
    `HTML pages: ${report.totals.htmlPageCount} | out/: ${report.totals.outDirMB} MB | public/images/: ${report.totals.publicImagesMB} MB | public/flags/: ${report.totals.publicFlagsCount}`
  );
  if (report.totals.largestChunk) {
    console.log(
      `Largest chunk: ${report.totals.largestChunk.file} (${report.totals.largestChunk.kb} KB)`
    );
  }
  console.log(
    `Logos: full=${report.totals.logoFullKB ?? "n/a"} KB | 128px=${report.totals.logo128KB ?? "n/a"} KB | og-default=${report.totals.ogDefaultKB ?? "n/a"} KB`
  );
  console.log("\n--- Key Pages ---");
  for (const p of report.pages) {
    console.log(
      `${p.page.padEnd(24)} HTML=${String(p.htmlKB).padStart(6)} KB | RSC=${String(p.rscKB).padStart(6)} KB | JS=${String(p.jsKB).padStart(7)} KB (${String(p.jsCount).padStart(2)}) | CSS=${String(p.cssKB).padStart(5)} KB | SVGs=${String(p.svgCount).padStart(3)} (${p.svgKB} KB)`
    );
  }
  console.log("\n--- Top 10 Chunks ---");
  for (const c of report.topChunks.slice(0, 10)) {
    console.log(`${String(c.kb).padStart(8)} KB  ${c.file}`);
  }

  if (jsonOutputPath) {
    fs.mkdirSync(path.dirname(jsonOutputPath), { recursive: true });
    fs.writeFileSync(jsonOutputPath, JSON.stringify(report, null, 2) + "\n");
    console.log(`\nSaved JSON report to ${path.relative(ROOT, jsonOutputPath)}`);
  }
}

main();
