// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {SessionKeyInitializer} from "../src/SessionKeyInitializer.sol";
import {SessionKeyValidator} from "../src/SessionKeyValidator.sol";
import {ERC1271_MAGIC_VALUE} from "../src/interfaces/IERC1271.sol";

contract Eip7702DelegationTest is Test {
    uint256 constant OWNER = 0xABC;
    uint256 constant SESSION = 0xDEF;
    SessionKeyValidator validator;
    SessionKeyValidator account;
    address sessionKey;

    function setUp() public {
        validator = new SessionKeyValidator();
        account = SessionKeyValidator(vm.addr(OWNER));
        sessionKey = vm.addr(SESSION);
        vm.signAndAttachDelegation(address(validator), OWNER);
    }

    function test_DelegatedAccountValidatesItsOwnMessage() public view {
        bytes32 digest = keccak256("demo message");
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(OWNER, digest);
        bytes memory signature = abi.encodePacked(r, s, v);

        assertEq(account.isValidSignature(digest, signature), ERC1271_MAGIC_VALUE);
        assertEq(account.isValidSignature(digest, abi.encodePacked(r, s, v - 27)), ERC1271_MAGIC_VALUE);
        assertEq(account.isValidSignature(keccak256("other"), signature), bytes4(0xffffffff));
        assertEq(validator.isValidSignature(digest, signature), bytes4(0xffffffff));
    }

    function test_OnlyDelegatorCanManageKeys() public {
        uint256 expiry = block.timestamp + 1 days;
        vm.expectRevert(SessionKeyInitializer.OnlySelf.selector);
        account.authorizeSessionKey(sessionKey, expiry);
        vm.prank(address(account));
        account.authorizeSessionKey(sessionKey, expiry);
        vm.expectRevert(SessionKeyInitializer.OnlySelf.selector);
        account.revokeSessionKey(sessionKey);
        assertEq(account.sessionKeyExpiry(address(account), sessionKey), expiry);
        vm.prank(address(account));
        account.revokeSessionKey(sessionKey);
        assertEq(account.sessionKeyExpiry(address(account), sessionKey), 0);
    }

    function test_SignAndAttachDelegation() public view {
        assertEq(address(account).code, abi.encodePacked(hex"ef0100", address(validator)));
    }

    function test_DelegatedValidationViaErc1271() public {
        vm.prank(address(account));
        account.authorizeSessionKey(sessionKey, block.timestamp + 1 days);
        bytes32 digest = keccak256("EIP-7702 delegation flow");
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(SESSION, digest);
        bytes memory raw = abi.encodePacked(r, s, v);
        assertEq(account.isValidSignature(digest, raw), bytes4(0xffffffff));
        assertEq(account.isValidSignature(digest, abi.encode(sessionKey, raw)), ERC1271_MAGIC_VALUE);
    }

    function test_DelegationCanBeRemoved() public {
        vm.signAndAttachDelegation(address(0), OWNER);
        assertEq(address(account).code.length, 0);
    }
}
