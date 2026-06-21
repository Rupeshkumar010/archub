// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title ArcHubActions
/// @notice One on-chain target for the faucet/bridge/stake/check-in quests. Every
///         function emits ActionCompleted, which the backend reads to verify a quest.
/// @dev On Arc, USDC is the NATIVE gas token, so `bridge`/`stake` are payable and move
///      real native USDC. The backend awards XP only after reading the matching event.
contract ArcHubActions is ReentrancyGuard {
    event ActionCompleted(address indexed user, bytes32 indexed action, uint256 value);

    mapping(address => uint256) public stakeOf;
    uint256 public totalStaked;

    function claimFaucet() external {
        emit ActionCompleted(msg.sender, "FAUCET", 0);
    }

    function checkIn() external {
        emit ActionCompleted(msg.sender, "CHECK_IN", 0);
    }

    function bridge() external payable {
        require(msg.value > 0, "send USDC");
        emit ActionCompleted(msg.sender, "BRIDGE", msg.value);
    }

    function stake() external payable {
        require(msg.value > 0, "send USDC");
        stakeOf[msg.sender] += msg.value;
        totalStaked += msg.value;
        emit ActionCompleted(msg.sender, "STAKE", msg.value);
    }

    function unstake(uint256 amount) external nonReentrant {
        require(stakeOf[msg.sender] >= amount, "insufficient");
        stakeOf[msg.sender] -= amount;
        totalStaked -= amount;
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "transfer failed");
    }
}
