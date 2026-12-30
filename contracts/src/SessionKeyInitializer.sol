// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @notice Manage keys in the storage of the EIP-7702 account.
/// @dev The account must call itself. A third-party initializer must never be
///      able to select or revoke keys just because the delegation exists.
abstract contract SessionKeyInitializer {
    error OnlySelf();
    error InvalidSessionKey();
    error LengthMismatch();

    event SessionKeyAuthorized(address indexed delegator, address indexed sessionKey, uint256 expiry);
    event SessionKeyRevoked(address indexed delegator, address indexed sessionKey);

    /// @notice An expiry of zero means the key is not authorized.
    mapping(address delegator => mapping(address sessionKey => uint256 expiry)) public sessionKeyExpiry;

    modifier onlySelf() {
        if (msg.sender != address(this)) revert OnlySelf();
        _;
    }

    function authorizeSessionKey(address sessionKey, uint256 expiry) external onlySelf {
        _authorize(sessionKey, expiry);
    }

    /// @notice A self-sponsored delegation can initialize multiple keys in one call.
    function initialize(address[] calldata keys, uint256[] calldata expiries) external onlySelf {
        if (keys.length != expiries.length) revert LengthMismatch();
        for (uint256 i; i < keys.length; ++i) {
            _authorize(keys[i], expiries[i]);
        }
    }

    function revokeSessionKey(address sessionKey) external onlySelf {
        delete sessionKeyExpiry[address(this)][sessionKey];
        emit SessionKeyRevoked(address(this), sessionKey);
    }

    function isSessionKeyAuthorized(address delegator, address sessionKey)
        public
        view
        returns (bool authorized, uint256 expiry)
    {
        expiry = sessionKeyExpiry[delegator][sessionKey];
        authorized = expiry != 0 && expiry >= block.timestamp;
    }

    function _authorize(address sessionKey, uint256 expiry) private {
        if (sessionKey == address(0)) revert InvalidSessionKey();
        sessionKeyExpiry[address(this)][sessionKey] = expiry;
        emit SessionKeyAuthorized(address(this), sessionKey, expiry);
    }
}
