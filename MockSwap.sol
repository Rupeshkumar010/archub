// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @notice Testnet-only ERC20 with an open faucet so users have something to swap.
contract MockERC20 is ERC20 {
    constructor(string memory n, string memory s) ERC20(n, s) {}

    /// @dev TESTNET ONLY — anyone can mint. Never deploy this to mainnet.
    function faucet(uint256 amount) external {
        _mint(msg.sender, amount);
    }
}

/// @notice Minimal mock DEX. Real user-signed swap tx that emits Swapped.
/// @dev Pre-fund the router with tokenOut liquidity. Rate is a flat 1:1 for the demo.
contract MockSwapRouter {
    using SafeERC20 for IERC20;

    event Swapped(address indexed user, address tokenIn, address tokenOut, uint256 amountIn, uint256 amountOut);

    function swap(address tokenIn, address tokenOut, uint256 amountIn) external returns (uint256 amountOut) {
        require(amountIn > 0, "zero amount");
        IERC20(tokenIn).safeTransferFrom(msg.sender, address(this), amountIn);
        amountOut = amountIn; // mock 1:1
        IERC20(tokenOut).safeTransfer(msg.sender, amountOut);
        emit Swapped(msg.sender, tokenIn, tokenOut, amountIn, amountOut);
    }
}
