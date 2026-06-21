# ArcHub — real, transaction-gated dApp (Arc Testnet)

This is the **working core** of the thing you asked for: connect wallet → force Arc
Testnet → do a **real on-chain transaction per quest** → backend verifies that exact
transaction on-chain → XP is awarded. NFTs are minted by a **real user transaction**
(voucher-gated). No "just claim" anywhere — XP only moves after a confirmed tx.

## Why this can't run inside a chat preview

A real wallet (MetaMask/Rabby/Rainbow) and real Arc Testnet transactions need a browser
wallet extension + deployed contracts + an RPC. That only works once this app is deployed
and opened in your own browser. The earlier clickable demo was a simulation by design.

## Network (verified — Circle's Arc, chain 5042002)

| Field | Value |
|---|---|
| Chain ID | `5042002` |
| RPC | `https://rpc.testnet.arc.network` |
| Native gas token | **USDC** (18 decimals) |
| Explorer | `https://testnet.arcscan.app` |
| Token faucet | `faucet.circle.com` |

## The quest loop (how XP is actually earned)

```
user clicks quest
  → useRunQuest signs a REAL tx to your contract (user pays gas in USDC)
  → wait for on-chain confirmation
  → POST /api/quests/verify { address, questKey, txHash }
       server re-reads the tx + receipt from Arc RPC
       checks: success • from == user • to == expected contract • event present • txHash unused
       → relayer calls XPManager.addXP(user, reward) on-chain
       → writes XpLog / Transaction (idempotent on txHash)
  → UI shows new XP
```
The browser never grants XP. `XPManager.addXP` is gated to your relayer, so the only path
to XP is a verified transaction.

## What's in here

```
contracts/   ArcHubActions.sol   faucet/bridge/stake/checkin → ActionCompleted event
             MockSwap.sol        MockERC20 (open faucet) + MockSwapRouter → Swapped event
             BadgeNFT.sol        EIP-712 voucher claim → user mints by real tx
             (XPManager.sol from the earlier spine — unchanged, deploy it too)
lib/         chains.ts wagmi.ts contracts.ts quests.ts prisma.ts
app/         providers.tsx
             swap/page.tsx                 the Swap section (real approve+swap)
             api/quests/verify/route.ts    the trust boundary
             api/badges/voucher/route.ts   signs the mint voucher
components/   NetworkGate.tsx               connect + force Arc Testnet
hooks/        useRunQuest.ts                tx → confirm → verify
```

## Deploy order (one-time, on your side)

I write the code; deploying to Arc Testnet needs your keys + funds, so these steps are yours:

1. **Fund a relayer wallet** with testnet USDC from `faucet.circle.com`. This wallet signs
   `addXP` and the badge vouchers — keep its key in `RELAYER_PRIVATE_KEY` (server-only).
2. **Deploy contracts** to Arc Testnet (Foundry or Hardhat, RPC above):
   `XPManager(relayer)` → `BadgeNFT(owner, relayer)` → `ArcHubActions()` →
   `MockERC20 x2` → `MockSwapRouter()`.
3. **Authorize the relayer**: `XPManager.setAuthorized(relayerAddress, true)`.
4. **Seed liquidity**: send some of each MockERC20 to the router so swaps can pay out.
5. **Set env** (`.env`): all `NEXT_PUBLIC_*_ADDRESS` values + `DATABASE_URL` (Neon Postgres
   works free) + `RELAYER_PRIVATE_KEY` + `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`.
6. `npx prisma migrate deploy` (uses the schema from the earlier spine).
7. `vercel --prod`.

## Still to wire (next, same patterns)

- Overview / Leaderboard / Referrals / Profile pages — reuse the visuals from the demo
  artifact, swap mock numbers for `/api/user` + `/api/leaderboard` reading Postgres.
- NFT page UI that calls `/api/badges/voucher` then `BadgeNFT.claim(...)`.
- A Foundry/Hardhat `deploy` script for step 2.

Say the word and I'll generate the deploy script + the remaining pages.
