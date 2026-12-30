# Running the demo

Use Node.js 24 (minimum 22.18) and run `npm ci` in the repository root. The frontend uses a static Next.js export. All signing happens in the browser.

## Choose an environment

| Environment | Command | Delegation state | Gas payer |
| --- | --- | --- | --- |
| Browser (default) | `npm run dev` | In-memory Prague EVM, reset per run | Ephemeral account with simulated funds |
| Local Anvil | `npm run demo:local` | Isolated Anvil process | Unlocked Anvil account |
| MegaETH Testnet (opt-in) | `npm run dev` with local settings below | Persists on testnet | Disposable testnet account |

Visit [the demo](http://localhost:3000/demo). The account signing the message and EIP-7702 authorization is generated for that run. Do not fund it. Restarting the page cannot undo an RPC transaction.

## Browser and static hosting

No environment file is required. The browser loads the signing code on the first action and the EVM when wrapping. The VM runs the compiled validator, including ERC-1271 signature checks. A local hash identifies a VM transaction and has no public explorer link.

```sh
npm run build
npm start
```

Serve the generated `out/` directory with clean HTML URLs. Set `PORT` to change the local preview port. The production export defaults to the browser EVM.

## Anvil and contract development

Install [Foundry](https://getfoundry.sh/) with Forge and Anvil on your PATH. CI uses v1.7.1. Initialize the pinned forge-std submodule once.

```sh
git submodule update --init --recursive
npm run demo:local
```

The launcher builds the contracts, starts Prague Anvil on a free loopback port, deploys the validator and starts Next.js. It leaves existing nodes alone and closes its node when the dev server exits. Pass `-- --port 3100` to select another Next.js port.

After a contract change, run `npm run validator:sync`. This writes the deployed runtime code from the Forge artifact to [validator-bytecode.ts](../lib/validator-bytecode.ts). Run `node scripts/validator.mjs --check` after compiling to check for drift.

## MegaETH Testnet

Use this mode only on a trusted local development machine. Configure `.env.local` using [.env.example](../.env.example).

- Set `NEXT_PUBLIC_DEMO_NETWORK=megaeth` and `NEXT_PUBLIC_VALIDATOR_ADDRESS` to a deployment of the **current** validator on chain 6343. Earlier deployments lack the owner-signature path and self-call restrictions.
- Optionally set `NEXT_PUBLIC_MEGAETH_RPC` to a compatible RPC. The endpoint must support EIP-7702 authorizations in `eth_call` and type-4 transactions.
- To enable step 4 during local development, set `NEXT_PUBLIC_DEMO_PRIVATE_KEY` to a disposable testnet gas payer. This account pays gas and never signs the delegation. All `NEXT_PUBLIC_*` values are visible to visitors. Keep deployment credentials and real wallets out of the frontend.

The production build disables the private-key payer. Never expose a development server containing that variable. The Foundry deployment script takes a separate shell-only `PRIVATE_KEY`. A Git push does not update a deployed validator.

## Verification

Run from the repository root.

```sh
npm run lint -- --max-warnings=0
npm run typecheck
npm test
forge fmt --check --root contracts
forge test --root contracts -vvv
node scripts/validator.mjs --check
npm run test:anvil
npm run build
npm run test:web
```

The browser test uses an installed Google Chrome, checks the default export in a narrow viewport and blocks external requests. The Anvil tests spawn their own nodes independently of the configured RPC.
