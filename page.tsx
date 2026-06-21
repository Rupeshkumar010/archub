// app/swap/page.tsx
// The Swap section you couldn't see. This is a REAL two-step on-chain swap:
//   1. approve the router to spend tokenIn
//   2. call router.swap(...) — a real tx that emits Swapped
// Then it verifies the swap quest (server reads the Swapped event -> awards XP).
"use client";
import { useState } from "react";
import { useAccount, useWriteContract, usePublicClient } from "wagmi";
import { parseEther, formatEther } from "viem";
import { NetworkGate } from "@/components/NetworkGate";
import { CONTRACTS, ERC20_ABI, SWAP_ROUTER_ABI } from "@/lib/contracts";

const TOKENS = [
  { symbol: "tUSDX", address: CONTRACTS.tokenA },
  { symbol: "tARC", address: CONTRACTS.tokenB },
];

export default function SwapPage() {
  const { address } = useAccount();
  const publicClient = usePublicClient();
  const { writeContractAsync } = useWriteContract();

  const [inIdx, setInIdx] = useState(0);
  const [outIdx, setOutIdx] = useState(1);
  const [amount, setAmount] = useState("");
  const [phase, setPhase] = useState<string>("idle");
  const [msg, setMsg] = useState<string | null>(null);

  const tokenIn = TOKENS[inIdx];
  const tokenOut = TOKENS[outIdx];

  async function doSwap() {
    if (!address || !publicClient || !amount) return;
    setMsg(null);
    try {
      const amountWei = parseEther(amount);

      // 1) approve
      setPhase("approving");
      const approveHash = await writeContractAsync({
        address: tokenIn.address, abi: ERC20_ABI, functionName: "approve",
        args: [CONTRACTS.swapRouter, amountWei],
      });
      await publicClient.waitForTransactionReceipt({ hash: approveHash });

      // 2) swap (real tx, emits Swapped)
      setPhase("swapping");
      const swapHash = await writeContractAsync({
        address: CONTRACTS.swapRouter, abi: SWAP_ROUTER_ABI, functionName: "swap",
        args: [tokenIn.address, tokenOut.address, amountWei],
      });
      const receipt = await publicClient.waitForTransactionReceipt({ hash: swapHash });
      if (receipt.status !== "success") throw new Error("Swap reverted.");

      // 3) award XP for the swap quest
      setPhase("verifying");
      const res = await fetch("/api/quests/verify", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ address, questKey: "first_swap", txHash: swapHash }),
      });
      const data = await res.json();
      setPhase("done");
      setMsg(res.ok ? `Swapped ${amount} ${tokenIn.symbol} → ${tokenOut.symbol}. +${data.awardedXp} XP` : data.error);
    } catch (e) {
      setPhase("error");
      setMsg(e instanceof Error ? e.message : "Swap failed.");
    }
  }

  const busy = ["approving", "swapping", "verifying"].includes(phase);

  return (
    <NetworkGate>
      <div className="mx-auto max-w-md">
        <h1 className="mb-1 text-2xl font-semibold">Swap</h1>
        <p className="mb-6 text-white/60">Trade test tokens on Arc Testnet and earn 50 XP on your first swap.</p>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
          <label className="text-xs text-white/50">From</label>
          <div className="mt-1 flex items-center gap-3 rounded-xl border border-white/10 p-3">
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
              placeholder="0.0"
              className="w-full bg-transparent text-2xl outline-none"
            />
            <select value={inIdx} onChange={(e) => setInIdx(+e.target.value)} className="bg-transparent text-sm">
              {TOKENS.map((t, i) => <option key={t.symbol} value={i} className="bg-zinc-900">{t.symbol}</option>)}
            </select>
          </div>

          <div className="my-2 text-center text-white/40">↓</div>

          <label className="text-xs text-white/50">To (mock 1:1 rate)</label>
          <div className="mt-1 flex items-center gap-3 rounded-xl border border-white/10 p-3">
            <input value={amount} readOnly placeholder="0.0" className="w-full bg-transparent text-2xl outline-none text-white/70" />
            <select value={outIdx} onChange={(e) => setOutIdx(+e.target.value)} className="bg-transparent text-sm">
              {TOKENS.map((t, i) => <option key={t.symbol} value={i} className="bg-zinc-900">{t.symbol}</option>)}
            </select>
          </div>

          <button
            onClick={doSwap}
            disabled={busy || !amount || inIdx === outIdx}
            className="mt-4 w-full rounded-xl py-3 font-semibold text-white disabled:opacity-50"
            style={{ background: "linear-gradient(135deg,#6366F1,#8B5CF6,#D946EF)" }}
          >
            {phase === "approving" ? "Approving…" : phase === "swapping" ? "Swapping…" : phase === "verifying" ? "Awarding XP…" : "Swap"}
          </button>

          {msg && <p className="mt-3 text-center text-sm text-white/80">{msg}</p>}
        </div>
      </div>
    </NetworkGate>
  );
}
