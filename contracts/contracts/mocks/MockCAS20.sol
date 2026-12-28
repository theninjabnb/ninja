// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {CAS20AssetCreateParams} from "../ICAS20.sol";

// Test stand-ins for the chain's CAS20 factory, for local chains that do not have CAS20 built in.
// The real factory is part of BNB Smart Chain itself. Never deploy these to a real network.

contract MockCAS20Token is ERC20 {
    address private immutable _factory;
    bool private _open = true;
    uint256 public supplyCap = type(uint128).max;

    constructor(string memory n, string memory s) ERC20(n, s) {
        _factory = msg.sender;
    }

    modifier bootstrap() {
        require(msg.sender == _factory && _open, "no role");
        _;
    }

    function mint(address to, uint256 value) external bootstrap {
        require(totalSupply() + value <= supplyCap, "cap");
        _mint(to, value);
    }

    function updateSupplyCap(uint256 cap) external bootstrap {
        require(cap >= totalSupply(), "cap");
        supplyCap = cap;
    }

    function seal() external bootstrap {
        _open = false;
    }

    function hasRole(bytes32, address) external pure returns (bool) {
        return false;
    }
}

contract MockCAS20Factory {
    mapping(address => bool) public isCAS20Initialized;

    function createCAS20(uint8, bytes32, bytes calldata params, bytes[] calldata initCalls) external returns (address token) {
        CAS20AssetCreateParams memory p = abi.decode(params, (CAS20AssetCreateParams));
        require(p.version == 1 && p.decimals == 18, "params");
        MockCAS20Token t = new MockCAS20Token(p.name, p.symbol);
        for (uint256 i; i < initCalls.length; ++i) {
            (bool ok,) = address(t).call(initCalls[i]);
            require(ok, "init");
        }
        t.seal();
        token = address(t);
        isCAS20Initialized[token] = true;
    }
}
