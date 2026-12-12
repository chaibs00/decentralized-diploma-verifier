<div align="center">

# 🎓 SSI Diploma Verification

**A decentralized system to issue and verify university diplomas in seconds**
using Self-Sovereign Identity (SSI), W3C DID / Verifiable Credentials and Ethereum.

![Solidity](https://img.shields.io/badge/Solidity-363636?style=for-the-badge&logo=solidity&logoColor=white)
![Ethereum](https://img.shields.io/badge/Sepolia-627EEA?style=for-the-badge&logo=ethereum&logoColor=white)
![Hardhat](https://img.shields.io/badge/Hardhat-FFF100?style=for-the-badge&logo=hardhat&logoColor=black)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

</div>

---

## 📌 Table of contents

- [The problem](#-the-problem)
- [How it works](#-how-it-works)
- [Architecture](#-architecture)
- [Tech stack](#-tech-stack)
- [Project structure](#-project-structure)
- [Getting started](#-getting-started)
- [Diploma format (VC)](#-diploma-format-vc)
- [Smart contracts](#-smart-contracts)
- [API endpoints](#-api-endpoints)
- [Team](#-team)
- [Roadmap](#-roadmap)
- [Security notes](#-security-notes)

---

## ❓ The problem

Diploma fraud is real, and checking a diploma by hand is slow: an employer has to contact the university and wait days or weeks.

**Our solution:** the university issues a **digitally signed diploma** and records its **proof (hash)** on Ethereum. The graduate keeps it in a **digital wallet**, and any employer can verify it **in seconds**, without contacting the university.

---

## ⚙️ How it works

```
 🏫 University  ──(1) issues & signs──►  🎓 Graduate  ──(2) shares (QR)──►  💼 Employer
      │                                                                        │
      │ writes proof (hash)                                    (3) reads proof │
      ▼                                                                        ▼
 ┌──────────────────────────────── ⛓️ Ethereum (Sepolia) ───────────────────────────────┐
 │        trusted universities  ·  diploma hashes  ·  revocation status                 │
 └──────────────────────────────────────────────────────────────────────────────────────┘
```

1. **The university issues the diploma.** It creates a W3C Verifiable Credential (name, degree, year…), signs it, and anchors its hash on Ethereum.
2. **The graduate receives it** in their wallet (web app) and can share it as a QR code or a file.
3. **The employer verifies it.** The app runs 4 checks:
   - ✍️ **Signature**: was it really signed by the university?
   - 🔗 **On-chain hash**: does it match the proof stored on Ethereum?
   - 🏛️ **Trusted issuer**: is the university accredited?
   - 🚫 **Not revoked**: has the university cancelled it?

   Result: ✅ **Valid** · ❌ **Invalid** · ⚠️ **Revoked**

> 🔒 **Privacy:** the diploma itself is **never stored on the blockchain**. Only its hash is, so no personal data is public.

---

## 🏗️ Architecture

```mermaid
flowchart TB
    FE["⚛️ Frontend: React + Vite<br/>Admin page · Graduate wallet · Employer verification"]
    BE["🐍 Backend: Python + FastAPI<br/>Issue · Sign · Revoke · optional /verify"]
    DB[("🍃 MongoDB<br/>university records")]
    BC["⛓️ Ethereum Sepolia: Solidity contracts<br/>Trusted issuers · Diploma hashes · Revocation"]

    FE -- "REST (Axios)" --> BE
    BE --> DB
    BE -- "Web3.py: anchor / revoke" --> BC
    FE -. "ethers.js: direct verification (read-only)" .-> BC
```

Verification works in **two ways**:

| Mode | How | Needs the backend? |
|---|---|---|
| **Direct** (decentralized) | The employer page checks the signature and reads the contracts with ethers.js | ❌ No |
| **Through the backend** | The employer page calls `POST /verify` | ✅ Yes |

> The backend only orchestrates the **university's side** (issuing and revoking). Verification still works when the backend is offline.

---

## 🧰 Tech stack

| Layer | Tools |
|---|---|
| **Blockchain** | Solidity · Hardhat · OpenZeppelin · ethers.js · MetaMask · Sepolia · Etherscan |
| **Backend** | Python · FastAPI · Pydantic · Web3.py (eth-account) · PyJWT · MongoDB |
| **Frontend** | React · Vite · Tailwind CSS · Axios · ethers.js · did-jwt-vc · QR code library |
| **Standards** | W3C Verifiable Credentials · W3C DIDs (`did:ethr`) · VC-JWT (ES256K) |
| **Team tools** | VS Code · Git · GitHub · Postman · Figma |

---

## 📁 Project structure

```bash
ssi-diploma-verification/
├── blockchain/                  # P1 — Smart contracts (Hardhat)
│   ├── contracts/               # Solidity contracts
│   │   ├── IssuerRegistry.sol
│   │   ├── DiplomaRegistry.sol
│   │   └── Lock.sol
│   ├── deployments/             # ABI + deployed addresses
│   │   ├── abi/
│   │   ├── localhost.json
│   │   └── sepolia.json
│   ├── ignition/
│   ├── scripts/                 # deploy.js
│   ├── test/                    # unit tests
│   ├── hardhat.config.js
│   └── package.json
│
├── backend/                     # P2 — University backend (FastAPI)
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── db.py
│   │   ├── models/              # Pydantic models
│   │   ├── services/            # blockchain.py, vc.py
│   │   └── routes/              # API endpoints
│   ├── tests/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/                    # P3 — React + Vite (planned)
│
├── docs/                        # Work plan, report, diagrams, API docs
│
├── docker-compose.yml           # Runs backend, MongoDB and Hardhat (planned)
├── .gitignore
└── README.md
```

| Folder | Owner | Content |
|---|---|---|
| `blockchain/` | P1 | Smart contracts, tests and deployment (Solidity, Hardhat) |
| `backend/` | P2 | University server: issues, signs, anchors and revokes diplomas (FastAPI, Web3.py, MongoDB) |
| `frontend/` | P3 | Admin page, graduate wallet and employer verification page (React) |
| `docs/` | All | Work plan, report, diagrams and API documentation |

---

## 🐳 Run the project (Docker)

Requirements: Docker Desktop.

```bash
# 1. Settings
cp .env.example .env                    # MongoDB username and password
cp backend/.env.example backend/.env    # backend settings (fill in API_KEY)

# 2. Start everything
docker compose up -d --build

# 3. Deploy the contracts on the local blockchain
#    (needed after every restart: the local chain starts empty)
docker compose exec hardhat npx hardhat run scripts/deploy.js --network localhost
```

| Service | URL | Description |
|---|---|---|
| `backend` | http://localhost:8000/docs | University backend (FastAPI) |
| `hardhat` | http://localhost:8545 | Local Ethereum blockchain |
| `mongo` | mongodb://localhost:27017 | Database |

Useful commands:

| Command | What it does |
|---|---|
| `docker compose ps` | See what's running |
| `docker compose logs -f backend` | Follow the backend's logs |
| `docker compose down` | Stop everything (data is kept) |
| `docker compose down -v` | Stop and delete all data |

--- 

## 🚀 Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) 18+ and npm
- [Python](https://www.python.org/) 3.10+
- [MongoDB](https://www.mongodb.com/) (local or free Atlas cluster)
- [MetaMask](https://metamask.io/) with some **Sepolia test ETH** (from a faucet)
- An RPC URL for Sepolia (e.g. Alchemy or Infura, free tier)

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/ssi-diploma-verification.git
cd ssi-diploma-verification
```

### 2. Smart contracts (`/contracts`)

```bash
cd contracts
npm install
cp .env.example .env          # add SEPOLIA_RPC_URL, PRIVATE_KEY, ETHERSCAN_API_KEY
npx hardhat compile
npx hardhat test
npx hardhat run scripts/deploy.js --network sepolia
```

### 3. Backend (`/backend`)

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env          # add MONGO_URI, SEPOLIA_RPC_URL, UNIVERSITY_PRIVATE_KEY, contract addresses
uvicorn app.main:app --reload
```

API docs available at **http://localhost:8000/docs**

### 4. Frontend (`/frontend`)

```bash
cd frontend
npm install
cp .env.example .env          # add VITE_API_URL, VITE_RPC_URL, contract addresses
npm run dev
```

App available at **http://localhost:5173**

---

## 📄 Diploma format (VC)

Example of a diploma before signing (it is then signed as a **JWT**, and the `keccak256` hash of the signed JWT is anchored on-chain):

```json
{
  "@context": ["https://www.w3.org/ns/credentials/v2"],
  "type": ["VerifiableCredential", "DiplomaCredential"],
  "issuer": "did:ethr:sepolia:0xUNIVERSITY...",
  "validFrom": "2026-07-15T00:00:00Z",
  "credentialSubject": {
    "id": "did:ethr:sepolia:0xGRADUATE...",
    "name": "Student Name",
    "degree": "Engineering degree",
    "field": "Computer Engineering",
    "honors": "Good",
    "graduationYear": 2026
  }
}
```

---

## 📜 Smart contracts

| Function | Called by | Role |
|---|---|---|
| `addIssuer(address, name)` | Admin | Accredit a university |
| `removeIssuer(address)` | Admin | Remove a university |
| `isTrustedIssuer(address)` | Backend, Frontend | Is this university trusted? |
| `anchorDiploma(bytes32 hash)` | Backend | Record a diploma's proof |
| `revokeDiploma(bytes32 hash)` | Backend | Cancel a diploma |
| `verifyDiploma(bytes32 hash)` | Backend, Frontend | Returns exists · issuer · date · revoked |

**Deployed on Sepolia:**

| Contract | Address |
|---|---|
| IssuerRegistry | `0x...` *(to fill after deployment)* |
| DiplomaRegistry | `0x...` *(to fill after deployment)* |

---

## 🔌 API endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/credentials` | Issue a diploma (validate, sign, anchor, save) |
| `GET` | `/credentials` | List issued diplomas |
| `GET` | `/credentials/{id}` | Get one signed diploma |
| `POST` | `/credentials/{id}/revoke` | Revoke a diploma (database + on-chain) |
| `POST` | `/verify` | *(optional)* Verify a diploma through the backend |

---

## 👥 Team

| Member | Role | Responsibilities |
|---|---|---|
| **P1** | ⛓️ Blockchain | Smart contracts, tests, Sepolia deployment, technical docs |
| **P2** | 🐍 University backend & SSI | VC creation & signing, hash anchoring, revocation, REST API |
| **P3** | ⚛️ Frontend | Admin page, graduate wallet, employer verification, UI/UX |

---

## 🗺️ Roadmap

- [ ] **Weeks 1–2:** research (SSI, DID, VC, Ethereum), architecture, freeze VC format / ABI / API
- [ ] **Weeks 3–5:** parallel development (contracts · backend · frontend, with mocks)
- [ ] **Weeks 6–7:** integration and end-to-end tests
- [ ] **Week 8:** security review, documentation, report and demo

**Bonus features**
- [ ] Selective disclosure (SD-JWT): share only some fields of the diploma
- [ ] Verification with the backend turned off (demo)

---

## 🔐 Security notes

- Private keys live **only** in `.env` files, which are listed in `.gitignore` and must never be committed.
- No personal data is stored on-chain, only hashes.
- Only accredited universities can anchor diplomas, and only the issuing university can revoke them.
- This project runs on the **Sepolia testnet**. It is an academic prototype, not production-ready.

---

<div align="center">

Made for the Blockchain course · 2026

</div>