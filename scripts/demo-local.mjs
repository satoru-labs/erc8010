import { spawn } from "node:child_process";
import { once } from "node:events";
import { startAnvil } from "./anvil.mjs";

const { rpc, payer, validator, stop } = await startAnvil();
console.log(`Anvil at ${rpc} · SessionKeyValidator ${validator}`);
const next = spawn("next", ["dev", "--hostname", "127.0.0.1", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: {
    ...process.env,
    NEXT_PUBLIC_ANVIL_RPC: rpc,
    NEXT_PUBLIC_ANVIL_PAYER: payer,
    NEXT_PUBLIC_VALIDATOR_ADDRESS: validator,
    NEXT_PUBLIC_DEMO_PRIVATE_KEY: "",
  },
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => next.kill(signal));
}
try {
  const [code] = await once(next, "exit");
  process.exitCode = code ?? 0;
} finally {
  stop();
}
