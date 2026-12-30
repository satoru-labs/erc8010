# Technology stack

| Area | Implementation |
| --- | --- |
| UI | Next.js 16 static export, React 19, TypeScript, Tailwind CSS, Base UI and shadcn components |
| Web3 | viem v2 for EIP-191 signing, ERC-8010 wrappers, EIP-7702 authorizations and verification |
| Default runtime | EthereumJS VM with the Prague hardfork and an isolated in-memory state |
| Optional RPC | Anvil on chain 31337 or MegaETH Testnet on chain 6343 |
| Contracts | Solidity 0.8.28, Foundry, optimizer and via-IR |
| Tests | Node's test runner, Foundry, Anvil and Playwright with installed Chrome |

See [package.json](../../package.json), [package-lock.json](../../package-lock.json) and [foundry.toml](../../contracts/foundry.toml) for versions. CI uses Node.js 24 and npm. The [setup guide](../getting-started.md) lists the commands.
