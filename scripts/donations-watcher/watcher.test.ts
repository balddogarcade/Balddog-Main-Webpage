import assert from "node:assert/strict";
import test from "node:test";
import { getDonationNetworkById } from "../../src/lib/donations/networks.ts";
import { parseEvmTransferLog } from "./evm.ts";
import { parseBitcoinTx } from "./bitcoin.ts";
import { buildAdminEmailSubject } from "./notify.ts";

test("parseEvmTransferLog detects whitelisted ERC-20 transfer to official EVM address", () => {
  const base = getDonationNetworkById("base")!;
  const usdc = base.tokens.find((t) => t.symbol === "USDC")!;
  const fromTopic = `0x0000000000000000000000001111111111111111111111111111111111111111`;
  const toTopic = `0x000000000000000000000000${base.address.slice(2).toLowerCase()}`;

  const parsed = parseEvmTransferLog(
    base,
    {
      address: usdc.contract,
      topics: ["0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef", fromTopic, toTopic],
      data: "0x00000000000000000000000000000000000000000000000000000000004c4b40", // 5,000,000 = 5 USDC
      blockNumber: "0x10",
      transactionHash: "0xabc123",
      logIndex: "0x2",
    },
    usdc
  );

  assert.ok(parsed);
  assert.equal(parsed.amountFormatted, "5");
  assert.equal(parsed.assetSymbol, "USDC");
  assert.equal(parsed.fromAddresses[0], "0x1111111111111111111111111111111111111111");
  assert.equal(parsed.logIndex, 2);
});

test("parseBitcoinTx sums outputs to official BTC address and extracts input senders", () => {
  const btc = getDonationNetworkById("bitcoin")!;
  const parsed = parseBitcoinTx(btc, {
    txid: "btctx123",
    status: { confirmed: true, block_height: 900000, block_time: 1700000000 },
    vin: [
      { prevout: { scriptpubkey_address: "bc1qsender1" } },
      { prevout: { scriptpubkey_address: "bc1qsender2" } },
    ],
    vout: [
      { scriptpubkey_address: btc.address, value: 150000 },
      { scriptpubkey_address: "bc1qchange", value: 50000 },
    ],
  });

  assert.ok(parsed);
  assert.equal(parsed.amountRaw, "150000");
  assert.equal(parsed.amountFormatted, "0.0015");
  assert.deepEqual(parsed.fromAddresses, ["bc1qsender1", "bc1qsender2"]);
});

test("buildAdminEmailSubject formats notification subject cleanly", () => {
  const base = getDonationNetworkById("base")!;
  const subject = buildAdminEmailSubject({
    network: "base",
    networkLabel: base.name,
    chainFamily: "evm",
    txHash: "0x123",
    logIndex: 0,
    fromAddresses: [],
    toAddress: base.address,
    assetSymbol: "USDC",
    assetContract: null,
    assetDecimals: 6,
    amountRaw: "5000000",
    amountFormatted: "5",
    blockNumber: 1,
    txTimestamp: null,
    explorerUrl: base.explorerTxUrl("0x123"),
  });
  assert.equal(subject, "[bald.dog] Donation received: 5 USDC (Base)");
});
