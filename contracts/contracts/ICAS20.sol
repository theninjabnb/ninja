// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

// The parts of BNB Chain's Compliant Asset Standard (CAS20, BEP-702) that a Ninja launch uses.
// CAS20 tokens are built into the chain: they are created by calling one fixed factory address,
// not by deploying a contract.

/// @dev The chain's CAS20 factory. Same address on every BNB Smart Chain network.
address constant CAS20_FACTORY = 0xCA5f000000000000000000000000000000000000;

interface ICAS20Factory {
    enum Variant {
        ASSET,
        STABLECOIN
    }

    /// @notice Creates a CAS20 token. `initCalls` run against the new token as its creator, before anyone else can touch it.
    function createCAS20(Variant variant, bytes32 salt, bytes calldata params, bytes[] calldata initCalls)
        external
        returns (address token);

    function isCAS20Initialized(address token) external view returns (bool);
}

/// @dev `params` for an Asset-variant token, ABI-encoded.
struct CAS20AssetCreateParams {
    uint8 version; // 1
    string name;
    string symbol;
    address initialAdmin; // zero for a token that nobody can ever administer
    uint8 decimals; // 6 to 18
}

interface ICAS20 {
    function mint(address to, uint256 value) external;
    function updateSupplyCap(uint256 newCap) external;
    function supplyCap() external view returns (uint256);
    function hasRole(bytes32 role, address account) external view returns (bool);
}
