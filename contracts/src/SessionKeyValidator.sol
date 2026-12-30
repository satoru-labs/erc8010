// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {SessionKeyInitializer} from "./SessionKeyInitializer.sol";
import {IERC1271, ERC1271_MAGIC_VALUE} from "./interfaces/IERC1271.sol";

/// @notice ERC-1271 validator for EIP-7702 accounts. The delegating EOA signs
///         directly. A session key must be authorized in the EOA's storage.
contract SessionKeyValidator is IERC1271, SessionKeyInitializer {
    bytes4 private constant INVALID = 0xffffffff;
    // EIP-2 canonical signatures have s at most half the curve order.
    uint256 private constant MAX_S = 0x7fffffffffffffffffffffffffffffff5d576e7357a4501ddfe92f46681b20a0;

    /// @param signature Raw 65-byte owner signature or abi.encode(sessionKey, rawSignature).
    function isValidSignature(bytes32 hash, bytes calldata signature) external view returns (bytes4) {
        if (signature.length == 65) {
            return _recoverSigner(hash, signature) == address(this) ? ERC1271_MAGIC_VALUE : INVALID;
        }

        // Check the canonical ABI layout before slicing. Malformed bytes should
        // yield an invalid result without reverting or allocating dynamic memory.
        if (signature.length != 192) return INVALID;
        address key;
        bool canonical;
        assembly ("memory-safe") {
            let start := signature.offset
            key := calldataload(start)
            // The address is right-aligned, r || s || v is left-aligned.
            let padding := or(shr(160, key), shl(8, calldataload(add(start, 160))))
            let offset := calldataload(add(start, 32))
            let length := calldataload(add(start, 64))
            canonical := and(iszero(padding), and(eq(offset, 64), eq(length, 65)))
        }
        if (!canonical || key == address(0)) return INVALID;
        (bool authorized,) = isSessionKeyAuthorized(address(this), key);
        if (!authorized) return INVALID;

        return _recoverSigner(hash, signature[96:161]) == key ? ERC1271_MAGIC_VALUE : INVALID;
    }

    /// @dev Both call sites pass exactly 65 bytes, in r || s || v order.
    function _recoverSigner(bytes32 hash, bytes calldata sig) private pure returns (address) {
        bytes32 r;
        bytes32 s;
        uint8 v;
        assembly ("memory-safe") {
            r := calldataload(sig.offset)
            s := calldataload(add(sig.offset, 32))
            v := byte(0, calldataload(add(sig.offset, 64)))
        }
        if (v < 2) v += 27;
        if ((v != 27 && v != 28) || uint256(s) > MAX_S) return address(0);
        return ecrecover(hash, v, r, s);
    }
}
