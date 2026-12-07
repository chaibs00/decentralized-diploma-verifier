// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";

contract IssuerRegistry is Ownable {
    struct Issuer {
        string name;
        bool trusted;
    }

    mapping(address => Issuer) private issuers;

    event IssuerAdded(address indexed issuer, string name);
    event IssuerRemoved(address indexed issuer);

    constructor() Ownable(msg.sender) {}

    function addIssuer(address issuer, string calldata name) external onlyOwner {
        require(issuer != address(0), "Invalid address");
        require(!issuers[issuer].trusted, "Already trusted");
        issuers[issuer] = Issuer(name, true);
        emit IssuerAdded(issuer, name);
    }

    function removeIssuer(address issuer) external onlyOwner {
        require(issuers[issuer].trusted, "Not trusted");
        issuers[issuer].trusted = false;
        emit IssuerRemoved(issuer);
    }

    function isTrustedIssuer(address issuer) external view returns (bool) {
        return issuers[issuer].trusted;
    }

    function getIssuerName(address issuer) external view returns (string memory) {
        return issuers[issuer].name;
    }
}