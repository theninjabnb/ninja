// Product name. Site copy calls the mechanism a hidden-bid launch.
export const PROJECT_NAME = "Ninja";

// Honest build status shown on /security and the landing page.
// Update these only when the underlying fact changes.
// The factory deployed on BNB Smart Chain (chain 56) on 20 December 2026.
export const MAINNET_FACTORY = "0x9e7e6a8292996973fc95a769d52b37ac52901ede";
// The second factory, for launches whose token is a CAS20 token with no admin. Deployed 28 December 2026.
export const MAINNET_CAS20_FACTORY = "0x085a0ef748d25afada33b1924fcc97f9c004af6a";

// Public address of the Vercel file store that holds token images.
export const IMAGE_STORE = "https://opawibwha7otlll0.public.blob.vercel-storage.com";

export const STATUS = {
  network: "BNB Smart Chain mainnet",
  contracts: "Deployed on mainnet",
  audit: "Not started. One internal review done",
  guardedCap: "10 BNB per launch, fixed in the factory",
  liquidity: "PancakeSwap V2 pool, LP burned at opening",
  flap: "In development, needs Flap audit and approval",
  openFour: "Under investigation",
  standalone: "Live on mainnet",
  cas20: "Live on mainnet. Tokens are created with no admin",
  zama: "Research only, not part of this version",
} as const;
