# Backend documentation

University backend (P2) of the **Decentralized Diploma Verification System**.

## Role

The backend is the university's server. It:

- turns diploma data into a signed **W3C Verifiable Credential** (VC)
- records the VC's hash on **Ethereum** (`DiplomaRegistry` contract)
- stores the university's records in **MongoDB**
- handles **revocation** (database + on-chain)
- exposes a **REST API** for the frontend (admin page)

It is the only part of the system that holds the university's private key.

## Tech stack

| Tool | Purpose |
|---|---|
| Python + FastAPI | REST API |
| Pydantic | Validate diploma data |
| Web3.py (+ eth-account) | Connect to Ethereum, manage the university's key |
| PyJWT | Sign the VC as a JWT (ES256K) |
| MongoDB | Store university records |
| Docker / Docker Compose | Run the backend, MongoDB and the local blockchain |

## Project structure

*(to do)*

## Environment variables

*(to do)*

## How to run

*(to do)*

## API endpoints

| Method | Endpoint | Role | Status |
|---|---|---|---|
| POST | `/credentials` | Issue a diploma (validate, sign, anchor, save) | ⏳ |
| GET | `/credentials` | List issued diplomas | ⏳ |
| GET | `/credentials/{id}` | Get one signed diploma | ⏳ |
| POST | `/credentials/{id}/revoke` | Revoke a diploma (database + on-chain) | ⏳ |
| POST | `/verify` | Verify a diploma (optional) | ⏳ |

## Progress

- [x] Phase 1: Git setup
- [ ] Phase 2: Project setup
- [ ] Phase 3: Docker Compose
- [ ] Phase 4: Connect to the blockchain
- [ ] Phase 5: University identity
- [ ] Phase 6: Build and sign the VC
- [ ] Phase 7: Anchor on Ethereum
- [ ] Phase 8: MongoDB
- [ ] Phase 9: API endpoints
- [ ] Phase 10: Revocation and verification
- [ ] Phase 11: Tests and docs
- [ ] Phase 12: Sepolia and merge