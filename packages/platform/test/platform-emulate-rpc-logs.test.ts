import { afterEach, describe, expect, it } from "vitest";
import { createRpcEmulator, type RpcEmulator } from "../src/testing/emulate/rpc.ts";

const escrow = "0x00000000000000000000000000000000000000aa";
const other = "0x00000000000000000000000000000000000000bb";
const reserved = `0x${"11".repeat(32)}`;
const paid = `0x${"22".repeat(32)}`;
const unrelated = `0x${"33".repeat(32)}`;
const hashOf = (digit: string) => `0x${digit.repeat(64)}`;

function log(address: string, topics: readonly string[], blockNumber: string, logIndex: string, removed = false) {
  return {
    address,
    topics,
    data: "0x",
    blockNumber,
    blockHash: `0x${blockNumber.slice(2).padStart(64, "0")}`,
    transactionHash: hashOf("f"),
    transactionIndex: "0x0",
    logIndex,
    removed,
  };
}

const seeded = [
  log(escrow, [reserved], "0xffe", "0x0"),
  log(escrow.toUpperCase().replace("0X", "0x"), [paid], "0xfff", "0x1"),
  log(escrow, [unrelated], "0xfff", "0x2"),
  log(other, [reserved], "0xfff", "0x3"),
  log(escrow, [reserved], "0x1000", "0x4"),
  log(escrow, [reserved], "0xfff", "0x5", true),
];

describe("RPC emulator eth_getLogs", () => {
  let emulator: RpcEmulator | undefined;

  afterEach(async () => {
    await emulator?.stop();
    emulator = undefined;
  });

  it('seeds logs and answers only the page, address and topics asked for (spec/settlement/evmScan.md, "A page starts at the cursor and never passes the finalized head")', async () => {
    emulator = await createRpcEmulator();
    const origin = emulator.origin;
    const seed = await fetch(`${origin}/__control/seed`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ family: "evm", key: "base", logs: seeded }),
    });
    expect(seed.status).toBe(200);
    const read = async (filter: unknown) => {
      const res = await fetch(`${origin}/evm/base`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getLogs", params: [filter] }),
      });
      return (await res.json()) as {
        readonly result?: ReadonlyArray<{ readonly logIndex: string }>;
        readonly error?: { readonly code: number };
      };
    };
    const indexes = async (filter: unknown) => (await read(filter)).result?.map((entry) => entry.logIndex);

    expect(await indexes({ address: escrow, topics: [[reserved, paid]], fromBlock: "0xfff", toBlock: "0xfff" })).toEqual(["0x1"]);
    expect(await indexes({ address: [other, escrow], topics: [null], fromBlock: "earliest", toBlock: "latest" })).toEqual(["0x0", "0x1", "0x2", "0x3", "0x4"]);
    expect(await indexes({})).toEqual(["0x4"]);
    expect(await indexes({ blockHash: `0x${"fff".padStart(64, "0")}` })).toEqual(["0x1", "0x2", "0x3"]);
    for (const filter of [
      { fromBlock: "0x0fff" },
      { address: "0x1234" },
      { address: [escrow, 7] },
      { topics: ["0x1234"] },
      { topics: [null, null, null, null, null] },
      { blockHash: hashOf("f"), fromBlock: "0xfff" },
      "latest",
    ]) {
      expect({ filter, answer: await read(filter) }).toMatchObject({ filter, answer: { error: { code: -32602 } } });
    }
  });
});
