// Where the contracts live. The site only talks to a chain when a factory address is configured:
//   NEXT_PUBLIC_CHAIN_ID          56 (BNB Smart Chain), 97 (testnet) or 31337 (local Hardhat node)
//   NEXT_PUBLIC_FACTORY_ADDRESS   address printed by contracts/scripts/deploy.mjs
//   NEXT_PUBLIC_RPC_URL           optional, overrides the public endpoint
import { createPublicClient, http, isAddress, type Address } from "viem";
import { bsc, bscTestnet, hardhat } from "viem/chains";

const CHAINS = { 56: bsc, 97: bscTestnet, 31337: hardhat } as const;
const id = Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? 0) as keyof typeof CHAINS;
const factory = process.env.NEXT_PUBLIC_FACTORY_ADDRESS ?? "";

export const CHAIN = CHAINS[id] ?? null;
export const FACTORY = (CHAIN && isAddress(factory) ? factory : null) as Address | null;
/** True when this build is pointed at deployed contracts. */
export const LIVE = FACTORY !== null;
export const CHAIN_LABEL = id === 56 ? "BNB Smart Chain" : id === 97 ? "BNB Chain testnet" : id === 31337 ? "Local test chain" : "";
export const IS_TEST = id !== 56;

export const RPC = process.env.NEXT_PUBLIC_RPC_URL || (id === 56 ? "https://bsc-dataseed.bnbchain.org" : id === 97 ? "https://bsc-testnet-dataseed.bnbchain.org" : undefined);
export const publicClient = CHAIN ? createPublicClient({ chain: CHAIN, transport: http(RPC) }) : null;

const EXPLORER = id === 56 ? "https://bscscan.com" : id === 97 ? "https://testnet.bscscan.com" : "";
export const explorer = (kind: "address" | "tx", v: string) => (EXPLORER ? `${EXPLORER}/${kind}/${v}` : "");
export const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
