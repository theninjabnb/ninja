// Runs one whole CAS20 launch against the real chain without sending anything.
//
//   node scripts/simulate-cas20.mjs            (BNB Smart Chain mainnet)
//   NETWORK=bscTestnet node scripts/simulate-cas20.mjs
//
// It asks a public node to simulate four blocks on top of the latest one: deploy the factory and create a
// launch, commit, reveal, then settle, claim and trade. The CAS20 factory and PancakeSwap used are the real
// ones. No key is needed, nothing is broadcast and nothing is spent. Exits non-zero if any check fails.
import { readFileSync } from "node:fs";
import { createPublicClient, http, parseEther, formatEther, encodeAbiParameters, keccak256, getContractAddress, parseAbi, erc20Abi, encodeDeployData, toHex } from "viem";
import { bsc, bscTestnet } from "viem/chains";

const NETWORKS = {
  bsc: { chain: bsc, rpc: "https://bsc-dataseed.bnbchain.org", v2Factory: "0xcA143Ce32Fe78f1f7019d7d551a6402fC5350c73", wbnb: "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c", router: "0x10ED43C718714eb63d5aA57B78B54704E256024E" },
  bscTestnet: { chain: bscTestnet, rpc: "https://bsc-testnet-dataseed.bnbchain.org", v2Factory: "0x6725F303b657a9451d8BA641348b6761A6CC7a17", wbnb: "0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd", router: "0xD99D1c33F9fC3444f8101754aBC46c52416550D1" },
};
const net = NETWORKS[process.env.NETWORK ?? "bsc"];
const client = createPublicClient({ chain: net.chain, transport: http(process.env.RPC_URL ?? net.rpc) });
const artifact = (n) => JSON.parse(readFileSync(new URL(`../artifacts/contracts/${n}.sol/${n}.json`, import.meta.url)));
const factoryArt = artifact("NinjaCas20Factory");
const launchAbi = artifact("NinjaCas20Launch").abi;
const cas = parseAbi([
  "function supplyCap() view returns (uint256)",
  "function hasRole(bytes32, address) view returns (bool)",
  "function mint(address, uint256)",
  "function pause(uint8)",
  "function updateName(string)",
  "function seizeWithMemo(address, address, uint256, bytes32) returns (bool)",
  "function isCAS20Initialized(address) view returns (bool)",
]);
const pairAbi = parseAbi(["function getReserves() view returns (uint112, uint112, uint32)", "function totalSupply() view returns (uint256)", "function balanceOf(address) view returns (uint256)"]);
const routerAbi = parseAbi(["function swapExactETHForTokens(uint256, address[], address, uint256) payable returns (uint256[])"]);

const who = (n) => `0x${"00".repeat(18)}${n}`; // made-up wallets, funded only inside the simulation
const deployer = who("d001"), creator = who("c001");
const buyers = [
  { a: who("b001"), deposit: "2", amount: "1.6", reveals: true },
  { a: who("b002"), deposit: "2", amount: "2", reveals: true },
  { a: who("b003"), deposit: "1", amount: "1", reveals: true },
  { a: who("b004"), deposit: "0.5", amount: "0.5", reveals: false },
];
const DEAD = "0x000000000000000000000000000000000000dEaD";
const E = parseEther;
const saleTokens = E("450000000"), creatorTokens = E("100000000"), supply = saleTokens * 2n + creatorTokens;
const raiseCap = E("3");

