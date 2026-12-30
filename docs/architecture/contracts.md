# Contract behavior

[SessionKeyValidator](../../contracts/src/SessionKeyValidator.sol) implements [ERC-1271](https://eips.ethereum.org/EIPS/eip-1271). Call the **delegating EOA's address** after delegation. Its address and storage remain the account's own during execution.

## Signature formats

| Payload | Accepted when |
| --- | --- |
| 65 raw bytes in `r \|\| s \|\| v` order | The signer matches `address(this)`. The web demo uses this owner path. |
| `abi.encode(address sessionKey, bytes rawSignature)` | The session key is active for this account and matches the recovered signer. |

The session payload occupies 192 bytes. The validator checks the canonical address padding, dynamic offset, payload length and right padding before reading the signature directly from calldata. Recovery accepts parity 0/1 or 27/28 and requires a canonical low-s signature. Success returns `0x1626ba7e`. Invalid signatures return `0xffffffff`.

## Session keys

[SessionKeyInitializer](../../contracts/src/SessionKeyInitializer.sol) is now an abstract base inherited by the validator. Only the account itself can call the following functions.

- `authorizeSessionKey(key, expiry)` updates an individual key.
- `initialize(keys, expiries)` applies a batch of matching lengths atomically.
- `revokeSessionKey(key)` clears the entry.

The original mapping remains keyed by delegator and session key. Zero expiry is inactive. An authorized key remains valid at its exact expiry timestamp. A zero key address is rejected.

Key management requires an authenticated self-call. An arbitrary external initializer or a multicall cannot set keys on a delegated account. The UI's owner signature requires no key initialization.

## Deployment and migration

[Deploy.s.sol](../../contracts/script/Deploy.s.sol) deploys only the validator. The old standalone initializer ABI is retired. To use a previously configured test network, deploy the new validator, update its configured address and generate a new authorization. Existing deployments and delegations do not change when the source changes.

Use `forge test --root contracts` for self-call authorization, isolation, expiry, revocation, delegation and malformed inputs. Use `npm run test:anvil` for the actual viem and JSON-RPC round trip. See [setup](../getting-started.md) for prerequisites.
