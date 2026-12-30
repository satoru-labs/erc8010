// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {SessionKeyValidator} from "../src/SessionKeyValidator.sol";

/// @title Deploy
/// @notice Deploy script for the ERC-8010 demo validator.
contract Deploy is Script {
    function run() public {
        uint256 deployerKey = vm.envUint("PRIVATE_KEY");

        vm.startBroadcast(deployerKey);

        SessionKeyValidator validator = new SessionKeyValidator();
        console.log("SessionKeyValidator deployed at:", address(validator));

        vm.stopBroadcast();

        console.log("\n--- Deployment Summary ---");
        console.log("Chain ID:", block.chainid);
        console.log("Deployer:", vm.addr(deployerKey));
        console.log("Validator:", address(validator));
    }
}
