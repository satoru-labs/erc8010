// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {SessionKeyValidator} from "../src/SessionKeyValidator.sol";
import {SessionKeyInitializer} from "../src/SessionKeyInitializer.sol";
import {ERC1271_MAGIC_VALUE} from "../src/interfaces/IERC1271.sol";

/// @notice Exercise the actual delegated account, including the initialization
///         calldata. The TypeScript/Anvil tests cover the off-chain wrapper.
contract Erc8010VerificationTest is Test {
    SessionKeyValidator validator;
    SessionKeyValidator account;
    uint256 constant OWNER = 0xABC;
    uint256 constant SESSION = 0xDEF;
    address[] keys;
    uint256[] expiries;

    function setUp() public {
        validator = new SessionKeyValidator();
        account = SessionKeyValidator(vm.addr(OWNER));
        keys.push(vm.addr(SESSION));
        keys.push(vm.addr(0xBABE));
        expiries.push(block.timestamp + 1 days);
        expiries.push(block.timestamp + 2 days);
    }

    function test_PreSignedMessageValidAfterDelegationAndInitialization() public {
        bytes32 digest = keccak256("hello ERC-8010");
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(SESSION, digest);
        bytes memory signature = abi.encode(keys[0], abi.encodePacked(r, s, v));
        bytes memory initData = abi.encodeCall(SessionKeyInitializer.initialize, (keys, expiries));
        assertEq(address(account).code.length, 0);

        vm.signAndAttachDelegation(address(validator), OWNER);
        assertEq(account.isValidSignature(digest, signature), bytes4(0xffffffff));
        vm.prank(address(account));
        (bool ok,) = address(account).call(initData);
        assertTrue(ok);
        assertEq(account.isValidSignature(digest, signature), ERC1271_MAGIC_VALUE);
        assertEq(account.sessionKeyExpiry(address(account), keys[1]), expiries[1]);
        assertEq(validator.sessionKeyExpiry(address(account), keys[0]), 0);
    }

    function test_DifferentAccountsUseIndependentStorage() public {
        vm.signAndAttachDelegation(address(validator), OWNER);
        vm.signAndAttachDelegation(address(validator), 0xBBB);
        SessionKeyValidator other = SessionKeyValidator(vm.addr(0xBBB));
        vm.prank(address(account));
        account.initialize(keys, expiries);
        assertEq(account.sessionKeyExpiry(address(account), keys[0]), expiries[0]);
        assertEq(other.sessionKeyExpiry(address(other), keys[0]), 0);
        assertEq(other.sessionKeyExpiry(address(account), keys[0]), 0);
    }

    function test_BatchRequiresSelfCall() public {
        vm.signAndAttachDelegation(address(validator), OWNER);
        vm.expectRevert(SessionKeyInitializer.OnlySelf.selector);
        account.initialize(keys, expiries);
    }

    function test_BatchRequiresMatchingLengths() public {
        vm.signAndAttachDelegation(address(validator), OWNER);
        expiries.pop();
        vm.prank(address(account));
        vm.expectRevert(SessionKeyInitializer.LengthMismatch.selector);
        account.initialize(keys, expiries);
    }

    function test_ZeroKeyRevertsEntireBatch() public {
        vm.signAndAttachDelegation(address(validator), OWNER);
        keys[1] = address(0);
        vm.prank(address(account));
        vm.expectRevert(SessionKeyInitializer.InvalidSessionKey.selector);
        account.initialize(keys, expiries);
        assertEq(account.sessionKeyExpiry(address(account), keys[0]), 0);
    }
}
