// Where the contracts live. The site only talks to a chain when a factory address is configured:
//   NEXT_PUBLIC_CHAIN_ID          56 (BNB Smart Chain), 97 (testnet) or 31337 (local Hardhat node)
//   NEXT_PUBLIC_FACTORY_ADDRESS   address printed by contracts/scripts/deploy.mjs
//   NEXT_PUBLIC_CAS20_FACTORY_ADDRESS   optional second factory, whose launches create CAS20 tokens with no admin
//   NEXT_PUBLIC_RPC_URL           optional, overrides the public endpoint
import { createPublicClient, http, isAddress, parseAbi, type Address } from "viem";
import { bsc, bscTestnet, hardhat } from "viem/chains";

const CHAINS = { 56: bsc, 97: bscTestnet, 31337: hardhat } as const;
const id = Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? 0) as keyof typeof CHAINS;
const factory = process.env.NEXT_PUBLIC_FACTORY_ADDRESS ?? "";

export const CHAIN = CHAINS[id] ?? null;
export const FACTORY = (CHAIN && isAddress(factory) ? factory : null) as Address | null;
const cas20 = process.env.NEXT_PUBLIC_CAS20_FACTORY_ADDRESS ?? "";
/** The factory for CAS20 launches. Null until one is deployed and configured. */
export const CAS20_FACTORY = (FACTORY && isAddress(cas20) ? cas20 : null) as Address | null;
export type TokenKind = "standard" | "cas20";
/** Every factory this site trusts, with the kind of token its launches create. */
export const FACTORIES: { address: Address; kind: TokenKind }[] = [
  ...(FACTORY ? [{ address: FACTORY, kind: "standard" as const }] : []),
  ...(CAS20_FACTORY ? [{ address: CAS20_FACTORY, kind: "cas20" as const }] : []),
];
/** True when this build is pointed at deployed contracts. */
export const LIVE = FACTORY !== null;
export const CHAIN_LABEL = id === 56 ? "BNB Smart Chain" : id === 97 ? "BNB Chain testnet" : id === 31337 ? "Local test chain" : "";
export const IS_TEST = id !== 56;

export const RPC = process.env.NEXT_PUBLIC_RPC_URL || (id === 56 ? "https://bsc-dataseed.bnbchain.org" : id === 97 ? "https://bsc-testnet-dataseed.bnbchain.org" : undefined);
export const publicClient = CHAIN ? createPublicClient({ chain: CHAIN, transport: http(RPC) }) : null;

const isLaunchAbi = parseAbi(["function isLaunch(address) view returns (bool)"]);
/** Which trusted factory made this launch. Null when none did: such a contract is not a Ninja launch. */
export async function launchKind(launch: Address): Promise<TokenKind | null> {
  if (!publicClient) return null;
  const made = await Promise.all(FACTORIES.map((f) => publicClient.readContract({ address: f.address, abi: isLaunchAbi, functionName: "isLaunch", args: [launch] })));
  return FACTORIES[made.indexOf(true)]?.kind ?? null;
}

const EXPLORER = id === 56 ? "https://bscscan.com" : id === 97 ? "https://testnet.bscscan.com" : "";
export const explorer = (kind: "address" | "tx", v: string) => (EXPLORER ? `${EXPLORER}/${kind}/${v}` : "");
export const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
