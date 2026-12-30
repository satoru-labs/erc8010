import { createClient, http, isAddress, isHex, zeroAddress, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { anvilRpc, browserMode, chain, validatorAddress } from "./chains";
import {
  checkDelegate,
  confirmDelegation,
  sendDelegation,
  wrapMessage,
  type SignedMessage,
} from "./demo";
import { verifyErc8010Signature } from "./erc8010";

export { signMessage } from "./demo";
export { verifyEcdsaRecovery } from "./erc8010";

function rpcNetwork() {
  if (!validatorAddress || !isAddress(validatorAddress) || validatorAddress === zeroAddress) {
    throw new Error("Invalid NEXT_PUBLIC_VALIDATOR_ADDRESS");
  }
  const client = createClient({
    chain,
    transport: http(anvilRpc || process.env.NEXT_PUBLIC_MEGAETH_RPC),
  });
  return { client, validator: validatorAddress };
}

function getPayer() {
  if (anvilRpc) {
    const payer = process.env.NEXT_PUBLIC_ANVIL_PAYER;
    if (!payer || !isAddress(payer)) throw new Error("Invalid Anvil payer");
    return payer;
  }
  // Every NEXT_PUBLIC value is public. Never include an operator key in a static export.
  if (process.env.NODE_ENV === "development") {
    const key = process.env.NEXT_PUBLIC_DEMO_PRIVATE_KEY;
    if (key && isHex(key)) return privateKeyToAccount(key);
  }
  throw new Error("Missing disposable testnet payer");
}

export async function wrap(signed: SignedMessage) {
  const network = browserMode
    ? await (await import("./browser-evm")).createBrowserNetwork()
    : rpcNetwork();
  const { client, validator } = network;
  const proof = await wrapMessage(client, signed, validator);

  function verify(blockNumber?: bigint) {
    return verifyErc8010Signature(client, { ...proof, blockNumber });
  }

  async function delegate(previous: Hex | null, submitted: (hash: Hex) => void) {
    if ("execute" in network) {
      const transactionHash = await network.execute(proof);
      await checkDelegate(client, proof);
      return { transactionHash, blockNumber: undefined };
    }
    // Resume confirmation after an RPC timeout without sending a second transaction.
    const hash = previous ?? (await sendDelegation(client, getPayer(), proof));
    submitted(hash);
    return confirmDelegation(client, hash, proof);
  }

  return { proof, verify, delegate };
}

export type DemoSession = Awaited<ReturnType<typeof wrap>>;