const latest = await client.getBlock();
const T = latest.timestamp + 100n;
const factory = getContractAddress({ from: deployer, nonce: 0n });
const launch = getContractAddress({ from: factory, nonce: 1n });
const config = {
  creator, name: "Simulated Asset", symbol: "SIMA", saleTokens, creatorTokens, raiseCap, minRaise: E("0.5"), maxTotalDeposits: E("10"), noRevealFeeBps: 500n,
  tiers: [E("0.5"), E("1"), E("2")], commitStart: T + 60n, commitEnd: T + 60n + 600n, revealEnd: T + 60n + 600n + 3600n,
};
for (const b of buyers) {
  b.salt = keccak256(toHex(`salt ${b.a}`));
  b.commitment = keccak256(encodeAbiParameters([{ type: "uint256" }, { type: "address" }, { type: "address" }, { type: "uint256" }, { type: "bytes32" }], [BigInt(net.chain.id), launch, b.a, E(b.amount), b.salt]));
}
const L = (functionName, args = []) => ({ to: launch, abi: launchAbi, functionName, args });
const funded = [deployer, creator, ...buyers.map((b) => b.a)].map((address) => ({ address, balance: E("100"), nonce: 0 }));

const blocks = [
  { // 1. deploy the factory and create the launch
    blockOverrides: { time: T }, stateOverrides: funded,
    calls: [
      { from: deployer, data: encodeDeployData({ abi: factoryArt.abi, bytecode: factoryArt.bytecode, args: [net.v2Factory, net.wbnb, E("10")] }) },
      { from: creator, to: factory, abi: factoryArt.abi, functionName: "createLaunch", args: [config] },
      L("token"),
    ],
  },
  { // 2. commit
    blockOverrides: { time: T + 120n },
    calls: buyers.map((b) => ({ from: b.a, ...L("commit", [b.commitment]), value: E(b.deposit) })),
  },
  { // 3. reveal (the last buyer does not)
    blockOverrides: { time: T + 700n },
    calls: buyers.filter((b) => b.reveals).map((b) => ({ from: b.a, ...L("reveal", [E(b.amount), b.salt]) })),
  },
];
// The token address is only known after block 1, so run the first three blocks once to learn it.
const first = await client.simulateBlocks({ blocks });
const bad1 = first.flatMap((b, i) => b.calls.map((c, j) => (c.status === "success" ? null : `block ${i + 1} call ${j + 1}: ${c.error?.message ?? "failed"}`))).filter(Boolean);
if (bad1.length) { console.error(bad1.join("\n")); process.exit(1); }
const token = first[0].calls[2].result;
const T4 = T + 4400n;
const tk = (functionName, args = [], from) => ({ from, to: token, abi: [...erc20Abi, ...cas], functionName, args });
blocks.push({ // 4. settle, claim, then check the token and trade it
  blockOverrides: { time: T4 },
  calls: [
    { from: buyers[3].a, ...L("finalize") },                                   // 0
    ...buyers.map((b) => ({ from: b.a, ...L("claim") })),                     // 1-4
    L("phase"), L("pair"), L("poolBnb"), L("accepted"), L("demand"),            // 5-9
    tk("name"), tk("symbol"), tk("decimals"), tk("totalSupply"), tk("supplyCap"), // 10-14
    ...buyers.map((b) => tk("balanceOf", [b.a])),                               // 15-18
    tk("balanceOf", [launch]),                                                  // 19
    tk("hasRole", [`0x${"00".repeat(32)}`, launch]), tk("hasRole", [`0x${"00".repeat(32)}`, creator]), tk("hasRole", [keccak256(toHex("MINT_ROLE")), launch]), // 20-22
    { to: "0xCA5f000000000000000000000000000000000000", abi: cas, functionName: "isCAS20Initialized", args: [token] }, // 23
    // Things nobody should be able to do to this token. Each is expected to fail.
    tk("mint", [creator, 1n], creator), tk("mint", [launch, 1n], launch), tk("pause", [0], creator), tk("updateName", ["Hacked"], creator), tk("seizeWithMemo", [buyers[0].a, creator, 1n, `0x${"00".repeat(32)}`], creator), // 24-28
    // Ordinary use: trade on PancakeSwap, send to another wallet, send to the burn address.
    { from: buyers[0].a, to: net.router, abi: routerAbi, functionName: "swapExactETHForTokens", args: [0n, [net.wbnb, token], buyers[0].a, T4 + 600n], value: E("0.1") }, // 29
    tk("transfer", [creator, E("1000")], buyers[0].a), tk("transfer", [DEAD, E("1000")], buyers[0].a), // 30-31
    tk("balanceOf", [buyers[0].a]),                                             // 32
  ],
});
const res = await client.simulateBlocks({ blocks });
const c = res[3].calls;
const pair = c[6].result;
// A second pass reads the pool, whose address was only just learned.
blocks[3].calls.push({ to: pair, abi: pairAbi, functionName: "getReserves" }, { to: pair, abi: pairAbi, functionName: "balanceOf", args: [DEAD] }, { to: pair, abi: pairAbi, functionName: "totalSupply" }, tk("balanceOf", [creator]), tk("balanceOf", [pair]));
const fin = (await client.simulateBlocks({ blocks }))[3].calls;

