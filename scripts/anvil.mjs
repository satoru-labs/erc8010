import { execFileSync, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { createClient, http } from "viem";
import { deployContract, getAddresses, waitForTransactionReceipt } from "viem/actions";
import { foundry } from "viem/chains";

// Use a separate loopback node and ephemeral port for every run. Never reuse a
// running user's RPC, .env key or network for integration tests.
export async function startAnvil() {
  execFileSync("forge", ["build", "--root", "contracts", "--quiet"], { stdio: "inherit" });
  const artifact = JSON.parse(
    readFileSync("contracts/out/SessionKeyValidator.sol/SessionKeyValidator.json", "utf8"),
  );
  const node = spawn("anvil", ["--host", "127.0.0.1", "--port", "0", "--hardfork", "prague"], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  const stop = () => node.kill();
  process.once("exit", stop);
  node.once("exit", () => process.off("exit", stop));
  try {
    const rpc = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Anvil startup timed out")), 15000).unref();
      const lines = createInterface({ input: node.stdout });
      lines.on("line", (line) => {
        const address = line.match(/Listening on (127\.0\.0\.1:\d+)/);
        if (address) {
          clearTimeout(timer);
          resolve("http://" + address[1]);
        }
      });
      node.once("error", reject);
      node.once("exit", () => {
        clearTimeout(timer);
        reject(new Error("Anvil exited before listening"));
      });
    });
    const client = createClient({ chain: foundry, transport: http(rpc), pollingInterval: 100 });
    const [payer] = await getAddresses(client);
    const hash = await deployContract(client, {
      account: payer,
      abi: artifact.abi,
      bytecode: artifact.bytecode.object,
    });
    const { contractAddress: validator, status } = await waitForTransactionReceipt(client, {
      hash,
    });
    if (status !== "success" || !validator) throw new Error("Validator deployment failed");
    return { rpc, client, validator, payer, stop };
  } catch (error) {
    stop();
    throw error;
  }
}
