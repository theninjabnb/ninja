import { defineConfig } from "hardhat/config";

// BNB Smart Chain runs the Cancun rules, but nothing here needs them.
// "shanghai" keeps the bytecode valid on every network the launch could run on.
const settings = { evmVersion: "shanghai", optimizer: { enabled: true, runs: 200 } };

export default defineConfig({
  solidity: {
    profiles: {
      default: { version: "0.8.28", settings },
      production: { version: "0.8.28", settings },
    },
  },
});
