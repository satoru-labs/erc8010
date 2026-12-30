import {
  hashMessage,
  zeroAddress,
  type Address,
  type Chain,
  type Client,
  type Hex,
  type Transport,
} from "viem";
import { generatePrivateKey, privateKeyToAccount, type PrivateKeyAccount } from "viem/accounts";
import { getChainId, getCode, sendTransaction, waitForTransactionReceipt } from "viem/actions";
import { wrapErc8010Signature } from "./erc8010.ts";

type DemoClient = Client<Transport, Chain>;

// A fresh account keeps each run pre-delegation. The funded payer is separate
// and never grants a delegation or signs the message.
export async function signMessage(message: string) {
  const account = privateKeyToAccount(generatePrivateKey());
  const innerSignature = await account.signMessage({ message });
  return { account, innerSignature, hash: hashMessage(message) };
}

export type SignedMessage = Awaited<ReturnType<typeof signMessage>>;

export async function wrapMessage(client: DemoClient, signed: SignedMessage, validator: Address) {
  const [chainId, code] = await Promise.all([
    getChainId(client),
    getCode(client, { address: validator }),
  ]);
  if (chainId !== client.chain.id) throw new Error("RPC chain ID mismatch");
  if (!code) throw new Error("Validator not deployed on this network");

  const { account, innerSignature, hash } = signed;
  const authorization = await account.signAuthorization({ address: validator, chainId, nonce: 0 });
  const wrappedSignature = wrapErc8010Signature({ innerSignature, authorization });
  return { address: account.address, hash, innerSignature, authorization, wrappedSignature };
}

export type Proof = Awaited<ReturnType<typeof wrapMessage>>;

export async function sendDelegation(
  client: DemoClient,
  payer: Address | PrivateKeyAccount,
  { authorization }: Proof,
) {
  // A type-4 transaction must have a destination. No ETH or message is sent.
  return sendTransaction(client, {
    account: payer,
    chain: client.chain,
    authorizationList: [authorization],
    to: zeroAddress,
    value: 0n,
  });
}

export async function confirmDelegation(client: DemoClient, hash: Hex, proof: Proof) {
  const receipt = await waitForTransactionReceipt(client, { hash });
  if (receipt.status !== "success") throw new Error("Transaction reverted");
  await checkDelegate(client, proof, receipt.blockNumber);
  return receipt;
}

export async function checkDelegate(client: DemoClient, proof: Proof, blockNumber?: bigint) {
  // EIP-7702 can skip an authorization even when the transaction succeeded.
  const code = await getCode(client, { address: proof.address, blockNumber });
  if (code?.toLowerCase() !== "0xef0100" + proof.authorization.address.slice(2).toLowerCase()) {
    throw new Error("Unexpected delegation code");
  }
}
