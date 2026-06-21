// app/api/quests/verify/route.ts
// THE TRUST BOUNDARY. The client cannot grant itself XP. This route:
//   1. refuses a txHash that was already claimed (idempotent)
//   2. fetches the tx + receipt from Arc Testnet RPC
//   3. confirms it succeeded AND was sent BY this user TO the expected contract
//   4. confirms the expected event/topic is present in the logs
//   5. only then has the relayer call XPManager.addXP on-chain
import { NextResponse } from "next/server";
import {
  createPublicClient, createWalletClient, http, getAddress,
  parseEventLogs, stringToHex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { arcTestnet } from "@/lib/chains";
import { CONTRACTS, XP_MANAGER_ABI, ACTIONS_ABI, SWAP_ROUTER_ABI, BADGE_ABI } from "@/lib/contracts";
import { QUESTS } from "@/lib/quests";
import { prisma } from "@/lib/prisma";

const publicClient = createPublicClient({ chain: arcTestnet, transport: http() });

function relayer() {
  const pk = process.env.RELAYER_PRIVATE_KEY as `0x${string}`;
  const account = privateKeyToAccount(pk);
  return createWalletClient({ account, chain: arcTestnet, transport: http() });
}

export async function POST(req: Request) {
  try {
    const { address, questKey, txHash } = await req.json();
    if (!address || !questKey || !txHash) {
      return NextResponse.json({ error: "Missing fields." }, { status: 400 });
    }
    const user = getAddress(address);
    const quest = QUESTS.find((q) => q.key === questKey);
    if (!quest) return NextResponse.json({ error: "Unknown quest." }, { status: 400 });

    // 1) idempotency — a tx can only be claimed once
    const seen = await prisma.transaction.findUnique({ where: { txHash } });
    if (seen) return NextResponse.json({ error: "This transaction was already claimed." }, { status: 409 });

    // 2) fetch tx + receipt
    const [tx, receipt] = await Promise.all([
      publicClient.getTransaction({ hash: txHash }),
      publicClient.getTransactionReceipt({ hash: txHash }),
    ]);

    // 3) basic integrity
    if (receipt.status !== "success") return NextResponse.json({ error: "Transaction did not succeed." }, { status: 400 });
    if (getAddress(tx.from) !== user) return NextResponse.json({ error: "Transaction was not sent by this wallet." }, { status: 403 });

    // 4) event/target checks per quest type
    let valid = false;
    if (quest.verify.kind === "action") {
      if (!receipt.to || getAddress(receipt.to) !== getAddress(CONTRACTS.actions))
        return NextResponse.json({ error: "Wrong target contract." }, { status: 400 });
      const logs = parseEventLogs({ abi: ACTIONS_ABI, logs: receipt.logs, eventName: "ActionCompleted" });
      const wantAction = stringToHex(quest.verify.actionLabel, { size: 32 });
      valid = logs.some((l) => getAddress(l.args.user) === user && l.args.action === wantAction);
    } else if (quest.verify.kind === "swap") {
      if (!receipt.to || getAddress(receipt.to) !== getAddress(CONTRACTS.swapRouter))
        return NextResponse.json({ error: "Wrong target contract." }, { status: 400 });
      const logs = parseEventLogs({ abi: SWAP_ROUTER_ABI, logs: receipt.logs, eventName: "Swapped" });
      valid = logs.some((l) => getAddress(l.args.user) === user);
    } else if (quest.verify.kind === "badge") {
      if (!receipt.to || getAddress(receipt.to) !== getAddress(CONTRACTS.badgeNft))
        return NextResponse.json({ error: "Wrong target contract." }, { status: 400 });
      const logs = parseEventLogs({ abi: BADGE_ABI, logs: receipt.logs, eventName: "BadgeMinted" });
      valid = logs.some((l) => getAddress(l.args.user) === user);
    }
    if (!valid) return NextResponse.json({ error: "Quest action not found in this transaction." }, { status: 400 });

    // 5) award XP on-chain via the relayer (authorized on XPManager)
    const xpTxHash = await relayer().writeContract({
      address: CONTRACTS.xpManager,
      abi: XP_MANAGER_ABI,
      functionName: "addXP",
      args: [user, BigInt(quest.xp)],
    });

    // 6) persist (idempotent via unique txHash) and recompute totals
    const dbUser = await prisma.user.upsert({
      where: { walletAddress: user }, update: {}, create: { walletAddress: user },
    });
    await prisma.transaction.create({
      data: { userId: dbUser.id, type: quest.txType as never, txHash, status: "CONFIRMED", xpAwarded: quest.xp },
    });
    await prisma.xpLog.create({
      data: { userId: dbUser.id, amount: quest.xp, reason: quest.title, refType: quest.txType as never, refId: txHash },
    });
    const agg = await prisma.xpLog.aggregate({ where: { userId: dbUser.id }, _sum: { amount: true } });
    const totalXp = agg._sum.amount ?? 0;
    await prisma.user.update({ where: { id: dbUser.id }, data: { xp: totalXp } });

    return NextResponse.json({ awardedXp: quest.xp, totalXp, xpTxHash });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Verification error.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
