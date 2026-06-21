// components/NetworkGate.tsx
// Blocks the app until the user is (1) connected and (2) on Arc Testnet.
// Renders a "Switch to Arc Testnet" button when on the wrong chain — wagmi's
// switchChain triggers the real wallet network-switch (and add-network) prompt.
"use client";
import { useAccount, useChainId, useSwitchChain } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { arcTestnet } from "@/lib/chains";

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
      {children}
    </div>
  );
}

export function NetworkGate({ children }: { children: React.ReactNode }) {
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChain, isPending } = useSwitchChain();

  if (!isConnected) {
    return (
      <Centered>
        <h2 className="text-2xl font-semibold">Connect your wallet</h2>
        <p className="text-white/60">Connect to start earning XP on Arc Testnet.</p>
        <ConnectButton />
      </Centered>
    );
  }

  if (chainId !== arcTestnet.id) {
    return (
      <Centered>
        <h2 className="text-2xl font-semibold">Wrong network</h2>
        <p className="text-white/60">
          ArcHub runs on Arc Testnet (chain {arcTestnet.id}). Switch to continue.
        </p>
        <button
          onClick={() => switchChain({ chainId: arcTestnet.id })}
          disabled={isPending}
          className="rounded-xl px-5 py-3 font-semibold text-white"
          style={{ background: "linear-gradient(135deg,#6366F1,#8B5CF6,#D946EF)" }}
        >
          {isPending ? "Switching…" : "Switch to Arc Testnet"}
        </button>
      </Centered>
    );
  }

  return <>{children}</>;
}
