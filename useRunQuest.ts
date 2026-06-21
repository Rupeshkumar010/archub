// hooks/useRunQuest.ts
// Flow: user signs a REAL tx -> we wait for confirmation -> server re-reads the tx
// on-chain and awards XP. The button is disabled until each step resolves, so there
// is no "just claim" — XP only moves after a confirmed transaction.
"use client";
import { useState } from "react";
import { useAccount, useWriteContract, usePublicClient } from "wagmi";
import { type QuestDef, questValue } from "@/lib/quests";

type Phase = "idle" | "signing" | "confirming" | "verifying" | "done" | "error";

export function useRunQuest() {
  const { address } = useAccount();
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient();
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);

  async function run(quest: QuestDef) {
    if (!address || !publicClient || !quest.call) return null;
    setError(null);
    try {
      // 1) user signs a real transaction from their wallet
      setPhase("signing");
      const hash = await writeContractAsync({
        address: quest.call.address,
        abi: quest.call.abi as never,
        functionName: quest.call.fn as never,
        args: (quest.call.args ?? []) as never,
        value: questValue(quest),
      });

      // 2) wait for the chain to confirm it
      setPhase("confirming");
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      if (receipt.status !== "success") throw new Error("Transaction reverted on-chain.");

      // 3) server independently verifies the tx and awards XP
      setPhase("verifying");
      const res = await fetch("/api/quests/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ address, questKey: quest.key, txHash: hash }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Verification failed.");

      setPhase("done");
      return data as { awardedXp: number; totalXp: number; xpTxHash: string };
    } catch (e: unknown) {
      setPhase("error");
      setError(e instanceof Error ? e.message : "Something went wrong.");
      return null;
    }
  }

  return { run, phase, error, reset: () => { setPhase("idle"); setError(null); } };
}
