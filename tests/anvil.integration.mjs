import assert from "node:assert/strict";
import test from "node:test";
import { hashMessage, serializeErc8010Signature } from "viem";
import { getCode, sendTransaction, verifyHash } from "viem/actions";
import { startAnvil } from "../scripts/anvil.mjs";
import { signMessage, wrapMessage, sendDelegation, confirmDelegation } from "../lib/demo.ts";
import { verifyEcdsaRecovery, verifyErc8010Signature } from "../lib/erc8010.ts";

test("one signature verifies before and after a sponsored delegation", async (t) => {
  const { client, payer, validator, stop } = await startAnvil();
  t.after(stop);
  const signed = await signMessage("Hello ERC-8010!");
  const proof = await wrapMessage(client, signed, validator);
  const { address, hash, wrappedSignature } = proof;
  assert.equal(await verifyErc8010Signature(client, proof), true);
  assert.equal(await getCode(client, { address }), undefined);
  assert.equal(
    await verifyErc8010Signature(client, { ...proof, hash: hashMessage("different") }),
    false,
  );

  const txHash = await sendDelegation(client, payer, proof);
  const receipt = await confirmDelegation(client, txHash, proof);
  assert.equal(receipt.status, "success");
  assert.equal(await getCode(client, { address }), "0xef0100" + validator.slice(2).toLowerCase());
  assert.equal(
    await verifyErc8010Signature(client, { ...proof, blockNumber: receipt.blockNumber }),
    true,
  );
  assert.equal(await verifyHash(client, { address, hash, signature: wrappedSignature }), true);
  const recovered = await verifyEcdsaRecovery({
    hash,
    signature: signed.innerSignature,
    expectedAddress: address,
  });
  assert.equal(recovered.valid, true);
});

test("a successful unrelated transaction cannot confirm a delegation", async (t) => {
  const { client, payer, validator, stop } = await startAnvil();
  t.after(stop);
  const proof = await wrapMessage(client, await signMessage("first"), validator);
  const other = await wrapMessage(client, await signMessage("second"), validator);
  const tx = await sendDelegation(client, payer, other);
  await assert.rejects(confirmDelegation(client, tx, proof), /Unexpected delegation code/);
});

test("a rejected wrapper cannot pass on the strength of the inner EOA signature", async (t) => {
  const { client, validator, stop } = await startAnvil();
  t.after(stop);
  const signed = await signMessage("valid ECDSA");
  const different = await wrapMessage(client, await signMessage("another account"), validator);
  const wrappedSignature = serializeErc8010Signature({
    signature: signed.innerSignature,
    authorization: different.authorization,
  });
  const { address } = signed.account;
  const hash = signed.hash;
  assert.equal(await verifyErc8010Signature(client, { address, hash, wrappedSignature }), false);
  assert.equal(
    await verifyErc8010Signature(client, {
      address,
      hash,
      wrappedSignature: signed.innerSignature,
    }),
    true,
  );
});

test("the demo refuses to sign an authorization for an empty address", async (t) => {
  const { client, payer, stop } = await startAnvil();
  t.after(stop);
  await assert.rejects(
    wrapMessage(client, await signMessage("missing validator"), payer),
    /not deployed/,
  );
});

test("a reverted transaction fails confirmation", async (t) => {
  const { client, payer, validator, stop } = await startAnvil();
  t.after(stop);
  const proof = await wrapMessage(client, await signMessage("reverted"), validator);
  // The validator has no fallback for an empty call.
  const tx = await sendTransaction(client, {
    account: payer,
    to: validator,
    gas: 50_000n,
  });
  await assert.rejects(confirmDelegation(client, tx, proof), /Transaction reverted/);
});
