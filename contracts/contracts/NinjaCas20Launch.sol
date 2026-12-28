// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

// This is NinjaLaunch.sol with one difference: the token is a CAS20 token made by the chain's factory instead of
// a NinjaToken contract. Everything about committing, revealing, settling and claiming is the same. NinjaLaunch.sol
// is left untouched because its deployed copy cannot change; keep the two files in step when either is edited.

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {CAS20_FACTORY, ICAS20, ICAS20Factory, CAS20AssetCreateParams} from "./ICAS20.sol";
import {IV2Factory, IV2Pair, IWBNB} from "./Interfaces.sol";

/// @title One hidden-bid launch.
/// @notice Commit a deposit with a hidden amount, reveal it after the window closes, then everyone is
///         settled at one price. All accepted funds go into a V2 pool whose pool tokens are burned.
/// @dev    There is no owner and no administrator. Every rule is fixed in the constructor.
///         Deposits can leave in only three ways: into the pool, back to the buyer, or not at all.
contract NinjaCas20Launch is ReentrancyGuard {
    using SafeERC20 for IERC20;

    struct Config {
        address creator;
        string name;
        string symbol;
        uint256 saleTokens; // sold to buyers; the same number again goes into the pool
        uint256 creatorTokens; // released to the creator CREATOR_LOCK after the pool opens; at most half of saleTokens
        uint256 raiseCap; // most BNB the launch accepts
        uint256 minRaise; // below this revealed demand the launch fails and everyone is refunded
        uint256 maxTotalDeposits; // most BNB the contract will ever hold
        uint256 noRevealFeeBps; // share of a deposit kept when its owner never reveals, in hundredths of a percent
        uint256[] tiers; // allowed deposit sizes, strictly increasing
        uint64 commitStart;
        uint64 commitEnd;
        uint64 revealEnd;
    }

    struct Bid {
        bytes32 commitment;
        uint256 deposit;
        uint256 amount; // revealed amount, zero until revealed
        bool claimed;
    }

    enum Status {
        Live, // commit, reveal, or waiting to be finalized
        Opened, // settled and the pool is open
        Failed // not enough demand, or finalizing was abandoned; everyone takes their deposit back
    }

    uint256 public constant MIN_RAISE_FLOOR = 0.001 ether;
    uint256 public constant MIN_SALE_TOKENS = 1e18;
    uint256 public constant MIN_TIER = 0.001 ether;
    uint256 public constant MAX_TIERS = 8;
    uint256 public constant MAX_NO_REVEAL_FEE_BPS = 1000; // 10%
    uint64 public constant MIN_COMMIT_WINDOW = 10 minutes;
    /// @notice Long enough that a buyer is not shut out of revealing by a short outage.
    uint64 public constant MIN_REVEAL_WINDOW = 1 hours;
    uint64 public constant MAX_WINDOW = 30 days;
    /// @notice The creator's tokens stay locked this long after the pool opens.
    uint64 public constant CREATOR_LOCK = 30 days;
    /// @notice If nobody manages to finalize within this time after the reveal ends, anyone can fail the launch.
    uint64 public constant RESCUE_DELAY = 3 days;
    address public constant DEAD = 0x000000000000000000000000000000000000dEaD;

    address public immutable creator;
    /// @notice A CAS20 Asset token with no admin and no roles. Its supply is fixed and nobody can pause, block or seize it.
    IERC20 public immutable token;
    IV2Factory public immutable v2Factory;
    IWBNB public immutable wbnb;

    uint256 public immutable saleTokens;
    uint256 public immutable creatorTokens;
    uint256 public immutable raiseCap;
    uint256 public immutable minRaise;
    uint256 public immutable maxTotalDeposits;
    uint256 public immutable noRevealFeeBps;
    uint64 public immutable commitStart;
    uint64 public immutable commitEnd;
    uint64 public immutable revealEnd;

    uint256[] private _tiers;

    mapping(address => Bid) public bids;
    uint256 public totalDeposits;
    uint256 public commitCount;
    uint256 public revealCount;
    /// @notice Sum of revealed amounts.
    uint256 public demand;
    /// @notice min(demand, raiseCap), fixed when the launch opens.
    uint256 public accepted;
    /// @notice BNB placed in the pool.
    uint256 public poolBnb;
    /// @notice No-reveal fees on deposits that are still unrevealed.
    uint256 public pendingFees;
    /// @notice True once finalize() has run: from then on unrevealed deposits pay the no-reveal fee.
    bool public feesCharged;
    bool public creatorPaid;
    uint64 public openedAt;
    address public pair;
    Status public status;

    event Committed(address indexed buyer, uint256 deposit, bytes32 commitment);
    event Revealed(address indexed buyer, uint256 amount);
    event Opened(uint256 demand, uint256 accepted, uint256 poolBnb, address pair);
    event LaunchFailed(uint256 demand);
    event Claimed(address indexed buyer, uint256 spend, uint256 tokens, uint256 refund);
    event CreatorPaid(address indexed creator, uint256 tokens);

    error BadConfig(string what);
    error NotInCommitWindow();
    error NotInRevealWindow();
    error RevealNotOver();
    error TooEarly();
    error NotATier();
    error AlreadyCommitted();
    error EmptyCommitment();
    error DepositLimitReached();
    error NothingCommitted();
    error AlreadyRevealed();
    error WrongReveal();
    error BadAmount();
    error NotLive();
    error NotSettled();
    error AlreadyClaimed();
    error RefundFailed();

    constructor(Config memory c, address v2Factory_, address wbnb_) {
        if (c.creator == address(0) || v2Factory_ == address(0) || wbnb_ == address(0)) revert BadConfig("address");
        if (c.saleTokens < MIN_SALE_TOKENS) revert BadConfig("saleTokens");
        // The pool holds saleTokens. Capping the creator at half of that limits what a creator sale can take from it.
        if (c.creatorTokens > c.saleTokens / 2) revert BadConfig("creatorTokens");
        if (c.noRevealFeeBps > MAX_NO_REVEAL_FEE_BPS) revert BadConfig("noRevealFeeBps");
        // V2 pools store reserves in 112 bits.
        uint256 supply = c.saleTokens * 2 + c.creatorTokens;
        if (supply > type(uint112).max) revert BadConfig("supply");
        // A minimum far below the cap would let a launch settle at a throwaway price.
        if (c.minRaise < MIN_RAISE_FLOOR || c.minRaise > c.raiseCap || c.minRaise < c.raiseCap / 10) revert BadConfig("minRaise");
        if (c.maxTotalDeposits < c.raiseCap) revert BadConfig("maxTotalDeposits");
        if (c.commitStart < block.timestamp || c.commitStart > block.timestamp + MAX_WINDOW) revert BadConfig("commitStart");
        if (c.commitEnd < c.commitStart + MIN_COMMIT_WINDOW || c.commitEnd > c.commitStart + MAX_WINDOW) {
            revert BadConfig("commitEnd");
        }
        if (c.revealEnd < c.commitEnd + MIN_REVEAL_WINDOW || c.revealEnd > c.commitEnd + MAX_WINDOW) {
            revert BadConfig("revealEnd");
        }
        uint256 n = c.tiers.length;
        if (n == 0 || n > MAX_TIERS) revert BadConfig("tiers");
        uint256 last = MIN_TIER - 1;
        for (uint256 i; i < n; ++i) {
            if (c.tiers[i] <= last) revert BadConfig("tiers");
            last = c.tiers[i];
        }
        if (last > c.maxTotalDeposits) revert BadConfig("tiers");

        creator = c.creator;
        v2Factory = IV2Factory(v2Factory_);
        wbnb = IWBNB(wbnb_);
        saleTokens = c.saleTokens;
        creatorTokens = c.creatorTokens;
        raiseCap = c.raiseCap;
        minRaise = c.minRaise;
        maxTotalDeposits = c.maxTotalDeposits;
        noRevealFeeBps = c.noRevealFeeBps;
        commitStart = c.commitStart;
        commitEnd = c.commitEnd;
        revealEnd = c.revealEnd;
        _tiers = c.tiers;

        // The token is a CAS20 Asset token made by the chain's own factory. Inside creation this contract mints
        // the whole supply to itself and sets the supply cap to exactly that amount. No admin is named and no
        // role is granted, so once creation returns nobody, including this contract, can mint, pause, block,
        // seize or rename it. The whole supply sits here until the pool opens, so nothing can trade early.
        bytes[] memory init = new bytes[](2);
        init[0] = abi.encodeCall(ICAS20.mint, (address(this), supply));
        init[1] = abi.encodeCall(ICAS20.updateSupplyCap, (supply));
        address t = ICAS20Factory(CAS20_FACTORY).createCAS20(
            ICAS20Factory.Variant.ASSET,
            bytes32(0),
            abi.encode(CAS20AssetCreateParams({version: 1, name: c.name, symbol: c.symbol, initialAdmin: address(0), decimals: 18})),
            init
        );
        token = IERC20(t);
        // Refuse to exist unless the token came out exactly as intended.
        if (
            IERC20(t).totalSupply() != supply || IERC20(t).balanceOf(address(this)) != supply
                || ICAS20(t).supplyCap() != supply || ICAS20(t).hasRole(bytes32(0), address(this))
        ) revert BadConfig("token");
    }

    // ───────────────────────── Commit ─────────────────────────

    /// @notice The hidden form of an amount. Bound to this chain, this launch and this buyer, so a
    ///         commitment cannot be copied by someone else or replayed elsewhere.
    function commitmentOf(address buyer, uint256 amount, bytes32 salt) public view returns (bytes32) {
        return keccak256(abi.encode(block.chainid, address(this), buyer, amount, salt));
    }

    /// @notice Lock a deposit of one of the standard sizes together with a hidden amount.
    function commit(bytes32 commitment) external payable {
        if (block.timestamp < commitStart || block.timestamp >= commitEnd) revert NotInCommitWindow();
        if (commitment == bytes32(0)) revert EmptyCommitment();
        if (!isTier(msg.value)) revert NotATier();
        Bid storage b = bids[msg.sender];
        if (b.deposit != 0) revert AlreadyCommitted();
        if (totalDeposits + msg.value > maxTotalDeposits) revert DepositLimitReached();

        b.commitment = commitment;
        b.deposit = msg.value;
        totalDeposits += msg.value;
        pendingFees += noRevealFee(msg.value);
        ++commitCount;
        emit Committed(msg.sender, msg.value, commitment);
    }

    // ───────────────────────── Reveal ─────────────────────────

    /// @notice Show the amount and secret behind your commitment.
    function reveal(uint256 amount, bytes32 salt) external {
        if (block.timestamp < commitEnd || block.timestamp >= revealEnd) revert NotInRevealWindow();
        Bid storage b = bids[msg.sender];
        if (b.deposit == 0) revert NothingCommitted();
        if (b.amount != 0) revert AlreadyRevealed();
        // The amount must be at least half the deposit. Without this, someone could fill the deposit
        // limit with large deposits and then reveal almost nothing, taking the sale for next to nothing.
        if (amount > b.deposit || amount * 2 < b.deposit) revert BadAmount();
        if (commitmentOf(msg.sender, amount, salt) != b.commitment) revert WrongReveal();

        b.amount = amount;
        demand += amount;
        pendingFees -= noRevealFee(b.deposit);
        ++revealCount;
        emit Revealed(msg.sender, amount);
    }

    // ───────────────────────── Settle and open ─────────────────────────

    /// @notice Anyone can call this once the reveal window is over. It fixes the price and opens the pool,
    ///         or fails the launch if too little was revealed.
    function finalize() external nonReentrant {
        if (status != Status.Live) revert NotLive();
        if (block.timestamp < revealEnd) revert RevealNotOver();

        feesCharged = true;
        uint256 fees = pendingFees;

        if (demand < minRaise) {
            status = Status.Failed;
            emit LaunchFailed(demand);
            // Nobody may profit from a failed launch, so the no-reveal fees are destroyed.
            if (fees != 0) {
                (bool burned,) = DEAD.call{value: fees}("");
                require(burned, "burn");
            }
            return;
        }

        uint256 accepted_ = demand < raiseCap ? demand : raiseCap;
        // Each buyer's spend is rounded down, so together they can pay up to one wei less per buyer
        // than `accepted`. Putting that much less into the pool keeps every refund fully covered.
        // No-reveal fees go into the pool as well, where they are locked with the rest.
        uint256 poolBnb_ = accepted_ - revealCount + fees;

        accepted = accepted_;
        poolBnb = poolBnb_;
        status = Status.Opened;
        openedAt = uint64(block.timestamp);

        address pair_ = v2Factory.getPair(address(token), address(wbnb));
        if (pair_ == address(0)) pair_ = v2Factory.createPair(address(token), address(wbnb));
        pair = pair_;

        // Fund the pair directly and mint, instead of going through a router. A router refuses to add
        // liquidity when someone has pushed stray WBNB into an empty pair; this path cannot be blocked that way.
        wbnb.deposit{value: poolBnb_}();
        require(wbnb.transfer(pair_, poolBnb_), "WBNB transfer");
        IERC20(address(token)).safeTransfer(pair_, saleTokens);
        IV2Pair(pair_).mint(DEAD); // pool tokens go to a dead address: the liquidity cannot be withdrawn

        emit Opened(demand, accepted_, poolBnb_, pair_);
    }

    /// @notice Sends the creator's tokens once the lock has passed. Anyone can call it; the tokens only go to the creator.
    function releaseCreatorTokens() external {
        if (status != Status.Opened || block.timestamp < uint256(openedAt) + CREATOR_LOCK) revert TooEarly();
        if (creatorPaid) revert AlreadyClaimed();
        creatorPaid = true;
        IERC20(address(token)).safeTransfer(creator, creatorTokens);
        emit CreatorPaid(creator, creatorTokens);
    }

    /// @notice Safety exit. If the launch was not finalized for RESCUE_DELAY after the reveal ended,
    ///         anyone can fail it so that every deposit can be withdrawn in full, with no fee.
    function rescue() external {
        if (status != Status.Live) revert NotLive();
        if (block.timestamp < uint256(revealEnd) + RESCUE_DELAY) revert TooEarly();
        status = Status.Failed;
        emit LaunchFailed(demand);
    }

    // ───────────────────────── Claim ─────────────────────────

    /// @notice What a buyer spends, receives and gets back. Final once the launch is settled; before that
    ///         it shows the outcome as if the launch were finalized now.
    function quote(address buyer) public view returns (uint256 spend, uint256 tokens, uint256 refund) {
        Bid storage b = bids[buyer];
        if (status != Status.Failed && b.amount != 0 && demand >= minRaise) {
            uint256 accepted_ = status == Status.Opened ? accepted : (demand < raiseCap ? demand : raiseCap);
            spend = (b.amount * accepted_) / demand; // rounds down; the remainder stays in the refund
            tokens = (spend * saleTokens) / accepted_;
        }
        refund = b.deposit - spend;
        // A deposit that was never revealed pays the no-reveal fee, unless the launch was rescued.
        if (b.amount == 0 && (feesCharged || status == Status.Live)) refund -= noRevealFee(b.deposit);
    }

    function noRevealFee(uint256 deposit) public view returns (uint256) {
        return (deposit * noRevealFeeBps) / 10_000;
    }

    /// @notice Collect your tokens and the unused part of your deposit. If the launch failed you get the
    ///         whole deposit back. If you never revealed you get it back less the no-reveal fee.
    function claim() external nonReentrant {
        if (status == Status.Live) revert NotSettled();
        Bid storage b = bids[msg.sender];
        if (b.deposit == 0) revert NothingCommitted();
        if (b.claimed) revert AlreadyClaimed();
        (uint256 spend, uint256 tokens, uint256 refund) = quote(msg.sender);
        b.claimed = true;

        if (tokens != 0) IERC20(address(token)).safeTransfer(msg.sender, tokens);
        if (refund != 0) {
            (bool ok,) = msg.sender.call{value: refund}("");
            if (!ok) {
                // A wallet that cannot receive BNB is paid in wrapped BNB so its funds are never stuck.
                wbnb.deposit{value: refund}();
                if (!wbnb.transfer(msg.sender, refund)) revert RefundFailed();
            }
        }
        emit Claimed(msg.sender, spend, tokens, refund);
    }

    // ───────────────────────── Views ─────────────────────────

    function tiers() external view returns (uint256[] memory) {
        return _tiers;
    }

    function isTier(uint256 value) public view returns (bool) {
        uint256 n = _tiers.length;
        for (uint256 i; i < n; ++i) {
            if (_tiers[i] == value) return true;
        }
        return false;
    }

    /// @notice 0 not started, 1 commit, 2 reveal, 3 waiting to be finalized, 4 open, 5 failed.
    function phase() external view returns (uint8) {
        if (status == Status.Opened) return 4;
        if (status == Status.Failed) return 5;
        if (block.timestamp < commitStart) return 0;
        if (block.timestamp < commitEnd) return 1;
        if (block.timestamp < revealEnd) return 2;
        return 3;
    }
}
