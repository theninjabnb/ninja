// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {NinjaLaunch} from "../contracts/NinjaLaunch.sol";
import {NinjaFactory} from "../contracts/NinjaFactory.sol";

interface IPair {
    function getReserves() external view returns (uint112, uint112, uint32);
    function token0() external view returns (address);
    function balanceOf(address) external view returns (uint256);
    function totalSupply() external view returns (uint256);
    function sync() external;
}

interface IRouter {
    function swapExactETHForTokens(uint256 minOut, address[] calldata path, address to, uint256 deadline)
        external
        payable
        returns (uint256[] memory);
}

interface IWbnb {
    function deposit() external payable;
    function transfer(address, uint256) external returns (bool);
}

interface IFactory {
    function createPair(address, address) external returns (address);
}

/// Opens a launch against the real PancakeSwap V2 contracts on a copy of BNB Smart Chain.
/// Skipped unless BSC_FORK_URL is set:  BSC_FORK_URL=https://bsc-dataseed.bnbchain.org hardhat test solidity
contract ForkTest is Test {
    address constant PCS_FACTORY = 0xcA143Ce32Fe78f1f7019d7d551a6402fC5350c73;
    address constant PCS_ROUTER = 0x10ED43C718714eb63d5aA57B78B54704E256024E;
    address constant WBNB = 0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c;
    uint256 constant SALE = 300_000_000 ether;

    bool on;
    NinjaFactory factory;
    address creator = makeAddr("creator");
    address a = makeAddr("a");
    address b = makeAddr("b");

    function setUp() public {
        string memory url = vm.envOr("BSC_FORK_URL", string(""));
        if (bytes(url).length == 0) return;
        vm.createSelectFork(url);
        on = true;
        factory = new NinjaFactory(PCS_FACTORY, WBNB, 10 ether);
    }

    function _launchReadyToFinalize() internal returns (NinjaLaunch l) {
        uint256[] memory t = new uint256[](2);
        t[0] = 1 ether;
        t[1] = 2 ether;
        uint64 start = uint64(block.timestamp);
        vm.prank(creator);
        l = NinjaLaunch(
            factory.createLaunch(
                NinjaLaunch.Config(creator, "Shuriken", "SHUR", SALE, 150_000_000 ether, 3 ether, 0.3 ether, 10 ether, 500, t, start, start + 1 hours, start + 2 hours)
            )
        );
        vm.deal(a, 2 ether);
        vm.deal(b, 2 ether);
        bytes32 ca = l.commitmentOf(a, 1.6 ether, bytes32(uint256(1)));
        bytes32 cb = l.commitmentOf(b, 2 ether, bytes32(uint256(2)));
        vm.prank(a);
        l.commit{value: 2 ether}(ca);
        vm.prank(b);
        l.commit{value: 2 ether}(cb);
        vm.warp(start + 1 hours);
        vm.prank(a);
        l.reveal(1.6 ether, bytes32(uint256(1)));
        vm.prank(b);
        l.reveal(2 ether, bytes32(uint256(2)));
        vm.warp(start + 2 hours);
    }

    function _check(NinjaLaunch l, uint256 extraBnb) internal {
        IPair pair = IPair(l.pair());
        (uint112 r0, uint112 r1,) = pair.getReserves();
        (uint256 rToken, uint256 rBnb) = pair.token0() == address(l.token()) ? (r0, r1) : (r1, r0);
        assertEq(rToken, SALE);
        assertEq(rBnb, l.poolBnb() + extraBnb);
        assertEq(pair.balanceOf(address(l)), 0);
        assertEq(pair.balanceOf(l.DEAD()) + pair.balanceOf(address(0)), pair.totalSupply());

        vm.prank(a);
        l.claim();
        vm.prank(b);
        l.claim();
        assertGt(l.token().balanceOf(a), 0);

        // The pool really trades.
        address trader = makeAddr("trader");
        vm.deal(trader, 0.1 ether);
        address[] memory path = new address[](2);
        path[0] = WBNB;
        path[1] = address(l.token());
        vm.prank(trader);
        IRouter(PCS_ROUTER).swapExactETHForTokens{value: 0.1 ether}(0, path, trader, block.timestamp);
        assertGt(l.token().balanceOf(trader), 0);
    }

    function test_Fork_OpensOnRealPancakeSwap() public {
        vm.skip(!on);
        NinjaLaunch l = _launchReadyToFinalize();
        l.finalize();
        assertEq(l.accepted(), 3 ether);
        _check(l, 0);
    }

    function test_Fork_StrayWbnbCannotBlockOpening() public {
        vm.skip(!on);
        NinjaLaunch l = _launchReadyToFinalize();
        address griefer = makeAddr("griefer");
        vm.deal(griefer, 1 ether);
        vm.startPrank(griefer);
        IPair pair = IPair(IFactory(PCS_FACTORY).createPair(address(l.token()), WBNB));
        IWbnb(WBNB).deposit{value: 1 ether}();
        IWbnb(WBNB).transfer(address(pair), 1 ether);
        pair.sync();
        vm.stopPrank();
        l.finalize();
        _check(l, 1 ether);
    }
}
