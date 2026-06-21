// lib/wagmi.ts
"use client";
import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { arcTestnet } from "./chains";

// Get a free projectId at https://cloud.reown.com (WalletConnect).
export const wagmiConfig = getDefaultConfig({
  appName: "ArcHub",
  projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "MISSING_PROJECT_ID",
  chains: [arcTestnet],
  ssr: true,
});
