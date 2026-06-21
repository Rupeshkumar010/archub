// lib/contracts.ts
// Fill these in after you deploy the contracts to Arc Testnet (see README).
const env = (k: string) => (process.env[k] || "0x0000000000000000000000000000000000000000") as `0x${string}`;

export const CONTRACTS = {
  xpManager: env("NEXT_PUBLIC_XP_MANAGER_ADDRESS"),
  badgeNft: env("NEXT_PUBLIC_BADGE_NFT_ADDRESS"),
  actions: env("NEXT_PUBLIC_ACTIONS_ADDRESS"),
  swapRouter: env("NEXT_PUBLIC_SWAP_ROUTER_ADDRESS"),
  tokenA: env("NEXT_PUBLIC_TOKEN_A_ADDRESS"),
  tokenB: env("NEXT_PUBLIC_TOKEN_B_ADDRESS"),
};

export const XP_MANAGER_ABI = [
  { type: "function", name: "addXP", stateMutability: "nonpayable", inputs: [{ name: "user", type: "address" }, { name: "amount", type: "uint256" }], outputs: [] },
  { type: "function", name: "getXP", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256" }] },
] as const;

export const ACTIONS_ABI = [
  { type: "event", name: "ActionCompleted", inputs: [{ name: "user", type: "address", indexed: true }, { name: "action", type: "bytes32", indexed: true }, { name: "value", type: "uint256", indexed: false }] },
  { type: "function", name: "claimFaucet", stateMutability: "nonpayable", inputs: [], outputs: [] },
  { type: "function", name: "checkIn", stateMutability: "nonpayable", inputs: [], outputs: [] },
  { type: "function", name: "bridge", stateMutability: "payable", inputs: [], outputs: [] },
  { type: "function", name: "stake", stateMutability: "payable", inputs: [], outputs: [] },
  { type: "function", name: "unstake", stateMutability: "nonpayable", inputs: [{ name: "amount", type: "uint256" }], outputs: [] },
  { type: "function", name: "stakeOf", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ type: "uint256" }] },
] as const;

export const SWAP_ROUTER_ABI = [
  { type: "event", name: "Swapped", inputs: [{ name: "user", type: "address", indexed: true }, { name: "tokenIn", type: "address", indexed: false }, { name: "tokenOut", type: "address", indexed: false }, { name: "amountIn", type: "uint256", indexed: false }, { name: "amountOut", type: "uint256", indexed: false }] },
  { type: "function", name: "swap", stateMutability: "nonpayable", inputs: [{ name: "tokenIn", type: "address" }, { name: "tokenOut", type: "address" }, { name: "amountIn", type: "uint256" }], outputs: [{ type: "uint256" }] },
] as const;

export const ERC20_ABI = [
  { type: "function", name: "approve", stateMutability: "nonpayable", inputs: [{ name: "spender", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ type: "bool" }] },
  { type: "function", name: "allowance", stateMutability: "view", inputs: [{ name: "owner", type: "address" }, { name: "spender", type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "balanceOf", stateMutability: "view", inputs: [{ name: "account", type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "faucet", stateMutability: "nonpayable", inputs: [{ name: "amount", type: "uint256" }], outputs: [] },
] as const;

export const BADGE_ABI = [
  { type: "event", name: "BadgeMinted", inputs: [{ name: "user", type: "address", indexed: true }, { name: "tokenId", type: "uint256", indexed: true }, { name: "badgeName", type: "string", indexed: false }] },
  { type: "function", name: "claim", stateMutability: "nonpayable", inputs: [{ name: "badgeName", type: "string" }, { name: "deadline", type: "uint256" }, { name: "signature", type: "bytes" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "hasBadge", stateMutability: "view", inputs: [{ name: "user", type: "address" }, { name: "badgeName", type: "string" }], outputs: [{ type: "bool" }] },
] as const;
