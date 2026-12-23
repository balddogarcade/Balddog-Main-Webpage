import assert from "node:assert/strict";
import test from "node:test";
import {
  DONATION_NETWORKS,
  EVM_DONATION_ADDRESS,
  EVM_NETWORKS,
  formatRawAmount,
  getDonationNetworkById,
  NON_EVM_NETWORKS,
  WATCHABLE_NETWORKS,
} from "./networks.ts";
import {
  isValidWalletAddress,
  normalizeWalletAddress,
  shortenAddress,
} from "./address-validation.ts";

test("catalog includes exactly 18 networks (10 EVM + 8 non-EVM) and 17 watchable", () => {
  assert.equal(DONATION_NETWORKS.length, 18);
  assert.equal(EVM_NETWORKS.length, 10);
  assert.equal(NON_EVM_NETWORKS.length, 8);
  assert.equal(WATCHABLE_NETWORKS.length, 17);

  for (const net of EVM_NETWORKS) {
    assert.equal(net.address, EVM_DONATION_ADDRESS);
    assert.equal(net.watchable, true);
    assert.equal(net.supportsAutoSupporter, true);
  }

  const monero = getDonationNetworkById("monero");
  assert.ok(monero);
  assert.equal(monero.watchable, false);
  assert.equal(monero.supportsAutoSupporter, false);
  assert.equal(monero.anonymousOnly, true);
});

test("formatRawAmount formats integer and fractional units accurately", () => {
  assert.equal(formatRawAmount("1000000", 6), "1");
  assert.equal(formatRawAmount("1250000", 6), "1.25");
  assert.equal(formatRawAmount("500000000000000000", 18), "0.5");
  assert.equal(formatRawAmount("12345678", 8), "0.12345678");
});

test("address validation accepts all official donation addresses", () => {
  assert.equal(isValidWalletAddress("evm", EVM_DONATION_ADDRESS), true);
  assert.equal(isValidWalletAddress("bitcoin", "bc1qlj9m0xdg5zmdgcmuczcfv85rksppnpswkefzf7"), true);
  assert.equal(isValidWalletAddress("solana", "HxxQWar31uZ4HzSJFz2wJgbdsJS8N8y9Wgv7NDURG4Q"), true);
  assert.equal(isValidWalletAddress("tron", "TLiHy6ZvXJQYsvKJeTsTqxma9yXMEDoAmU"), true);
  assert.equal(isValidWalletAddress("xrp", "r96zKWyML9EgDuyFsD1QXMmrMgmBcYHzPx"), true);
  assert.equal(isValidWalletAddress("stellar", "GBEHIORFZK2OJAEMRGM6JVH25YUFW4NVWWWG5PBMPEYF6C777B7TVAYD"), true);
  assert.equal(isValidWalletAddress("polkadot", "12mZAsMnfrzbCwMdQzBK7VU1EwhEMY2kJR613Fqs1oA9YVXH"), true);
  assert.equal(isValidWalletAddress("algorand", "OOA6UDCBI43STNSC5S6AGYF4SCTYSVCLWWR2WEWVW35EERYAWRPJX7DH2E"), true);

  assert.equal(isValidWalletAddress("evm", "not-an-address"), false);
  assert.equal(isValidWalletAddress("tron", "0xC9939bd7eB890803Ac67C5787ae17689B7076506"), false);
});

test("normalizeWalletAddress lowercases EVM/BTC and preserves case on base58/base32", () => {
  assert.equal(
    normalizeWalletAddress("evm", EVM_DONATION_ADDRESS),
    EVM_DONATION_ADDRESS.toLowerCase()
  );
  assert.equal(
    normalizeWalletAddress("solana", "HxxQWar31uZ4HzSJFz2wJgbdsJS8N8y9Wgv7NDURG4Q"),
    "HxxQWar31uZ4HzSJFz2wJgbdsJS8N8y9Wgv7NDURG4Q"
  );
  assert.equal(shortenAddress(EVM_DONATION_ADDRESS), "0xC993…6506");
});
