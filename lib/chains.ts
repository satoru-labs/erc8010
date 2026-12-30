import { foundry, megaethTestnet } from "viem/chains";

export const anvilRpc = process.env.NEXT_PUBLIC_ANVIL_RPC;
export const browserMode = !anvilRpc && process.env.NEXT_PUBLIC_DEMO_NETWORK !== "megaeth";
export const chain = browserMode || anvilRpc ? foundry : megaethTestnet;
export const explorer =
  chain.id === megaethTestnet.id ? megaethTestnet.blockExplorers.default.url : undefined;
export const validatorAddress = process.env.NEXT_PUBLIC_VALIDATOR_ADDRESS;
export const hasPayer =
  browserMode ||
  Boolean(
    anvilRpc
      ? process.env.NEXT_PUBLIC_ANVIL_PAYER
      : process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_DEMO_PRIVATE_KEY,
  );
