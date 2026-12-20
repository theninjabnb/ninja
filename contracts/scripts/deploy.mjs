// Deploys the Ninja factory. Nothing is deployed unless you run this yourself with your own key.
//
//   NETWORK=local        node scripts/deploy.mjs      (needs `npm run node` running; also deploys test stand-ins)
//   NETWORK=bscTestnet   DEPLOYER_KEY=0x… node scripts/deploy.mjs
//   NETWORK=bsc          DEPLOYER_KEY=0x… CONFIRM_MAINNET=yes node scripts/deploy.mjs
//
// GUARDED_LIMIT_BNB sets the most BNB one launch may ever hold. It can never be changed afterwards.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createPublicClient, createWalletClient, http, parseEther, formatEther } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { bsc, bscTestnet, hardhat } from "viem/chains";

// PancakeSwap V2 factory and WBNB. Both pairs were read from the PancakeSwap routers on chain.
const NETWORKS = {
  local: { chain: hardhat, rpc: "http://127.0.0.1:8545" },
  bscTestnet: { chain: bscTestnet, rpc: "https://bsc-testnet-dataseed.bnbchain.org", v2Factory: "0x6725F303b657a9451d8BA641348b6761A6CC7a17", wbnb: "0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd" },
  bsc: { chain: bsc, rpc: "https://bsc-dataseed.bnbchain.org", v2Factory: "0xcA143Ce32Fe78f1f7019d7d551a6402fC5350c73", wbnb: "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c" },
};
// The first account of every local Hardhat node. Public knowledge, worthless anywhere else.
const LOCAL_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";

const name = process.env.NETWORK ?? "local";
const net = NETWORKS[name];
if (!net) throw new Error(`NETWORK must be one of: ${Object.keys(NETWORKS).join(", ")}`);
if (name === "bsc" && process.env.CONFIRM_MAINNET !== "yes") throw new Error("Mainnet deploy needs CONFIRM_MAINNET=yes. These contracts are not audited.");
const key = name === "local" ? LOCAL_KEY : process.env.DEPLOYER_KEY;
if (!key) throw new Error("Set DEPLOYER_KEY to the private key of a funded wallet.");
const limit = parseEther(process.env.GUARDED_LIMIT_BNB ?? (name === "bsc" ? "" : "100"));
if (limit === 0n) throw new Error("Set GUARDED_LIMIT_BNB.");

const account = privateKeyToAccount(key);
const transport = http(process.env.RPC_URL ?? net.rpc);
const pub = createPublicClient({ chain: net.chain, transport });
const wallet = createWalletClient({ chain: net.chain, transport, account });
const artifact = (path) => JSON.parse(readFileSync(new URL(`../artifacts/contracts/${path}.json`, import.meta.url)));

async function deploy(path, args = []) {
  const { abi, bytecode } = artifact(path);
  const hash = await wallet.deployContract({ abi, bytecode, args });
  const { contractAddress } = await pub.waitForTransactionReceipt({ hash });
  console.log(`${path.split("/").pop()}: ${contractAddress}`);
  return contractAddress;
}

console.log(`Network ${name} (chain ${net.chain.id}), deployer ${account.address}, balance ${formatEther(await pub.getBalance({ address: account.address }))} BNB`);
let { v2Factory, wbnb } = net;
if (name === "local") {
  wbnb = await deploy("mocks/MockV2.sol/MockWBNB");
  v2Factory = await deploy("mocks/MockV2.sol/MockV2Factory");
}
const factory = await deploy("NinjaFactory.sol/NinjaFactory", [v2Factory, wbnb, limit]);

mkdirSync(new URL("../deployments/", import.meta.url), { recursive: true });
const record = { network: name, chainId: net.chain.id, factory, v2Factory, wbnb, guardedLimitBnb: formatEther(limit), deployer: account.address, block: Number(await pub.getBlockNumber()) };
writeFileSync(new URL(`../deployments/${name}.json`, import.meta.url), JSON.stringify(record, null, 2) + "\n");
console.log(`\nFor the website:\nNEXT_PUBLIC_CHAIN_ID=${net.chain.id}\nNEXT_PUBLIC_FACTORY_ADDRESS=${factory}`);
