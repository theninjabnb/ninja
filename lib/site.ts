// Product name. Site copy calls the mechanism a hidden-bid launch.
export const PROJECT_NAME = "Ninja";

// Honest build status shown on /security and the landing page.
// Update these only when the underlying fact changes.
export const STATUS = {
  network: "BNB Smart Chain (not deployed)",
  contracts: "Not written yet",
  audit: "Not started",
  guardedCap: "To be set by founder",
  liquidity: "V2 pool, LP burned at opening (planned)",
  flap: "In development, needs Flap audit and approval",
  openFour: "Under investigation",
  standalone: "In development",
  zama: "Research only, not part of this version",
} as const;
