// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IIssuerRegistry {
    function isTrustedIssuer(address issuer) external view returns (bool);
}

contract DiplomaRegistry {
    struct Record {
        address issuer;
        uint64 issuedAt;
        bool revoked;
    }

    IIssuerRegistry public immutable issuerRegistry;
    mapping(bytes32 => Record) private records;

    event DiplomaAnchored(bytes32 indexed hash, address indexed issuer, uint64 issuedAt);
    event DiplomaRevoked(bytes32 indexed hash, address indexed issuer);

    constructor(address issuerRegistryAddress) {
        issuerRegistry = IIssuerRegistry(issuerRegistryAddress);
    }

    function anchorDiploma(bytes32 hash) external {
        require(issuerRegistry.isTrustedIssuer(msg.sender), "Not a trusted issuer");
        require(records[hash].issuer == address(0), "Already anchored");

        records[hash] = Record(msg.sender, uint64(block.timestamp), false);
        emit DiplomaAnchored(hash, msg.sender, uint64(block.timestamp));
    }

    function revokeDiploma(bytes32 hash) external {
        Record storage r = records[hash];
        require(r.issuer != address(0), "Diploma not found");
        require(r.issuer == msg.sender, "Only the issuer can revoke");
        require(!r.revoked, "Already revoked");

        r.revoked = true;
        emit DiplomaRevoked(hash, msg.sender);
    }

    function verifyDiploma(bytes32 hash)
        external
        view
        returns (bool exists, address issuer, uint64 issuedAt, bool revoked)
    {
        Record memory r = records[hash];
        return (r.issuer != address(0), r.issuer, r.issuedAt, r.revoked);
    }
}