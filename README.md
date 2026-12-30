# ERC-8010 demo

[Try the demo](https://8010.vanish.codes/demo) · [How it works](./docs/architecture/data-flow.md) · [Setup and testing](./docs/getting-started.md)

Sign a message before an EIP-7702 account delegates to a contract. Verify the wrapped signature in a simulation, apply the delegation, then verify the **same bytes** through ERC-1271. A separate ECDSA check shows which account signed the message.

## Quick start

Use Node.js 24 (minimum 22.18) and npm.

```sh
npm ci
npm run dev
```

Open [localhost:3000/demo](http://localhost:3000/demo). The default demo uses a fresh Prague EVM in the browser. It works without an extension, private key configuration, external RPC or real funds. Restarting the demo discards the local chain state.

For a separate Anvil node, install Foundry and run the following from the repository root.

```sh
git submodule update --init --recursive
npm run demo:local
```

This compiles and deploys the validator to an isolated loopback node. Stop the process with Ctrl+C.

## Checks

```sh
npm run lint
npm run typecheck
npm test
forge test --root contracts
npm run test:anvil
npm run build
npm run test:web  # requires Chrome
npm start         # serves the static export in out/
```

After changing the Solidity implementation, run `npm run validator:sync` and commit the refreshed browser bytecode. CI compares it to a clean Foundry build.

## Implementation

- [Wrapper format](./docs/architecture/protocol.md) follows the ERC-8010 draft implementation in the locked viem release.
- [Contracts](./docs/architecture/contracts.md) describes owner signatures, self-managed session keys and expiry.
- [Execution modes](./docs/getting-started.md) covers the browser, Anvil and optional MegaETH Testnet setup.
- [Engineering notes](./docs/README.md) lists the stack and conventions.

This is an educational demo. Use disposable test accounts only. Any key previously distributed with the demo must be treated as public.

## License

MIT
