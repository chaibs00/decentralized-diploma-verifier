

# Decentralized Diploma Verifier

**A decentralized system to issue and verify university diplomas in seconds**
using Self-Sovereign Identity (SSI), W3C DID / Verifiable Credentials and Ethereum.

<div align="center">

![Solidity](https://img.shields.io/badge/Solidity-0.8.24-363636?style=flat&logo=solidity&logoColor=white)
![Hardhat](https://img.shields.io/badge/Hardhat-FFF100?style=flat&logo=hardhat&logoColor=black)
![Ethereum](https://img.shields.io/badge/Ethereum-Sepolia-627EEA?style=flat&logo=ethereum&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?style=flat&logo=nodedotjs&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=flat&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat&logo=fastapi&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-8-47A248?style=flat&logo=mongodb&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat&logo=docker&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat&logo=tailwindcss&logoColor=white)

</div>

<br>

**Table of contents**

- [The problem](#the-problem)
- [How it works](#how-it-works)
- [The three parts](#the-three-parts)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Diploma format (VC)](#diploma-format-vc)
- [Smart contracts](#smart-contracts)
- [API endpoints](#api-endpoints)
- [Roadmap](#roadmap)
- [Security notes](#security-notes)

<br>

## The problem

Diploma fraud is real, and checking a diploma by hand is slow: an employer has to contact the university and wait days or weeks.

**Our solution:** the university issues a **digitally signed diploma** and records its **proof (hash)** on Ethereum. The graduate keeps it in a **digital wallet**, and any employer can verify it **in seconds**, without contacting the university.


### How it works

```
 University  ──(1) issues & signs──►  Graduate  ──(2) shares (QR)──►  Employer
     │                                                                  │
     │ writes proof (hash)                              (3) reads proof │
     ▼                                                                  ▼
 ┌─────────────────────────── Ethereum blockchain ────────────────────────────┐
 │      trusted universities  ·  diploma hashes  ·  revocation status         │
 └────────────────────────────────────────────────────────────────────────────┘
```

1. **The university issues the diploma.** It creates a W3C Verifiable Credential (name, degree, year...), signs it, and anchors its hash on Ethereum.
2. **The graduate receives it** in their wallet (web app) and can share it as a QR code or a file.
3. **The employer verifies it.** The app runs 4 checks:
   - **Signature:** was it really signed by the university?
   - **On-chain hash:** does it match the proof stored on Ethereum?
   - **Trusted issuer:** is the university accredited?
   - **Not revoked:** has the university cancelled it?

   Result: **Valid**, **Invalid** or **Revoked**.

> **Privacy:** the diploma itself is **never stored on the blockchain**. Only its hash is, so no personal data is public.

<br>

## The three parts

The project is divided into **3 parts**, one per team member. Each part is a separate folder with its own README.

| Part | Folder | Role | Purpose |
|---|---|---|---|
| **P1** | [`blockchain/`](blockchain/) | Blockchain & smart contracts | Stores, on Ethereum, which universities are trusted, the hash of each diploma, and whether it was revoked. It is the shared **source of truth**. |
| **P2** | [`backend/`](backend/) | University backend & SSI | The university's server. Turns diploma data into a signed Verifiable Credential, anchors its hash on-chain, stores records and handles revocation. It is the only part that holds the university's private key. |
| **P3** | [`frontend/`](frontend/) | Web application (DApp) | What people actually use: the university **admin page**, the graduate's **wallet**, and the employer's **verification page**. |

How they work together:

- **Issuing and revoking** go through the backend (P2), which **writes** to the blockchain (P1).
- **Verifying** is done by the frontend (P3), which **reads** the blockchain (P1) directly. It still works when the backend is offline.

<br>

## Architecture

```mermaid
flowchart TB
    FE["Frontend (P3): React + Vite<br/>Admin page · Graduate wallet · Employer verification"]
    BE["Backend (P2): Python + FastAPI<br/>Issue · Sign · Revoke · optional /verify"]
    DB[("MongoDB<br/>university records")]
    BC["Blockchain (P1): Solidity contracts on Ethereum<br/>Trusted issuers · Diploma hashes · Revocation"]

    FE -- "REST (Axios)" --> BE
    BE --> DB
    BE -- "Web3.py: anchor / revoke (write)" --> BC
    FE -. "ethers.js: direct verification (read-only)" .-> BC
```

Verification works in **two ways**:

| Mode | How | Needs the backend? |
|---|---|---|
| **Direct** (main, decentralized) | The employer page checks the signature and reads the contracts with ethers.js | No |
| **Through the backend** (optional) | The employer page calls `POST /verify` | Yes |

<br>

## Tech stack

| Part | Tools |
|---|---|
| **Blockchain (P1)** | Solidity · Hardhat · OpenZeppelin · ethers.js · MetaMask · Sepolia · Etherscan |
| **Backend (P2)** | Python · FastAPI · Pydantic · Web3.py (eth-account) · PyJWT · MongoDB |
| **Frontend (P3)** | React · Vite · Tailwind CSS · Axios · ethers.js · did-jwt-vc · QR code library |
| **Standards** | W3C Verifiable Credentials · W3C DIDs (`did:ethr`) · VC-JWT (ES256K) |
| **Infrastructure** | Docker · Docker Compose |
| **Team tools** | VS Code · Git · GitHub · Postman · Figma |

<br>

## Project structure

```
decentralized-diploma-verifier/
├── blockchain/                  # P1 — Smart contracts (Hardhat)
│   ├── contracts/               # IssuerRegistry.sol, DiplomaRegistry.sol
│   ├── deployments/             # ABI + deployed addresses (localhost, sepolia)
│   ├── scripts/                 # deploy.js
│   ├── test/                    # unit tests
│   ├── hardhat.config.js
│   └── package.json
│
├── backend/                     # P2 — University backend (FastAPI)
│   ├── app/
│   │   ├── main.py              # FastAPI app
│   │   ├── config.py            # settings from .env
│   │   ├── security.py          # API key check
│   │   ├── models/              # Pydantic models
│   │   ├── routes/              # API endpoints
│   │   └── services/            # blockchain.py, vc.py
│   ├── tests/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/                    # P3 — React + Vite (in progress)
│
├── docs/                        # Work plan, report, diagrams
│
├── docker-compose.yml           # Runs MongoDB, the local blockchain and the backend
├── .env.example                 # Docker Compose settings (MongoDB credentials)
├── .gitignore
└── README.md
```

<br>

## Getting started

### Option 1: Docker (recommended)

Requirements: [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/decentralized-diploma-verifier.git
cd decentralized-diploma-verifier

# 2. Settings
cp .env.example .env                    # MongoDB username and password
cp backend/.env.example backend/.env    # backend settings (fill in API_KEY)

# 3. Start everything
docker compose up -d --build

# 4. Deploy the contracts on the local blockchain
#    (needed after every restart: the local chain starts empty)
docker compose exec hardhat npx hardhat run scripts/deploy.js --network localhost
```

<div align="center">

| Service | URL | Description |
|---|---|---|
| `backend` | http://localhost:8000/docs | University backend (FastAPI) |
| `hardhat` | http://localhost:8545 | Local Ethereum blockchain |
| `mongo` | mongodb://localhost:27017 | Database |

</div>

Useful commands:

<div align="center">

| Command | What it does |
|---|---|
| `docker compose ps` | See what's running |
| `docker compose logs -f backend` | Follow the backend's logs |
| `docker compose down` | Stop everything (data is kept) |
| `docker compose down -v` | Stop and delete all data |

</div>


### Option 2: Run a part on its own

Each part can also run without Docker. See its own README for details:

- **Blockchain:** (Node.js 22, `npx hardhat test`)
- **Backend:** (Python 3.12, `uvicorn app.main:app --reload` from `backend/`)
- **Frontend:** `frontend/README.md` (coming soon)

<br>


## Diploma format (VC)

Example of a diploma before signing. It is then signed as a **JWT** (ES256K), and the `keccak256` hash of the signed JWT is anchored on-chain.

```json
{
  "@context": ["https://www.w3.org/2018/credentials/v1"],
  "type": ["VerifiableCredential", "DiplomaCredential"],
  "issuer": "did:ethr:sepolia:0xUNIVERSITY...",
  "issuanceDate": "2026-07-15T00:00:00Z",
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

<br>

## Smart contracts

| Function | Called by | Role |
|---|---|---|
| `addIssuer(address, name)` | Contract owner | Accredit a university |
| `removeIssuer(address)` | Contract owner | Remove a university |
| `isTrustedIssuer(address)` | Backend, Frontend | Is this university trusted? |
| `anchorDiploma(bytes32 hash)` | Backend | Record a diploma's proof |
| `revokeDiploma(bytes32 hash)` | Backend | Cancel a diploma |
| `verifyDiploma(bytes32 hash)` | Backend, Frontend | Returns exists · issuer · date · revoked |

**Deployed on Sepolia:**

| Contract | Address |
|---|---|
| IssuerRegistry | `0x...` *(to fill after deployment)* |
| DiplomaRegistry | `0x...` *(to fill after deployment)* |

<br>

## API endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/credentials` | Admin | Issue a diploma (validate, sign, anchor, save) |
| `GET` | `/credentials` | Admin | List issued diplomas |
| `GET` | `/credentials/{id}` | Public | Get one signed diploma |
| `POST` | `/credentials/{id}/revoke` | Admin | Revoke a diploma (database + on-chain) |
| `POST` | `/verify` | Public | *(optional)* Verify a diploma through the backend |

Full details (requests, responses, errors): [`docs/backend_docs.md`](docs/backend_docs.md).

<br>

## Roadmap

- [x] **Weeks 1–2:** research (SSI, DID, VC, Ethereum), architecture, freeze VC format / ABI / API
- [ ] **Weeks 3–5:** parallel development (contracts · backend · frontend, with mocks)
- [ ] **Weeks 6–7:** integration and end-to-end tests
- [ ] **Week 8:** security review, documentation, report and demo

**Bonus features**
- [ ] Selective disclosure (SD-JWT): share only some fields of the diploma
- [ ] Verification with the backend turned off (demo)

<br>

## Security notes

- Secrets live **only** in `.env` files (root, `backend/`, `blockchain/`), which are listed in `.gitignore` and must never be committed.
- No personal data is stored on-chain, only hashes.
- Only accredited universities can anchor diplomas, and only the issuing university can revoke them.
- The backend's admin endpoints are protected by an API key.
- This project runs on the **Sepolia testnet**. It is an academic prototype, not production-ready.

<br>

<div align="center">

Made for the Blockchain course (M356) · 2026

</div>