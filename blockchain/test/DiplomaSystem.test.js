const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Système de vérification des diplômes", function () {
  let owner, university, other;
  let issuerRegistry, diplomaRegistry;
  const hash = ethers.keccak256(ethers.toUtf8Bytes("faux-jwt-de-diplome"));

  beforeEach(async function () {
    [owner, university, other] = await ethers.getSigners();

    const IssuerRegistry = await ethers.getContractFactory("IssuerRegistry");
    issuerRegistry = await IssuerRegistry.deploy();

    const DiplomaRegistry = await ethers.getContractFactory("DiplomaRegistry");
    diplomaRegistry = await DiplomaRegistry.deploy(await issuerRegistry.getAddress());

    await issuerRegistry.addIssuer(university.address, "ENSA");
  });

  describe("IssuerRegistry", function () {
    it("seul le owner peut ajouter un émetteur", async function () {
      await expect(
        issuerRegistry.connect(other).addIssuer(other.address, "Fausse Univ")
      ).to.be.revertedWithCustomError(issuerRegistry, "OwnableUnauthorizedAccount");
    });

    it("reconnaît un émetteur ajouté", async function () {
      expect(await issuerRegistry.isTrustedIssuer(university.address)).to.equal(true);
      expect(await issuerRegistry.isTrustedIssuer(other.address)).to.equal(false);
    });

    it("le owner peut retirer un émetteur", async function () {
      await issuerRegistry.removeIssuer(university.address);
      expect(await issuerRegistry.isTrustedIssuer(university.address)).to.equal(false);
    });

    it("émet l'événement IssuerAdded", async function () {
      await expect(issuerRegistry.addIssuer(other.address, "Autre Univ"))
        .to.emit(issuerRegistry, "IssuerAdded");
    });
  });

  describe("DiplomaRegistry", function () {
    it("un émetteur de confiance peut ancrer un hash", async function () {
      await expect(diplomaRegistry.connect(university).anchorDiploma(hash))
        .to.emit(diplomaRegistry, "DiplomaAnchored");

      const r = await diplomaRegistry.verifyDiploma(hash);
      expect(r.exists).to.equal(true);
      expect(r.issuer).to.equal(university.address);
      expect(r.revoked).to.equal(false);
    });

    it("refuse un émetteur non reconnu", async function () {
      await expect(
        diplomaRegistry.connect(other).anchorDiploma(hash)
      ).to.be.revertedWith("Not a trusted issuer");
    });

    it("refuse d'ancrer deux fois le même hash", async function () {
      await diplomaRegistry.connect(university).anchorDiploma(hash);
      await expect(
        diplomaRegistry.connect(university).anchorDiploma(hash)
      ).to.be.revertedWith("Already anchored");
    });

    it("seul l'émetteur d'origine peut révoquer", async function () {
      await issuerRegistry.addIssuer(other.address, "Autre Univ");
      await diplomaRegistry.connect(university).anchorDiploma(hash);
      await expect(
        diplomaRegistry.connect(other).revokeDiploma(hash)
      ).to.be.revertedWith("Only the issuer can revoke");
    });

    it("révoque un diplôme et met à jour le statut", async function () {
      await diplomaRegistry.connect(university).anchorDiploma(hash);
      await expect(diplomaRegistry.connect(university).revokeDiploma(hash))
        .to.emit(diplomaRegistry, "DiplomaRevoked");

      const r = await diplomaRegistry.verifyDiploma(hash);
      expect(r.revoked).to.equal(true);
    });

    it("refuse de révoquer deux fois ou un diplôme inconnu", async function () {
      await expect(
        diplomaRegistry.connect(university).revokeDiploma(hash)
      ).to.be.revertedWith("Diploma not found");

      await diplomaRegistry.connect(university).anchorDiploma(hash);
      await diplomaRegistry.connect(university).revokeDiploma(hash);
      await expect(
        diplomaRegistry.connect(university).revokeDiploma(hash)
      ).to.be.revertedWith("Already revoked");
    });

    it("verifyDiploma renvoie exists=false pour un hash inconnu", async function () {
      const r = await diplomaRegistry.verifyDiploma(ethers.keccak256(ethers.toUtf8Bytes("inconnu")));
      expect(r.exists).to.equal(false);
    });
  });
});