let failed = 0;
const check = (label, ok, detail = "") => { if (!ok) failed++; console.log(`${ok ? "pass" : "FAIL"}  ${label}${detail ? `  (${detail})` : ""}`); };
const ok = (i) => fin[i].status === "success";
console.log(`Network ${net.chain.name}, simulated on top of block ${latest.number}\nFactory ${factory}\nLaunch  ${launch}\nToken   ${token}\nPool    ${pair}\n`);
check("token address is in the CAS20 range, Asset variant", token.toLowerCase().startsWith("0xca52000000000000000000"), token);
check("chain says the token exists", fin[23].result === true);
check("settle succeeded and the pool is open", ok(0) && Number(fin[5].result) === 4, `phase ${fin[5].result}`);
check("all four claims succeeded", [1, 2, 3, 4].every(ok));
check("name, symbol and decimals", fin[10].result === "Simulated Asset" && fin[11].result === "SIMA" && fin[12].result === 18);
check("total supply equals the launch supply", fin[13].result === supply, formatEther(fin[13].result));
check("supply cap equals the supply, so nothing more can ever exist", fin[14].result === supply);
check("no admin and no mint role anywhere", fin[20].result === false && fin[21].result === false && fin[22].result === false);
check("minting, pausing, renaming and seizing all fail", [24, 25, 26, 27, 28].every((i) => !ok(i)));
const accepted = fin[8].result, demand = fin[9].result;
check("accepted raise is the cap, demand was above it", accepted === raiseCap && demand === E("4.6"), `${formatEther(accepted)} of ${formatEther(demand)} BNB`);
const expectTokens = buyers.map((b) => (b.reveals ? (((E(b.amount) * accepted) / demand) * saleTokens) / accepted : 0n));
check("each buyer received the tokens the rules give", buyers.every((b, i) => fin[15 + i].result === expectTokens[i]), buyers.map((b, i) => fmt(fin[15 + i].result)).join(", "));
check("the launch holds only the locked creator share and rounding dust", fin[19].result - creatorTokens < E("1"), fmt(fin[19].result));
const [r0, r1] = fin[33].result;
const [rToken, rBnb] = token.toLowerCase() < net.wbnb.toLowerCase() ? [r0, r1] : [r1, r0];
check("pool tokens are burned: the dead address holds all but the fixed minimum", fin[35].result - fin[34].result === 1000n);
check("PancakeSwap trade succeeded", ok(29), ok(29) ? `0.1 BNB bought ${fmt(fin[29].result[1])} tokens` : fin[29].error?.message);
check("plain transfers work, including to the burn address", ok(30) && ok(31) && fin[36].result === E("1000"));
check("pool reserves match what was sent in plus the trade", rBnb === fin[7].result + E("0.1") && rToken + fin[29].result[1] === saleTokens, `${formatEther(rBnb)} BNB, ${fmt(rToken)} tokens`);
console.log(failed ? `\n${failed} check(s) failed.` : "\nAll checks passed. Nothing was sent to the chain.");
process.exit(failed ? 1 : 0);

function fmt(v) { return Number(formatEther(v)).toLocaleString("en-US", { maximumFractionDigits: 0 }); }
