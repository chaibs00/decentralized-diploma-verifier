const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Déploiement avec :", deployer.address);

  const IssuerRegistry = await hre.ethers.getContractFactory("IssuerRegistry");
  const issuerRegistry = await IssuerRegistry.deploy();
  await issuerRegistry.waitForDeployment();
  const issuerAddr = await issuerRegistry.getAddress();

  const DiplomaRegistry = await hre.ethers.getContractFactory("DiplomaRegistry");
  const diplomaRegistry = await DiplomaRegistry.deploy(issuerAddr);
  await diplomaRegistry.waitForDeployment();
  const diplomaAddr = await diplomaRegistry.getAddress();

  // Enregistrer l'université (adresse fournie par P2)
  if (process.env.UNIVERSITY_ADDRESS) {
    const tx = await issuerRegistry.addIssuer(process.env.UNIVERSITY_ADDRESS, "ENSA");
    await tx.wait();
    console.log("Université enregistrée :", process.env.UNIVERSITY_ADDRESS);
  }

  const network = await hre.ethers.provider.getNetwork();
  const out = {
    network: hre.network.name,
    chainId: Number(network.chainId),
    deployer: deployer.address,
    IssuerRegistry: issuerAddr,
    DiplomaRegistry: diplomaAddr,
    deployedAt: new Date().toISOString(),
  };

  const dir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${hre.network.name}.json`), JSON.stringify(out, null, 2));

  // Export des ABI
  const abiDir = path.join(dir, "abi");
  fs.mkdirSync(abiDir, { recursive: true });
  for (const name of ["IssuerRegistry", "DiplomaRegistry"]) {
    const artifact = await hre.artifacts.readArtifact(name);
    fs.writeFileSync(path.join(abiDir, `${name}.json`), JSON.stringify(artifact.abi, null, 2));
  }

  console.log(out);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});