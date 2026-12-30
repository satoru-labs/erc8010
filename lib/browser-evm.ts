import { createCustomCommon, Hardfork, Mainnet } from "@ethereumjs/common";
import { createEOACode7702Tx } from "@ethereumjs/tx";
import {
  createAccount,
  createAddressFromPrivateKey,
  createAddressFromString,
} from "@ethereumjs/util";
import { createVM, runTx } from "@ethereumjs/vm";
import {
  createClient,
  custom,
  formatTransactionRequest,
  hexToBytes,
  toHex,
  zeroAddress,
  type Address,
  type Hex,
  type RpcAuthorizationList,
} from "viem";
import { generatePrivateKey } from "viem/accounts";
import { foundry } from "viem/chains";
import type { Proof } from "./demo.ts";
import { validatorCode } from "./validator-bytecode.ts";

type ReadRequest =
  | { method: "eth_chainId" }
  | { method: "eth_getCode"; params: [Address, string] }
  | {
      method: "eth_call";
      params: [{ to?: Address; data: Hex; authorizationList?: RpcAuthorizationList }, string];
    };

// The address exists only inside this in-memory VM.
const validator = "0x0000000000000000000000000000000000008010" as const;

/** One isolated Prague VM per demo run. viem uses its usual verifyHash action. */
export async function createBrowserNetwork() {
  const common = createCustomCommon({ chainId: foundry.id }, Mainnet, {
    hardfork: Hardfork.Prague,
  });
  const vm = await createVM({ common });
  const state = vm.stateManager;
  const payerKey = hexToBytes(generatePrivateKey());
  const payer = createAddressFromPrivateKey(payerKey);
  await state.putAccount(payer, createAccount({ balance: 10n ** 18n }));
  await state.putCode(createAddressFromString(validator), hexToBytes(validatorCode));

  async function apply(authorizationList: RpcAuthorizationList) {
    const tx = createEOACode7702Tx(
      {
        to: zeroAddress,
        gasLimit: 100_000n,
        maxFeePerGas: 10_000_000_000n,
        authorizationList: [...authorizationList],
      },
      { common },
    ).sign(payerKey);
    const { execResult } = await runTx(vm, { tx });
    if (execResult.exceptionError) throw execResult.exceptionError;
    return toHex(tx.hash());
  }

  async function request(rpc: ReadRequest) {
    if (rpc.method === "eth_chainId") return toHex(foundry.id);
    if (rpc.method === "eth_getCode") {
      return toHex(await state.getCode(createAddressFromString(rpc.params[0])));
    }
    if (rpc.method !== "eth_call") throw new Error("Unsupported browser RPC method");

    // viem uses a deployless multicall before delegation and a direct contract
    // read afterwards. Both calls must leave the VM's state unchanged.
    const [{ to, data, authorizationList }] = rpc.params;
    await state.checkpoint();
    try {
      if (authorizationList) await apply(authorizationList);
      const { execResult } = await vm.evm.runCall({
        to: to ? createAddressFromString(to) : undefined,
        data: hexToBytes(data),
        gasLimit: 10_000_000n,
      });
      if (execResult.exceptionError) throw execResult.exceptionError;
      return toHex(execResult.returnValue);
    } finally {
      await state.revert();
    }
  }

  const client = createClient({
    chain: foundry,
    transport: custom({ request }, { retryCount: 0 }),
  });

  async function execute(proof: Proof) {
    const { authorizationList } = formatTransactionRequest({
      authorizationList: [proof.authorization],
    });
    if (!authorizationList) throw new Error("Missing authorization");
    return apply(authorizationList);
  }
  return { client, validator, execute };
}
