// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {NinjaLaunch} from "../contracts/NinjaLaunch.sol";
import {NinjaFactory} from "../contracts/NinjaFactory.sol";
import {NinjaToken} from "../contracts/NinjaToken.sol";
import {MockWBNB, MockV2Factory, MockV2Pair} from "../contracts/mocks/MockV2.sol";

contract Reenterer {
    NinjaLaunch public launch;
    uint256 public received;
    bool public secondClaimWorked;

    constructor(NinjaLaunch l) {
        launch = l;
    }

    function commit(bytes32 c) external payable {
        launch.commit{value: msg.value}(c);
    }

    function claim() external {
        launch.claim();
    }

    receive() external payable {
        received += msg.value;
        try launch.claim() {
            secondClaimWorked = true;
        } catch {}
    }
}

contract Rejector {
    function commit(NinjaLaunch l, bytes32 c) external payable {
        l.commit{value: msg.value}(c);
    }

    function claim(NinjaLaunch l) external {
        l.claim();
    }
}

contract NinjaLaunchTest is Test {
    MockWBNB wbnb;
    MockV2Factory v2;
    NinjaFactory factory;
    address creator = makeAddr("creator");

    uint256 constant SALE = 300_000_000 ether;
    uint256 constant CREATOR_TOKENS = 150_000_000 ether;
    uint256 constant CAP = 3 ether;
    uint256 constant GUARD = 100 ether;
    uint64 start;

    function setUp() public {
        vm.warp(1_800_000_000);
        wbnb = new MockWBNB();
        v2 = new MockV2Factory();
        factory = new NinjaFactory(address(v2), address(wbnb), GUARD);
        start = uint64(block.timestamp);
    }

    function _config() internal view returns (NinjaLaunch.Config memory c) {
        uint256[] memory t = new uint256[](3);
        t[0] = 0.5 ether;
        t[1] = 1 ether;
        t[2] = 2 ether;
        c = NinjaLaunch.Config({
            creator: creator,
            name: "Shuriken",
            symbol: "SHUR",
            saleTokens: SALE,
            creatorTokens: CREATOR_TOKENS,
            raiseCap: CAP,
            minRaise: 0.3 ether,
            maxTotalDeposits: 50 ether,
            noRevealFeeBps: 500,
            tiers: t,
            commitStart: start,
            commitEnd: start + 1 hours,
            revealEnd: start + 2 hours
        });
    }

    function _create(NinjaLaunch.Config memory c) internal returns (NinjaLaunch l) {
        vm.prank(creator);
        l = NinjaLaunch(factory.createLaunch(c));
    }

    function _commit(NinjaLaunch l, address who, uint256 deposit, uint256 amount) internal returns (bytes32 salt) {
        salt = keccak256(abi.encode("salt", who));
        vm.deal(who, deposit);
        bytes32 c = l.commitmentOf(who, amount, salt);
        vm.prank(who);
        l.commit{value: deposit}(c);
    }

    function _reveal(NinjaLaunch l, address who, uint256 amount) internal {
        vm.prank(who);
        l.reveal(amount, keccak256(abi.encode("salt", who)));
    }

    // The six wallets from the whitepaper's worked example.
    function _example() internal returns (NinjaLaunch l, address[6] memory w) {
        l = _create(_config());
        string[6] memory names = ["A", "B", "C", "D", "E", "F"];
        uint256[6] memory dep = [uint256(0.5 ether), 1 ether, 2 ether, 0.5 ether, 1 ether, 1 ether];
        uint256[6] memory amt = [uint256(0.3 ether), 0.8 ether, 1.6 ether, 0.45 ether, 1 ether, 0.7 ether];
        for (uint256 i; i < 6; ++i) {
            w[i] = makeAddr(names[i]);
            _commit(l, w[i], dep[i], amt[i]);
        }
        vm.warp(start + 1 hours);
        for (uint256 i; i < 5; ++i) _reveal(l, w[i], amt[i]); // F never reveals
        vm.warp(start + 2 hours);
    }

    // ───────── the worked example ─────────

    function test_WorkedExampleMatchesWhitepaper() public {
        (NinjaLaunch l, address[6] memory w) = _example();
        l.finalize();

        assertEq(l.demand(), 4.15 ether);
        assertEq(l.accepted(), 3 ether);
        assertEq(uint8(l.status()), uint8(NinjaLaunch.Status.Opened));

        (uint256 spend, uint256 tokens, uint256 refund) = l.quote(w[2]);
        assertEq(spend, 1156626506024096385); // 1.156626… BNB
        assertEq(tokens / 1 ether, 115_662_650);
        assertEq(refund, 2 ether - spend);

        vm.prank(w[2]);
        l.claim();
        assertEq(w[2].balance, refund);
        assertEq(l.token().balanceOf(w[2]), tokens);

        // The wallet that never revealed buys nothing and gets its deposit back less the 5% no-reveal fee.
        vm.prank(w[5]);
        l.claim();
        assertEq(w[5].balance, 0.95 ether);
        assertEq(l.token().balanceOf(w[5]), 0);
    }

    function test_PoolOpensAtSettlementPriceAndLiquidityIsBurned() public {
        (NinjaLaunch l,) = _example();
        l.finalize();
        MockV2Pair pair = MockV2Pair(l.pair());
        NinjaToken token = l.token();

        assertEq(token.balanceOf(address(pair)), SALE);
        assertEq(wbnb.balanceOf(address(pair)), l.poolBnb());
        // One wei per revealer is held back to cover rounding; the 0.05 BNB no-reveal fee is added.
        assertEq(l.poolBnb(), 3 ether - 5 + 0.05 ether);
        // Every pool token is at a dead address.
        assertEq(pair.balanceOf(l.DEAD()) + pair.balanceOf(address(1)), pair.totalSupply());
        assertEq(pair.balanceOf(address(l)), 0);
        assertEq(token.totalSupply(), SALE * 2 + CREATOR_TOKENS);

        // The creator's tokens stay locked for 30 days after opening.
        assertEq(token.balanceOf(creator), 0);
        vm.expectRevert(NinjaLaunch.TooEarly.selector);
        l.releaseCreatorTokens();
        vm.warp(block.timestamp + 30 days);
        l.releaseCreatorTokens();
        assertEq(token.balanceOf(creator), CREATOR_TOKENS);
        vm.expectRevert(NinjaLaunch.AlreadyClaimed.selector);
        l.releaseCreatorTokens();
    }

    function test_EveryoneClaims_ContractStaysSolvent() public {
        (NinjaLaunch l, address[6] memory w) = _example();
        l.finalize();
        uint256 tokensOut;
        for (uint256 i; i < 6; ++i) {
            vm.prank(w[i]);
            l.claim();
            tokensOut += l.token().balanceOf(w[i]);
        }
        assertLe(tokensOut, SALE);
        assertLt(address(l).balance, 10); // only rounding dust is left
    }

    function test_UnderCap_EveryoneFilledInFull() public {
        NinjaLaunch l = _create(_config());
        address a = makeAddr("a");
        address b = makeAddr("b");
        _commit(l, a, 1 ether, 0.6 ether);
        _commit(l, b, 2 ether, 1.4 ether);
        vm.warp(start + 1 hours);
        _reveal(l, a, 0.6 ether);
        _reveal(l, b, 1.4 ether);
        vm.warp(start + 2 hours);
        l.finalize();
        assertEq(l.accepted(), 2 ether);
        (uint256 spend, uint256 tokens, uint256 refund) = l.quote(a);
        assertEq(spend, 0.6 ether);
        assertEq(refund, 0.4 ether);
        assertEq(tokens, (SALE * 3) / 10);
    }

    // ───────── failure paths ─────────

    function test_FailsBelowMinRaise_FullRefunds() public {
        NinjaLaunch.Config memory c = _config();
        c.minRaise = 1 ether;
        NinjaLaunch l = _create(c);
        address a = makeAddr("a");
        _commit(l, a, 1 ether, 0.5 ether);
        vm.warp(start + 1 hours);
        _reveal(l, a, 0.5 ether);
        vm.warp(start + 2 hours);
        l.finalize();
        assertEq(uint8(l.status()), uint8(NinjaLaunch.Status.Failed));
        assertEq(l.pair(), address(0));
        vm.prank(a);
        l.claim();
        assertEq(a.balance, 1 ether);
        assertEq(l.token().balanceOf(a), 0);
        assertEq(l.token().balanceOf(creator), 0);
    }

    function test_NobodyReveals_Fails() public {
        NinjaLaunch l = _create(_config());
        address a = makeAddr("a");
        _commit(l, a, 1 ether, 0.5 ether);
        vm.warp(start + 2 hours);
        l.finalize();
        assertEq(uint8(l.status()), uint8(NinjaLaunch.Status.Failed));
        vm.prank(a);
        l.claim();
        // Not revealing costs the fee even when the launch fails; the fee is destroyed, not paid to anyone.
        assertEq(a.balance, 0.95 ether);
        assertEq(l.DEAD().balance, 0.05 ether);
        assertEq(address(l).balance, 0);
        vm.expectRevert(NinjaLaunch.TooEarly.selector);
        l.releaseCreatorTokens();
    }

    // Filling the deposit limit and then not revealing must cost something.
    function test_FillingTheLimitAndNotRevealing_IsNotFree() public {
        NinjaLaunch.Config memory c = _config();
        c.maxTotalDeposits = 4 ether;
        NinjaLaunch l = _create(c);
        address x = makeAddr("x");
        address y = makeAddr("y");
        _commit(l, x, 2 ether, 2 ether);
        _commit(l, y, 2 ether, 2 ether);
        vm.warp(start + 2 hours);
        l.finalize();
        vm.prank(x);
        l.claim();
        assertEq(x.balance, 1.9 ether);
    }

    function test_Rescue_OnlyAfterDelay() public {
        (NinjaLaunch l, address[6] memory w) = _example();
        vm.expectRevert(NinjaLaunch.TooEarly.selector);
        l.rescue();
        vm.warp(start + 2 hours + 3 days);
        l.rescue();
        assertEq(uint8(l.status()), uint8(NinjaLaunch.Status.Failed));
        vm.prank(w[2]);
        l.claim();
        assertEq(w[2].balance, 2 ether);
        // A rescue charges no fee, even to a wallet that never revealed.
        vm.prank(w[5]);
        l.claim();
        assertEq(w[5].balance, 1 ether);
        vm.expectRevert(NinjaLaunch.NotLive.selector);
        l.finalize();
    }

    // ───────── rules on commit ─────────

    function test_Commit_Rules() public {
        NinjaLaunch.Config memory c = _config();
        c.commitStart = start + 10 minutes;
        c.maxTotalDeposits = 3 ether;
        NinjaLaunch l = _create(c);
        address a = makeAddr("a");
        vm.deal(a, 10 ether);
        bytes32 h = l.commitmentOf(a, 1, bytes32(uint256(1)));

        vm.startPrank(a);
        vm.expectRevert(NinjaLaunch.NotInCommitWindow.selector);
        l.commit{value: 1 ether}(h);

        vm.warp(start + 10 minutes);
        vm.expectRevert(NinjaLaunch.NotATier.selector);
        l.commit{value: 0.7 ether}(h);
        vm.expectRevert(NinjaLaunch.NotATier.selector);
        l.commit{value: 0}(h);
        vm.expectRevert(NinjaLaunch.EmptyCommitment.selector);
        l.commit{value: 1 ether}(bytes32(0));

        l.commit{value: 1 ether}(h);
        vm.expectRevert(NinjaLaunch.AlreadyCommitted.selector);
        l.commit{value: 1 ether}(h);
        vm.stopPrank();

        // Deposit limit: 1 already in, 2 more fits, then nothing does.
        _commit(l, makeAddr("b"), 2 ether, 1 ether);
        address d = makeAddr("d");
        vm.deal(d, 1 ether);
        vm.prank(d);
        vm.expectRevert(NinjaLaunch.DepositLimitReached.selector);
        l.commit{value: 0.5 ether}(h);

        vm.warp(start + 1 hours);
        vm.prank(d);
        vm.expectRevert(NinjaLaunch.NotInCommitWindow.selector);
        l.commit{value: 0.5 ether}(h);
    }

    // ───────── rules on reveal ─────────

    function test_Reveal_Rules() public {
        NinjaLaunch l = _create(_config());
        address a = makeAddr("a");
        bytes32 salt = _commit(l, a, 1 ether, 0.6 ether);

        vm.startPrank(a);
        vm.expectRevert(NinjaLaunch.NotInRevealWindow.selector);
        l.reveal(0.6 ether, salt);

        vm.warp(start + 1 hours);
        vm.expectRevert(NinjaLaunch.WrongReveal.selector);
        l.reveal(0.5 ether, salt);
        vm.expectRevert(NinjaLaunch.WrongReveal.selector);
        l.reveal(0.6 ether, bytes32(uint256(7)));
        vm.expectRevert(NinjaLaunch.BadAmount.selector);
        l.reveal(1.5 ether, salt);
        vm.expectRevert(NinjaLaunch.BadAmount.selector);
        l.reveal(0, salt);
        vm.stopPrank();

        // An amount under half the deposit cannot be revealed, even with a matching commitment.
        address low = makeAddr("low");
        vm.warp(start);
        bytes32 lowSalt = _commit(l, low, 2 ether, 0.9 ether);
        vm.warp(start + 1 hours);
        vm.prank(low);
        vm.expectRevert(NinjaLaunch.BadAmount.selector);
        l.reveal(0.9 ether, lowSalt);
        vm.startPrank(a);

        l.reveal(0.6 ether, salt);
        vm.expectRevert(NinjaLaunch.AlreadyRevealed.selector);
        l.reveal(0.6 ether, salt);
        vm.stopPrank();

        vm.prank(makeAddr("stranger"));
        vm.expectRevert(NinjaLaunch.NothingCommitted.selector);
        l.reveal(1, salt);
    }

    function test_CommitmentCannotBeCopiedByAnotherWallet() public {
        NinjaLaunch l = _create(_config());
        address a = makeAddr("a");
        address thief = makeAddr("thief");
        bytes32 salt = _commit(l, a, 1 ether, 0.6 ether);
        (bytes32 copied,,,) = l.bids(a);
        vm.deal(thief, 1 ether);
        vm.prank(thief);
        l.commit{value: 1 ether}(copied);
        vm.warp(start + 1 hours);
        _reveal(l, a, 0.6 ether);
        vm.prank(thief);
        vm.expectRevert(NinjaLaunch.WrongReveal.selector);
        l.reveal(0.6 ether, salt);
    }

    function test_RevealAfterWindow_BuysNothing() public {
        NinjaLaunch l = _create(_config());
        address a = makeAddr("a");
        bytes32 salt = _commit(l, a, 1 ether, 0.6 ether);
        vm.warp(start + 2 hours);
        vm.prank(a);
        vm.expectRevert(NinjaLaunch.NotInRevealWindow.selector);
        l.reveal(0.6 ether, salt);
    }

    // ───────── rules on finalize and claim ─────────

    function test_Finalize_And_Claim_Rules() public {
        (NinjaLaunch l, address[6] memory w) = _example();
        vm.warp(start + 2 hours - 1);
        vm.expectRevert(NinjaLaunch.RevealNotOver.selector);
        l.finalize();
        vm.prank(w[0]);
        vm.expectRevert(NinjaLaunch.NotSettled.selector);
        l.claim();

        vm.warp(start + 2 hours);
        vm.prank(makeAddr("anyone"));
        l.finalize();
        vm.expectRevert(NinjaLaunch.NotLive.selector);
        l.finalize();
        vm.expectRevert(NinjaLaunch.NotLive.selector);
        l.rescue();

        vm.startPrank(w[0]);
        l.claim();
        vm.expectRevert(NinjaLaunch.AlreadyClaimed.selector);
        l.claim();
        vm.stopPrank();

        vm.prank(makeAddr("stranger"));
        vm.expectRevert(NinjaLaunch.NothingCommitted.selector);
        l.claim();
    }

    function test_ReentrantClaim_PaysOnce() public {
        NinjaLaunch l = _create(_config());
        Reenterer r = new Reenterer(l);
        address other = makeAddr("other");
        _commit(l, other, 2 ether, 2 ether);
        bytes32 salt = bytes32(uint256(9));
        r.commit{value: 1 ether}(l.commitmentOf(address(r), 0.5 ether, salt));
        vm.warp(start + 1 hours);
        vm.prank(address(r));
        l.reveal(0.5 ether, salt);
        _reveal(l, other, 2 ether);
        vm.warp(start + 2 hours);
        l.finalize();
        (,, uint256 refund) = l.quote(address(r));
        r.claim();
        assertEq(r.received(), refund);
        assertFalse(r.secondClaimWorked());
    }

    function test_WalletThatRejectsBnb_IsPaidInWbnb() public {
        NinjaLaunch l = _create(_config());
        Rejector bad = new Rejector();
        address a = makeAddr("a");
        _commit(l, a, 1 ether, 1 ether);
        bad.commit{value: 1 ether}(l, l.commitmentOf(address(bad), 1 ether, bytes32(0)));
        vm.warp(start + 1 hours);
        _reveal(l, a, 1 ether);
        vm.warp(start + 2 hours);
        l.finalize();
        // A wallet that cannot receive BNB is paid in wrapped BNB, so nothing is stuck.
        bad.claim(l);
        assertEq(wbnb.balanceOf(address(bad)), 0.95 ether);
        vm.prank(a);
        l.claim();
        assertEq(l.token().balanceOf(a), SALE);
    }

    // Someone creates the pair early and pushes WBNB into it to try to block the opening.
    function test_StrayWbnbInPair_CannotBlockOpening() public {
        (NinjaLaunch l,) = _example();
        address griefer = makeAddr("griefer");
        vm.deal(griefer, 1 ether);
        vm.startPrank(griefer);
        MockV2Pair pair = MockV2Pair(v2.createPair(address(l.token()), address(wbnb)));
        wbnb.deposit{value: 1 ether}();
        wbnb.transfer(address(pair), 1 ether);
        pair.sync();
        vm.stopPrank();

        l.finalize();
        assertEq(l.pair(), address(pair));
        assertEq(pair.balanceOf(griefer), 0);
        // The griefer's WBNB is now locked in the pool; it only raised the opening price.
        assertEq(wbnb.balanceOf(address(pair)), l.poolBnb() + 1 ether);
    }

    // ───────── configuration ─────────

    function test_Config_Rejected() public {
        NinjaLaunch.Config memory c = _config();
        c.maxTotalDeposits = GUARD + 1;
        vm.prank(creator);
        vm.expectRevert(NinjaFactory.OverGuardedLimit.selector);
        factory.createLaunch(c);

        c = _config();
        vm.expectRevert(NinjaFactory.NotCreator.selector);
        factory.createLaunch(c);

        c = _config();
        c.minRaise = 0;
        _expectBad(c);
        c = _config();
        c.minRaise = CAP + 1;
        _expectBad(c);
        c = _config();
        c.minRaise = CAP / 10 - 1;
        _expectBad(c);
        c = _config();
        c.creatorTokens = SALE / 2 + 1;
        _expectBad(c);
        c = _config();
        c.noRevealFeeBps = 1001;
        _expectBad(c);
        c = _config();
        c.tiers[0] = 0.0009 ether;
        _expectBad(c);
        c = _config();
        c.commitStart = start + 31 days;
        c.commitEnd = c.commitStart + 1 hours;
        c.revealEnd = c.commitEnd + 1 hours;
        _expectBad(c);
        c = _config();
        c.revealEnd = c.commitEnd + 59 minutes;
        _expectBad(c);
        c = _config();
        c.maxTotalDeposits = CAP - 1;
        _expectBad(c);
        c = _config();
        c.saleTokens = 1;
        _expectBad(c);
        c = _config();
        c.saleTokens = uint256(type(uint112).max);
        _expectBad(c);
        c = _config();
        c.commitStart = start - 1;
        _expectBad(c);
        c = _config();
        c.commitEnd = start + 1 minutes;
        _expectBad(c);
        c = _config();
        c.revealEnd = c.commitEnd + 31 days;
        _expectBad(c);
        c = _config();
        c.tiers = new uint256[](0);
        _expectBad(c);
        c = _config();
        c.tiers[1] = c.tiers[0];
        _expectBad(c);
        c = _config();
        c.tiers[2] = 51 ether;
        _expectBad(c);
        c = _config();
        c.tiers = new uint256[](9);
        for (uint256 i; i < 9; ++i) c.tiers[i] = (i + 1) * 0.1 ether;
        _expectBad(c);
    }

    function _expectBad(NinjaLaunch.Config memory c) internal {
        vm.prank(creator);
        vm.expectRevert();
        factory.createLaunch(c);
    }

    function test_FactoryListsLaunches() public {
        NinjaLaunch a = _create(_config());
        NinjaLaunch b = _create(_config());
        assertEq(factory.launchCount(), 2);
        assertTrue(factory.isLaunch(address(a)));
        address[] memory page = factory.launchesPage(1, 10);
        assertEq(page.length, 1);
        assertEq(page[0], address(b));
        assertEq(factory.launchesPage(5, 10).length, 0);
    }

    function test_Phase() public {
        NinjaLaunch.Config memory c = _config();
        c.commitStart = start + 10 minutes;
        NinjaLaunch l = _create(c);
        assertEq(l.phase(), 0);
        vm.warp(start + 10 minutes);
        assertEq(l.phase(), 1);
        vm.warp(start + 1 hours);
        assertEq(l.phase(), 2);
        vm.warp(start + 2 hours);
        assertEq(l.phase(), 3);
        l.finalize();
        assertEq(l.phase(), 5);
    }

    // ───────── fuzz: whatever people do, everyone can be paid ─────────

    function testFuzz_AlwaysSolvent(uint256 seed, uint8 buyers, uint256 cap) public {
        uint256 n = bound(buyers, 1, 24);
        NinjaLaunch.Config memory c = _config();
        c.raiseCap = bound(cap, 0.01 ether, 40 ether);
        c.minRaise = c.raiseCap / 10;
        c.noRevealFeeBps = seed % 1001;
        NinjaLaunch l = _create(c);

        address[] memory who = new address[](n);
        uint256[] memory amt = new uint256[](n);
        bool[] memory shows = new bool[](n);
        uint256 deposits;
        for (uint256 i; i < n; ++i) {
            uint256 r = uint256(keccak256(abi.encode(seed, i)));
            who[i] = address(uint160(0x10000 + i));
            uint256 dep = c.tiers[r % 3];
            amt[i] = bound(r >> 8, (dep + 1) / 2, dep);
            shows[i] = (r >> 200) % 5 != 0;
            _commit(l, who[i], dep, amt[i]);
            deposits += dep;
        }
        vm.warp(start + 1 hours);
        for (uint256 i; i < n; ++i) {
            if (shows[i]) _reveal(l, who[i], amt[i]);
        }
        vm.warp(start + 2 hours);
        l.finalize();

        uint256 paidOut;
        uint256 tokensOut;
        uint256 spent;
        for (uint256 i; i < n; ++i) {
            (uint256 spend,,) = l.quote(who[i]);
            spent += spend;
            vm.prank(who[i]);
            l.claim(); // must never fail for lack of funds
            paidOut += who[i].balance;
            tokensOut += l.token().balanceOf(who[i]);
        }

        if (l.status() == NinjaLaunch.Status.Failed) {
            assertEq(paidOut + l.DEAD().balance, deposits);
            assertEq(address(l).balance, 0);
            assertEq(tokensOut, 0);
        } else {
            assertLe(tokensOut, SALE);
            assertLe(spent, l.accepted());
            assertLe(l.poolBnb(), spent + l.pendingFees());
            assertEq(paidOut + l.poolBnb() + address(l).balance, deposits);
            assertLe(address(l).balance, 2 * n); // dust only
            assertLe(l.accepted(), c.raiseCap);
        }
    }
}
