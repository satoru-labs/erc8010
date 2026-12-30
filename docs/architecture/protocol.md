# ERC-8010 wrapper and verification

This demo targets [viem's ERC-8010 implementation](https://github.com/wevm/viem/blob/viem%402.58.16/src/utils/signature/serializeErc8010Signature.ts). ERC-8010 is a draft. Pin the codec when exchanging signatures between implementations.

## Wire format

```text
wrapped = inner_signature || context || uint256(context.length) || MAGIC
context = abi.encode((chainId, delegate, nonce, yParity, r, s), initTo, initData)
```

| Field | Length in the default demo | Meaning |
| --- | ---: | --- |
| Inner signature | 65 bytes | The temporary owner's EIP-191 signature. Other validators may require a different payload. |
| Context | 288 bytes | Six static authorization words, initializer address, dynamic bytes offset and empty bytes length. Non-empty calldata adds its padded size. |
| Length | 32 bytes | Big-endian unsigned byte count for the context. |
| MAGIC | 32 bytes | `0x8010` repeated 16 times. |

A default wrapper occupies **417 bytes**. The repository's old four-byte length and nested authorization bytes are incompatible with this layout. Recreate old demo signatures.

[lib/erc8010.ts](../../lib/erc8010.ts) delegates serialization and parsing to viem. Truncated or malformed marked inputs fail validation. The demo includes no initializer calldata. The generic codec can also encode an initializer address and data for validators that support it.

## Verification

1. Ordinary signatures use viem's standard verification path. Marked wrappers must parse successfully.
2. Pass the complete wrapper and message digest to viem. When the account's code matches `0xef0100 || delegate`, viem calls the account's [ERC-1271](https://eips.ethereum.org/EIPS/eip-1271) method directly.
3. Before delegation, viem checks the signed authorization and uses a multicall under `eth_call` to simulate [EIP-7702](https://eips.ethereum.org/EIPS/eip-7702) and call `isValidSignature`. The expected ABI-decoded result is `0x1626ba7e`.
4. Local ECDSA recovery is a separate comparison. A successful recovery cannot convert a failed contract check into a passing one.

The [data flow](./data-flow.md) explains the in-memory and RPC execution modes.
