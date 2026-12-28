// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {NinjaCas20Launch} from "./NinjaCas20Launch.sol";

/// @title Creates Ninja launches whose token is a CAS20 token, and keeps the list of them.
/// @notice No owner. The guarded limit is fixed for the life of this factory: raising it means
///         deploying, and reviewing, a new factory.
contract NinjaCas20Factory {
    address public immutable v2Factory;
    address public immutable wbnb;
    /// @notice The most BNB any one launch made here may ever hold.
    uint256 public immutable guardedLimit;

    address[] public launches;
    mapping(address => bool) public isLaunch;

    event LaunchCreated(address indexed launch, address indexed token, address indexed creator, string name, string symbol);

    error OverGuardedLimit();
    error NotCreator();

    constructor(address v2Factory_, address wbnb_, uint256 guardedLimit_) {
        require(v2Factory_ != address(0) && wbnb_ != address(0) && guardedLimit_ != 0, "config");
        v2Factory = v2Factory_;
        wbnb = wbnb_;
        guardedLimit = guardedLimit_;
    }

    function createLaunch(NinjaCas20Launch.Config calldata c) external returns (address launch) {
        if (c.creator != msg.sender) revert NotCreator();
        if (c.maxTotalDeposits > guardedLimit) revert OverGuardedLimit();
        NinjaCas20Launch l = new NinjaCas20Launch(c, v2Factory, wbnb);
        launch = address(l);
        launches.push(launch);
        isLaunch[launch] = true;
        emit LaunchCreated(launch, address(l.token()), c.creator, c.name, c.symbol);
    }

    function launchCount() external view returns (uint256) {
        return launches.length;
    }

    /// @notice A page of launch addresses, newest last.
    function launchesPage(uint256 from, uint256 count) external view returns (address[] memory page) {
        uint256 n = launches.length;
        if (from >= n) return new address[](0);
        uint256 to = from + count > n ? n : from + count;
        page = new address[](to - from);
        for (uint256 i = from; i < to; ++i) page[i - from] = launches[i];
    }
}
