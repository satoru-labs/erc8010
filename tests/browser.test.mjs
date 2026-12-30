import assert from "node:assert/strict";
import test from "node:test";
import { hashMessage } from "viem";
import { getCode } from "viem/actions";
import { createBrowserNetwork } from "../lib/browser-evm.ts";
import { signMessage, wrapMessage } from "../lib/demo.ts";
import { verifyErc8010Signature } from "../lib/erc8010.ts";

test("the browser EVM rolls back simulations and persists only an explicit delegation", async () => {
  const { client, validator, execute } = await createBrowserNetwork();
  const proof = await wrapMessage(client, await signMessage("browser demo"), validator);
  const address = proof.address;
  const wrong = { ...proof, hash: hashMessage("other") };
  assert.equal(await verifyErc8010Signature(client, proof), true);
  assert.equal(await verifyErc8010Signature(client, wrong), false);
  assert.equal(await getCode(client, { address }), undefined);

  const hash = await execute(proof);
  assert.match(hash, /^0x[0-9a-f]{64}$/);
  assert.equal(await getCode(client, { address }), "0xef0100" + validator.slice(2));
  assert.equal(await verifyErc8010Signature(client, proof), true);
  assert.equal(await verifyErc8010Signature(client, wrong), false);

  const next = await createBrowserNetwork();
  assert.equal(await getCode(next.client, { address }), undefined);
});
