import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildCanonicalEdgeCacheUrl,
  buildIpfsImageProxyUrl,
  clampImageQuality,
  parseIpfsImageUrl,
  resolveDirectIpfsImageUrls,
  resolveTargetFormat,
  snapImageWidth,
} from "./image-proxy-utils.ts";

describe("image-proxy-utils", () => {
  it("parses allowed HTTPS IPFS gateway URLs and builds fallback list", () => {
    const parsed = parseIpfsImageUrl("https://gateway.pinata.cloud/ipfs/QmTestCid123/cover.png");
    assert.ok(parsed);
    assert.equal(parsed.ipfsPath, "QmTestCid123/cover.png");
    assert.deepEqual(parsed.gatewayUrls, [
      "https://gateway.pinata.cloud/ipfs/QmTestCid123/cover.png",
      "https://ipfs.io/ipfs/QmTestCid123/cover.png",
      "https://dweb.link/ipfs/QmTestCid123/cover.png",
    ]);
  });

  it("parses ipfs:// scheme URLs", () => {
    const parsed = parseIpfsImageUrl("ipfs://bafybeigdyrzt/title.jpg");
    assert.ok(parsed);
    assert.equal(parsed.ipfsPath, "bafybeigdyrzt/title.jpg");
    assert.equal(parsed.gatewayUrls[0], "https://gateway.pinata.cloud/ipfs/bafybeigdyrzt/title.jpg");
  });

  it("blocks SSRF attempts, non-HTTPS, credentials, custom ports, and traversal", () => {
    assert.equal(parseIpfsImageUrl("http://127.0.0.1/ipfs/QmTest"), null);
    assert.equal(parseIpfsImageUrl("https://169.254.169.254/latest/meta-data"), null);
    assert.equal(parseIpfsImageUrl("https://evil.example.com/ipfs/QmTest"), null);
    assert.equal(parseIpfsImageUrl("https://ipfs.io:8443/ipfs/QmTest"), null);
    assert.equal(parseIpfsImageUrl("https://user:pass@ipfs.io/ipfs/QmTest"), null);
    assert.equal(parseIpfsImageUrl("https://ipfs.io/ipfs/../etc/passwd"), null);
    assert.equal(parseIpfsImageUrl("https://ipfs.io/ipns/something"), null);
  });

  it("snaps requested widths to discrete cache buckets", () => {
    assert.equal(snapImageWidth(undefined), 640);
    assert.equal(snapImageWidth("100"), 256);
    assert.equal(snapImageWidth(384), 384);
    assert.equal(snapImageWidth(500), 640);
    assert.equal(snapImageWidth(9999), 1440);
  });

  it("clamps quality between 40 and 90", () => {
    assert.equal(clampImageQuality(undefined), 80);
    assert.equal(clampImageQuality("10"), 40);
    assert.equal(clampImageQuality("99"), 90);
    assert.equal(clampImageQuality("75"), 75);
  });

  it("negotiates AVIF/WebP from Accept header when f=auto", () => {
    assert.equal(resolveTargetFormat("auto", "image/avif,image/webp,*/*"), "image/avif");
    assert.equal(resolveTargetFormat("auto", "image/webp,*/*"), "image/webp");
    assert.equal(resolveTargetFormat("webp", "image/avif"), "image/webp");
    assert.equal(resolveTargetFormat("orig", "image/avif"), null);
  });

  it("resolves direct IPFS gateway URLs in buildIpfsImageProxyUrl and resolveDirectIpfsImageUrls", () => {
    assert.equal(
      buildIpfsImageProxyUrl("ipfs://QmTestCid", 400, 80),
      "https://gateway.pinata.cloud/ipfs/QmTestCid"
    );
    assert.deepEqual(
      resolveDirectIpfsImageUrls("https://ipfs.io/ipfs/QmTestCid"),
      [
        "https://ipfs.io/ipfs/QmTestCid",
        "https://gateway.pinata.cloud/ipfs/QmTestCid",
        "https://dweb.link/ipfs/QmTestCid",
      ]
    );
    assert.equal(
      buildIpfsImageProxyUrl("/images/covers/mslug.webp", 400),
      "/images/covers/mslug.webp"
    );
    assert.equal(
      buildIpfsImageProxyUrl("https://ypsienauihfrzesknwvt.supabase.co/storage/v1/object/public/covers/mslug.webp"),
      "https://ypsienauihfrzesknwvt.supabase.co/storage/v1/object/public/covers/mslug.webp"
    );
  });

  it("builds canonical cache keys independent of source gateway", () => {
    assert.equal(
      buildCanonicalEdgeCacheUrl("QmTest/a.png", 640, 80, "image/webp"),
      "https://img-cache.bald.dog/ipfs/QmTest/a.png?w=640&q=80&f=webp"
    );
  });
});
