// lib/quests.ts
// Each quest maps a UI card -> the real on-chain call the user signs -> the event
// the backend looks for when verifying. `actionLabel` matches the bytes32 emitted
// by ArcHubActions.ActionCompleted.
import { parseEther } from "viem";
import { CONTRACTS, ACTIONS_ABI, SWAP_ROUTER_ABI } from "./contracts";

export type QuestVerify =
  | { kind: "action"; actionLabel: string }   // ArcHubActions.ActionCompleted(user, label)
  | { kind: "swap" }                            // SwapRouter.Swapped(user, ...)
  | { kind: "badge" };                          // BadgeNFT.BadgeMinted(user, ...)

export interface QuestDef {
  key: string;
  title: string;
  desc: string;
  xp: number;
  txType: string;
  // on-chain call the user signs from their wallet:
  call: { address: `0x${string}`; abi: readonly unknown[]; fn: string; args?: unknown[]; valueEth?: string } | null;
  verify: QuestVerify;
}

export const QUESTS: QuestDef[] = [
  {
    key: "claim_faucet", title: "Claim Faucet", desc: "Sign the on-chain faucet check-in.", xp: 20, txType: "FAUCET",
    call: { address: CONTRACTS.actions, abi: ACTIONS_ABI, fn: "claimFaucet" },
    verify: { kind: "action", actionLabel: "FAUCET" },
  },
  {
    key: "bridge_usdc", title: "Bridge USDC", desc: "Send USDC into the ArcHub bridge contract.", xp: 100, txType: "BRIDGE",
    call: { address: CONTRACTS.actions, abi: ACTIONS_ABI, fn: "bridge", valueEth: "0.1" },
    verify: { kind: "action", actionLabel: "BRIDGE" },
  },
  {
    key: "first_swap", title: "Complete First Swap", desc: "Swap test tokens on the DEX.", xp: 50, txType: "SWAP",
    call: null, // handled by the Swap page (approve + swap flow)
    verify: { kind: "swap" },
  },
  {
    key: "stake_usdc", title: "Stake USDC", desc: "Stake USDC and earn yield.", xp: 150, txType: "STAKE",
    call: { address: CONTRACTS.actions, abi: ACTIONS_ABI, fn: "stake", valueEth: "0.1" },
    verify: { kind: "action", actionLabel: "STAKE" },
  },
  {
    key: "mint_first_nft", title: "Mint First NFT", desc: "Mint your first badge (real mint tx).", xp: 75, txType: "MINT_BADGE",
    call: null, // handled by the NFT page (voucher claim flow)
    verify: { kind: "badge" },
  },
  {
    key: "daily_check_in", title: "Daily Check-In", desc: "On-chain daily check-in.", xp: 20, txType: "CHECK_IN",
    call: { address: CONTRACTS.actions, abi: ACTIONS_ABI, fn: "checkIn" },
    verify: { kind: "action", actionLabel: "CHECK_IN" },
  },
];

export function questValue(q: QuestDef): bigint | undefined {
  return q.call?.valueEth ? parseEther(q.call.valueEth) : undefined;
}
