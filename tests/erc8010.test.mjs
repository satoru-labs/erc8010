import assert from "node:assert/strict";
import test from "node:test";
import {
  concatHex,
  createClient,
  custom,
  hashMessage,
  parseErc8010Signature as parseViem,
  serializeErc8010Signature,
  size,
  zeroAddress,
} from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import {
  ERC8010_MAGIC,
  parseErc8010Signature,
  wrapErc8010Signature,
  verifyErc8010Signature,
} from "../lib/erc8010.ts";

const account = privateKeyToAccount(generatePrivateKey());
const delegate = "0x1111111111111111111111111111111111111111";
const authorization = await account.signAuthorization({
  chainId: 31337,
  address: delegate,
  nonce: 7,
});
const innerSignature = await account.signMessage({ message: "hello" });

test("viem reads the same authorization and 65-byte signature", () => {
  const wrapped = wrapErc8010Signature({ innerSignature, authorization });
  assert.equal(size(wrapped), 417);
  const parsed = parseViem(wrapped);
  assert.equal(parsed.signature, innerSignature);
  assert.equal(parsed.authorization.address, delegate);
  assert.equal(parsed.authorization.nonce, 7);
  assert.equal(parsed.authorization.r, authorization.r);
});

test("the app can read viem wrappers with and without initializer data", () => {
  const initTo = "0x2222222222222222222222222222222222222222";
  const initData = "0x123456";
  const wrapped = serializeErc8010Signature({
    signature: "0xabcd",
    authorization,
    address: initTo,
    data: initData,
  });
  const parsed = parseErc8010Signature(wrapped);
  assert.equal(parsed.innerSignature, "0xabcd");
  assert.equal(parsed.initTo, initTo);
  assert.equal(parsed.initData, initData);
  assert.equal(parsed.authorization.chainId, 31337);
  const basic = parseErc8010Signature(wrapErc8010Signature({ innerSignature, authorization }));
  assert.equal(basic.initTo, zeroAddress);
  assert.equal(basic.initData, "0x");
});

test("malformed and truncated wrappers return null", () => {
  for (const input of [
    "0x",
    "0xab",
    innerSignature,
    ERC8010_MAGIC,
    concatHex([hashMessage("invalid length"), ERC8010_MAGIC]),
    concatHex([innerSignature, hashMessage("truncated"), ERC8010_MAGIC]),
  ])
    assert.equal(parseErc8010Signature(input), null);
});

test("a malformed marked signature fails without falling back to ECDSA", async () => {
  const client = createClient({
    transport: custom({ request: () => assert.fail("unexpected RPC") }, { retryCount: 0 }),
  });
  const valid = await verifyErc8010Signature(client, {
    address: account.address,
    hash: hashMessage("hello"),
    wrappedSignature: ERC8010_MAGIC,
  });
  assert.equal(valid, false);
});
