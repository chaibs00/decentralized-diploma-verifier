# Backend documentation

University backend, built by P2 (backend), of the **Decentralized Diploma Verification System**.

> **Status:** the backend is complete and runs on **Sepolia** (local Hardhat is still available as a fallback). The examples below match the real responses.

# Role

> What the backend does in the system, in one list.

The backend is the university's server. It:

- turns diploma data into a signed **W3C Verifiable Credential** (VC)
- records the VC's hash on **Ethereum** (`DiplomaRegistry` contract)
- stores the university's records in **MongoDB**
- handles **revocation** (database + on-chain)
- exposes a **REST API** for the frontend (university page, graduate page)
- lets the university sign in with its **API key** or its **MetaMask wallet**

It is the only part of the system that holds the university's private key.

# Tech stack

> The tools the backend is built with. You don't need them on the frontend; it's just for context.

| Tool | Purpose |
|---|---|
| Python + FastAPI | REST API |
| Pydantic | Validate diploma data |
| Web3.py (+ eth-account) | Connect to Ethereum, manage the university's key |
| eth-keys | Sign the VC as a JWT (ES256K) |
| MongoDB | Store university records |
| Docker / Docker Compose | Run the backend, MongoDB, the frontend and (optionally) the local blockchain |
| Alchemy | Sepolia node (RPC) |

<br>

# Project structure

> How the backend code is organized. Only useful if you open the backend repo.

```bash
backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI app, includes the routers
│   ├── config.py            # reads .env
│   ├── db.py                # MongoDB connection and indexes
│   ├── errors.py            # turns our errors into HTTP responses
│   ├── security.py          # admin access: API key or wallet session
│   ├── models/
│   │   ├── __init__.py
│   │   ├── diploma.py       # Pydantic models (DiplomaCreate, DiplomaSummary...)
│   │   └── verify.py        # Pydantic models for /verify
│   ├── services/
│   │   ├── __init__.py
│   │   ├── auth.py          # wallet sign-in: nonce, signature check, sessions
│   │   ├── blockchain.py    # Web3.py: anchor, revoke, verify
│   │   ├── diplomas.py      # issue / list / revoke flows
│   │   ├── identity.py      # university address and DID
│   │   ├── vc.py            # build + sign the VC (JWT)
│   │   └── verification.py  # the 4 checks of /verify
│   └── routes/
│       ├── __init__.py
│       ├── auth.py          # /auth endpoints (wallet sign-in)
│       ├── blockchain.py    # /blockchain endpoints (connection status)
│       ├── credentials.py   # /credentials endpoints
│       ├── holders.py       # /holders endpoints (graduate's diplomas)
│       ├── issuer.py        # /issuer endpoint (university card)
│       └── verify.py        # /verify endpoint
├── .dockerignore
├── .env.example
├── Dockerfile
├── README.md
└── requirements.txt
```

<br>

# Backend Design :

> The main rule of the system: who can write to the blockchain and who can only read it.

- **Writing** to the blockchain is done only by **your backend**, because writing needs the university's private key.
- **Reading** from the blockchain can be done by **anyone**, from the frontend or from the backend. Reading is free and needs no key.


## Actors : 

> The three people who use the system, which page each one uses, and what they do.

Your backend is **the university's server**. It's the only part with the university's **private key**, the "digital stamp" that signs diplomas.

<div align="center">

<img src="../assets/actors.png" width="40%" height="30%">

</div>


**1. University admin**

- This is a staff member at ENSA's administration office.
- They use the **admin page** (built by P3, frontend).
- They sign in with the **university's MetaMask wallet** (or the API key).
- They do three things , all go throught the **backend (P2)** :
    - **Issue** a diploma: fill in a form (Sara's name, degree, year...) and click "Issue"
    - **List** all the diplomas issued so far
    - **Revoke** a diploma, if there was a mistake or fraud

**2. Graduate**

- She uses the **wallet page** (built by P3, frontend) with her MetaMask account.
- She **downloads** her diploma from your backend, once.
- After that, she keeps it herself and shares it (as a QR code or a file). She doesn't need the backend anymore.

**3. Employer (the company)**

- They use the **verification page** (built by P3, frontend).
- They receive graduate diploma and check whether it's real.
- There are two ways to check:
    - **Way 1 (main):** the page reads the blockchain directly. Your backend isn't involved at all.
    - **Way 2 (optional):** the page asks your backend to check, through `/verify`.

    ### Why it optional ? 
    1. **Testing and debugging (main use for you).** You can check that the whole chain works (sign → hash → anchor → verify) from Postman or `/docs`, before the verification page from P3 (frontend) exists.
    2. **Fallback for P3 (frontend).** If in-browser verification (Way 1) isn't ready in time, the verification page can call `/verify` instead, so the demo still works.
    3. **Convenience for other systems.** A company's HR software, for example, could call one API instead of doing cryptography and blockchain reads itself. That's more of a real-world use than something you need for this project.

<br>

## Flow 

> Step by step, what happens for each action, and which endpoint the frontend calls for it.

Your backend has 4 flows:
1. **Issue** a diploma (admin)
2. **Download** a diploma (graduate)
3. **Revoke** a diploma (admin)
4. **Verify** a diploma (employer, optional)

### Flow 1: Issue a diploma


<div align="center">

<img src="../assets/flow1.png" width="80%">

</div>

- Endpoint: `POST /credentials` (admin only)
- The admin enters the student's data and wallet address
- The backend checks the data, builds the diploma (VC) and signs it with the university key, which gives a JWT
- The JWT is turned into a short fingerprint (hash)
- Only the hash goes on the blockchain, never personal data
- MongoDB saves the record only after the blockchain step succeeds


### Flow 2: Download a diploma

<div align="center">

<img src="../assets/flow2.png" width="80%">

</div>

- Endpoint: `GET /credentials/{id}` (public)
- The graduate connects MetaMask; the wallet page finds her diplomas with `GET /holders/<her address>/credentials`
- The wallet then asks for the diploma by its ID
- The backend finds it in MongoDB and returns the signed JWT (`404` if not found)
- The wallet keeps it in the browser
- No blockchain here; after this, the graduate no longer needs the backend

### Flow 3: Revoke a diploma

<div align="center">

<img src="../assets/flow3.png" width="80%">

</div>

- Endpoint: `POST /credentials/{id}/revoke` (admin only)
- The admin clicks "Revoke" on a diploma (for example, wrong degree)
- Not found → `404`; already revoked → `400`
- The backend calls `revokeDiploma(hash)` with the university key
- MongoDB is updated to revoked, with the date and transaction hash
- The graduate still has the JWT, but every check now says "Revoked"

### Flow 4: Verify a diploma (optional)

<div align="center">

<img src="../assets/flow4.png" width="80%">

</div>

- Endpoint: `POST /verify` (public, optional)
- The employer sends the graduate's JWT
- Signature check: proves the diploma came from the university and wasn't edited
- Blockchain checks: the hash exists, the issuer is trusted, the diploma isn't revoked
- Result: `valid` (all pass), `revoked` (only revocation fails), `invalid` (anything else)
- Mainly used for testing and as a fallback; the main verification (Way 1) is done by the frontend directly on the blockchain, without the backend

**Way 1 steps (frontend):**
1. Get the JWT (file or QR code)
2. Check the signature (see note below)
3. Compute the hash: `ethers.keccak256(ethers.toUtf8Bytes(jwt))`
4. `DiplomaRegistry.verifyDiploma(hash)` → `exists`, `issuer`, `issuedAt`, `revoked`
5. `IssuerRegistry.isTrustedIssuer(issuer)` and `getIssuerName(issuer)`
6. `valid` if all pass, `revoked` if only `revoked` is true, `invalid` otherwise

> **Done in the frontend** (`src/lib/verifyLocal.ts`, with ethers): the signer's address is recovered from the JWT signature (ES256K over SHA-256 of `header.payload`) and compared with the address in the `iss` DID. No DID registry is needed. If Sepolia can't be reached, the frontend falls back to `POST /verify`.


<br>

## Contract interface

> The smart contract functions the system uses. The frontend calls the **read** functions directly for Way 1 verification.

The backend uses two contracts. Their ABI files and addresses are in `blockchain/deployments/` (from P1, blockchain). The frontend needs the same files for Way 1 verification.

**Network:**

| Environment | Network | chainId | RPC |
|---|---|---|---|
| Local dev (fallback) | Hardhat | `31337` | `http://localhost:8545` |
| Demo (default) | Sepolia | `11155111` | Alchemy (backend), public node (frontend) |

- Contracts on Sepolia: `blockchain/deployments/sepolia.json`, explorer: https://sepolia.etherscan.io
- To switch back to Hardhat: `NETWORK=localhost`, the Hardhat key, and `docker compose --profile local up -d`

### `DiplomaRegistry`

| Function | Type | Parameters | Returns | Used in |
|---|---|---|---|---|
| `anchorDiploma` | Transaction (costs gas) | `bytes32 hash` | — | Flow 1: Issue |
| `revokeDiploma` | Transaction (costs gas) | `bytes32 hash` | — | Flow 3: Revoke |
| `verifyDiploma` | Read (free) | `bytes32 hash` | `exists`, `issuer`, `issuedAt`, `revoked` | Flow 4: Verify |

**Errors (reverts):**

| Function | Error message | When |
|---|---|---|
| `anchorDiploma` | `Not a trusted issuer` | The university's address isn't registered |
| `anchorDiploma` | `Already anchored` | This hash is already on-chain |
| `revokeDiploma` | `Diploma not found` | The hash was never anchored |
| `revokeDiploma` | `Only the issuer can revoke` | Another address tries to revoke |
| `revokeDiploma` | `Already revoked` | The diploma is already revoked |

**Events:** `DiplomaAnchored(hash, issuer, issuedAt)`, `DiplomaRevoked(hash, issuer)`

### `IssuerRegistry`

| Function | Type | Parameters | Returns | Used in |
|---|---|---|---|---|
| `isTrustedIssuer` | Read (free) | `address issuer` | `bool` | Flow 4: Verify |
| `getIssuerName` | Read (free) | `address issuer` | `string` | Flow 4: show the university's name |
| `addIssuer` | Transaction, owner only | `address issuer`, `string name` | — | Setup by P1 (blockchain), not the backend |
| `removeIssuer` | Transaction, owner only | `address issuer` | — | Setup by P1 (blockchain), not the backend |

**Events:** `IssuerAdded(issuer, name)`, `IssuerRemoved(issuer)`


<br>

## Data models

> The shape of the diploma at each step, from the admin's form to the hash on the blockchain. Use these exact field names.

The same diploma goes through **4 formats** in the system. Each one is built from the previous:

<div align="center">

<img src="../assets/diplomat.png" width="80%">

</div>

<br>


| # | Format | What it is | Analogy | Who uses it |
|---|---|---|---|---|
| 1 | **Form data** | The raw data typed by the admin | The draft | Admin page → backend |
| 2 | **VC** | The data placed inside the standard W3C diploma template | The printed diploma | Backend |
| 3 | **JWT** | The VC signed with the university's private key | The diploma with the official stamp | MongoDB + graduate's wallet |
| 4 | **Hash** | `keccak256(JWT)`, a short fingerprint of the JWT | A fingerprint | Blockchain |

Only the **hash** goes on the blockchain: it identifies the diploma without exposing any personal data.

All field names are written in **camelCase** and are **the same everywhere** (frontend, API, VC, MongoDB).

<br>

### 1. Form data — `DiplomaCreate`

What the admin page sends to the backend when issuing a diploma. The backend checks every field (with Pydantic) before doing anything else. If a field is missing or wrong, it returns `422`.

| Field | Type | Required | Rule | Example |
|---|---|---|---|---|
| `name` | string | ✅ | 2–100 characters | `"Sara Alami"` |
| `studentAddress` | string | ✅ | Ethereum address (`0x` + 40 hex) | `"0xA1b2...C3d4"` |
| `degree` | string | ✅ | | `"Engineering degree"` |
| `field` | string | ✅ | | `"Computer Engineering"` |
| `honors` | string | ❌ | | `"Good"` |
| `graduationYear` | integer | ✅ | 2000 to next year | `2026` |

- `studentAddress` is the graduate's MetaMask address. 
- The backend uses it to build the graduate's DID: `did:ethr:sepolia:<studentAddress>`.

<br>

### 2. VC — Verifiable Credential

The backend places the form data inside the **standard W3C template**, adding who issued the diploma (the university's DID), who received it (the graduate's DID) and the date. Because it is a standard, any system can read it.

```json
{
  "@context": ["https://www.w3.org/2018/credentials/v1"],
  "type": ["VerifiableCredential", "DiplomaCredential"],
  "issuer": "did:ethr:sepolia:0xENSA...",
  "issuanceDate": "2026-12-09T10:00:00Z",
  "credentialSubject": {
    "id": "did:ethr:sepolia:0xA1b2...C3d4",
    "name": "Sara Alami",
    "degree": "Engineering degree",
    "field": "Computer Engineering",
    "honors": "Good",
    "graduationYear": 2026
  }
}
```

| Field | Meaning |
|---|---|
| `@context` | Tells readers which standard is used (W3C VC v1) |
| `type` | The kind of credential: here, a diploma |
| `issuer` | The university's DID (who issued it) |
| `issuanceDate` | When it was issued |
| `credentialSubject` | The graduate (`id` = their DID) and the diploma data |

> We use the **v1** format because the `did-jwt-vc` library (used by the frontend to verify) expects v1.

<br>

### 3. JWT — the signed diploma

The backend signs the VC with the university's **private key** (algorithm `ES256K`, the same curve as Ethereum). The result is one long string:

```bash
eyJhb.......
```

- If anyone changes even one letter of the diploma, the signature becomes invalid.
- This is what the graduate keeps in their wallet and shares with employers.
- It is also stored in MongoDB by the university.

<br>

### 4. Hash — the fingerprint

The backend computes `keccak256(JWT)`, a short fixed-size code:

```
0x7f3a...c91e
```

- It is what the backend sends to `anchorDiploma(hash)` on the blockchain.
- Two different diplomas never give the same hash, and changing one letter changes the hash completely.
- Nobody can read the graduate's name from it, so personal data stays private.

> Everyone (backend, frontend, blockchain) must compute the hash **the same way**: `keccak256` of the JWT string as UTF-8 text.

```js
// Frontend (ethers v6)
const hash = ethers.keccak256(ethers.toUtf8Bytes(jwt));
```

```python
# Backend (web3.py)
hash = Web3.keccak(text=jwt)
```

<br>

## Database (MongoDB)

Database `diplomas`, collection `credentials`: one document per issued diploma.
It stores the form data, the signed JWT and the hash together, plus the status and the transaction hashes.

| Field | Type | Description |
|---|---|---|
| `_id` | ObjectId | Diploma ID (returned as `id` by the API) |
| `name`, `degree`, `field`, `honors`, `graduationYear` | | Diploma data |
| `studentAddress` | string | Graduate's wallet address |
| `studentDid` | string | `did:ethr:sepolia:<studentAddress>` |
| `jwt` | string | The signed diploma |
| `hash` | string | `keccak256(jwt)`, as `0x...` |
| `txHash` | string | Transaction that anchored the hash |
| `status` | string | `"valid"` or `"revoked"` |
| `issuedAt` | datetime | Issue date (UTC) |
| `revokedAt` | datetime / null | Revocation date |
| `revokeTxHash` | string / null | Transaction that revoked the diploma |

**Indexes:**

| Field | Type | Why |
|---|---|---|
| `hash` | unique | Never two diplomas with the same hash |
| `issuedAt` | descending | Fast list, newest first |
| `studentAddress` | normal | Fast search of a graduate's diplomas |

> `studentAddress` is always saved in **checksum format** (mixed case). MetaMask gives addresses in lowercase, so the backend converts every address to this one format before saving or searching.

<br>

## API endpoints

> Every backend URL the frontend can call, with example requests and responses. Use these examples as mock data until the backend is ready.

- Base URL (local): `http://localhost:8000`
- Interactive docs: `http://localhost:8000/docs`
- Frontend origin allowed by CORS: `http://localhost:5173` (tell P2 (backend) if you use another port)
- Dates are ISO 8601 UTC (`2026-12-09T10:00:00Z`)

### Overview

| # | Method | Path | Flow | Access |
|---|---|---|---|---|
| 1 | `POST` | `/credentials` | Issue a diploma | Admin |
| 2 | `GET` | `/credentials` | List diplomas | Admin |
| 3b | `GET` | `/holders/{address}/credentials` | A graduate's diplomas (wallet page) | Public |
| 3 | `GET` | `/credentials/{id}` | Download a diploma | Public |
| 4 | `POST` | `/credentials/{id}/revoke` | Revoke a diploma | Admin |
| 5 | `POST` | `/verify` | Verify a diploma (optional) | Public |
| 6 | `GET` | `/auth/nonce?address=0x...` | Get a message to sign (wallet sign-in) | Public |
| 7 | `POST` | `/auth/login` | Sign in with the signed message | Public |
| 8 | `GET` | `/issuer` | The signed-in university (name, DID, trusted, network) | Admin |
| — | `GET` | `/blockchain/status` | Network, chain ID and contract status | Public |
| — | `GET` | `/health` | Check that the server is running | Public |

**Admin** endpoints accept **one of two** headers. Without one, or with a wrong one, they return `401`:
- `X-API-Key: <key>` (ask P2 (backend) for the dev key)
- `Authorization: Bearer <token>`, with the token from a wallet sign-in (`/auth/login`)

<br>

### 1. `POST /credentials` — Issue a diploma

**Description:** creates a diploma: validates the data, builds and signs the VC, anchors its hash on the blockchain, and saves the record. (Flow 1)

**Access:** Admin

**Request body:** `DiplomaCreate`
```json
{
  "name": "Sara Alami",
  "studentAddress": "0xA1b2...C3d4",
  "degree": "Engineering degree",
  "field": "Computer Engineering",
  "honors": "Good",
  "graduationYear": 2026
}
```

**Response:** `201 Created`
```json
{
  "id": "65f1a...",
  "name": "Sara Alami",
  "degree": "Engineering degree",
  "graduationYear": 2026,
  "status": "valid",
  "jwt": "eyJhbGciOiJFUzI1NksifQ...",
  "hash": "0x7f3a...c91e",
  "txHash": "0x9b2e...44a1",
  "issuedAt": "2026-12-09T10:00:00Z"
}
```

**Errors:**

| Code | When |
|---|---|
| `401` | Not signed in (missing or wrong API key / token) |
| `422` | Invalid data (missing field, wrong address, wrong year...) |
| `409` | The hash is already anchored on-chain |
| `503` | The blockchain is unreachable |
| `500` | Server setup problem (for example, the university isn't registered as a trusted issuer) |

<br>

### 2. `GET /credentials` — List diplomas

**Description:** returns all the issued diplomas for the admin page's list. The JWT isn't included, to keep the list light.

**Access:** Admin

**Request:** nothing

**Response:** `200 OK`
```json
[
  {
    "id": "65f1a...",
    "name": "Sara Alami",
    "degree": "Engineering degree",
    "graduationYear": 2026,
    "status": "valid",
    "issuedAt": "2026-12-09T10:00:00Z"
  }
]
```

**Errors:**

| Code | When |
|---|---|
| `401` | Missing or wrong API key |

<br>

### 3b. `GET /holders/{address}/credentials` — A graduate's diplomas

**Description:** lists the diplomas of one graduate, newest first, so the wallet page can show them after she connects MetaMask. The JWT isn't included: the page downloads it with `GET /credentials/{id}` when she opens one.

**Access:** Public

**Path parameter:** `address`, the graduate's Ethereum address (any letter case: lowercase from MetaMask works)

**Response:** `200 OK` (empty list if none)
```json
[
  {
    "id": "65f1a...",
    "name": "Sara Alami",
    "degree": "Engineering degree",
    "graduationYear": 2026,
    "status": "valid",
    "issuedAt": "2026-12-09T10:00:00Z"
  }
]
```

**Errors:**

| Code | When |
|---|---|
| `422` | Invalid address |

<br>

### 3. `GET /credentials/{id}` — Download a diploma

**Description:** returns one signed diploma, so the graduate can store it in their wallet. (Flow 2)

**Access:** Public

**Path parameter:** `id`, the diploma's ID

**Response:** `200 OK`
```json
{
  "id": "65f1a...",
  "jwt": "eyJhbGciOiJFUzI1NksifQ...",
  "status": "valid"
}
```

A revoked diploma can still be downloaded, with `"status": "revoked"`.

**Errors:**

| Code | When |
|---|---|
| `404` | No diploma with this ID |

<br>

### 4. `POST /credentials/{id}/revoke` — Revoke a diploma

**Description:** revokes a diploma on the blockchain, then marks it as revoked in the database. (Flow 3)

**Access:** Admin

**Path parameter:** `id`, the diploma's ID

**Request body:** none

**Response:** `200 OK`
```json
{
  "id": "65f1a...",
  "status": "revoked",
  "revokedAt": "2026-12-10T09:00:00Z",
  "revokeTxHash": "0x3d8c...7b20"
}
```

**Errors:**

| Code | When |
|---|---|
| `401` | Missing or wrong API key |
| `404` | No diploma with this ID |
| `400` | The diploma is already revoked |
| `503` | The blockchain is unreachable |
| `500` | Server setup problem (for example, the backend isn't the original issuer) |

<br>

### 5. `POST /verify` — Verify a diploma (optional)

**Description:** runs the 4 checks on a diploma: signature, hash on-chain, trusted issuer, not revoked. (Flow 4) Mainly used for testing and as a fallback; the frontend normally verifies directly on the blockchain.

**Access:** Public

**Request body:**
```json
{ "jwt": "eyJhbGciOiJFUzI1NksifQ..." }
```

**Response:** `200 OK`
```json
{
  "result": "valid",
  "checks": {
    "signature": true,
    "onChain": true,
    "trustedIssuer": true,
    "notRevoked": true
  },
  "issuer": { "address": "0xENSA...", "name": "ENSA" },
  "issuedAt": "2026-12-09T10:00:00Z"
}
```

`result` is:
- `valid`: all checks pass
- `revoked`: only `notRevoked` fails
- `invalid`: anything else (for example, an edited or fake diploma)

An invalid diploma is **not** an error: the endpoint still returns `200`, with `"result": "invalid"`. If the hash isn't on-chain, `issuer` and `issuedAt` are `null`.

**Errors:**

| Code | When |
|---|---|
| `422` | No `jwt` in the body |
| `503` | The blockchain is unreachable |

<br>

### 6. `GET /auth/nonce` — Message to sign (wallet sign-in)

**Description:** first step of the university's wallet sign-in. Returns a one-time message (with a random nonce) that the university signs in MetaMask. Signing is free: no transaction, no gas. The message is valid for 5 minutes and works only once.

**Access:** Public

**Query parameter:** `address`, the wallet's address

**Response:** `200 OK`
```json
{ "message": "DiplomaChain - University sign-in\n\n...\nAddress: 0x8F0d...\nNonce: 3f9a...\nIssued at: 2026-12-20 15:00:00 UTC" }
```

**Errors:**

| Code | When |
|---|---|
| `422` | Invalid address |

<br>

### 7. `POST /auth/login` — Sign in with a wallet

**Description:** checks the signed message: the signature must come from that address, the address must be this backend's university, and it must be a trusted issuer on-chain. Returns a session token (valid 8 hours, lost if the backend restarts).

**Access:** Public

**Request body:**
```json
{ "address": "0x8F0d...", "signature": "0x5c1e...1b" }
```

**Response:** `200 OK`
```json
{ "token": "q8Zr...", "address": "0x8F0d...", "expiresAt": "2026-12-20T23:00:00Z" }
```

The frontend then sends `Authorization: Bearer <token>` on the admin endpoints.

**Errors:**

| Code | When |
|---|---|
| `401` | No valid message for this address (expired or already used), or the signature doesn't match |
| `403` | The wallet isn't the university's recognised wallet |
| `422` | Invalid address or signature format |

<br>

### 8. `GET /issuer` — The signed-in university

**Description:** returns the university behind the API key or the wallet session, for the university card on the admin page.

**Access:** Admin

**Response:** `200 OK`
```json
{
  "name": "ENSA",
  "address": "0x8F0d...",
  "did": "did:ethr:sepolia:0x8F0d...",
  "trusted": true,
  "network": "Sepolia"
}
```

<br>

### `GET /health` — Health check

**Description:** checks that the server is running.

**Access:** Public

**Response:** `200 OK`
```json
{ "status": "ok" }
```


<br>

<br>

## Error format

> What the backend sends back when something fails, so the frontend can show the right message.

- When something goes wrong, the backend answers with an error instead of the normal result. An error has two parts:

- a status code (a number like 404), which tells the frontend what kind of problem it is
- a JSON body, which explains the problem in words

All errors use FastAPI's standard format:

```json
{ "detail": "Diploma not found" }
```

The frontend shows the `detail` message to the user.

### Status codes

| Code | Name | Meaning | Example `detail` |
|---|---|---|---|
| `400` | Bad Request | The action isn't possible in the current state | `"Diploma already revoked"` |
| `401` | Unauthorized | Not signed in (API key or wallet session) | `"Sign in with the API key or the university's wallet"` |
| `403` | Forbidden | The wallet isn't the university's | `"This wallet is not the university's recognised wallet"` |
| `404` | Not Found | The diploma doesn't exist | `"Diploma not found"` |
| `409` | Conflict | The diploma is already on the blockchain | `"Diploma already anchored"` |
| `422` | Unprocessable Entity | Invalid input data | *(list of fields, see below)* |
| `500` | Internal Server Error | Server setup problem | `"University is not a trusted issuer"` |
| `503` | Service Unavailable | The blockchain can't be reached | `"Blockchain unavailable"` |

### Validation errors (`422`)

For invalid data, `detail` is a **list**, with one entry per wrong field:

```json
{
  "detail": [
    {
      "loc": ["body", "graduationYear"],
      "msg": "Input should be greater than or equal to 2000",
      "type": "greater_than_equal"
    }
  ]
}
```

- `loc`: which field is wrong
- `msg`: what's wrong with it

### Blockchain errors

When a contract call fails, the backend turns the contract's error message into an HTTP error:

| Contract error | HTTP code | `detail` |
|---|---|---|
| `Already anchored` | `409` | `"Diploma already anchored"` |
| `Diploma not found` | `404` | `"Diploma not found on-chain"` |
| `Already revoked` | `400` | `"Diploma already revoked"` |
| `Not a trusted issuer` | `500` | `"University is not a trusted issuer"` |
| `Only the issuer can revoke` | `500` | `"Backend is not the original issuer"` |
| Node unreachable | `503` | `"Blockchain unavailable"` |



<br>

<br>

## Security

> How the backend protects its keys and which endpoints need the API key. For the frontend, the main point is the access control table.

Security answers two questions:
- What must stay secret? (keys, passwords)
- Who is allowed to do what? (which endpoints are protected)


- All secrets are stored in `backend/.env`, which is **never committed** (`.gitignore`) and **never copied into the Docker image** (`.dockerignore`). `.env.example` lists the variables with empty values.

<br>

| Variable | Content | Risk if leaked |
|---|---|---|
| `UNIVERSITY_PRIVATE_KEY` | The university's Ethereum private key | Fake diplomas issued in the university's name |
| `API_KEY` | Key for the admin endpoints (second sign-in way) | Anyone could issue or revoke diplomas |
| `RPC_URL` | Blockchain node URL (Alchemy/Infura) | Quota abuse |
| `MONGO_URL` | Database connection | Data read or deleted |

- The private key is only used inside `services/` to sign VCs and transactions. It is never returned by the API or written to logs.

### Access control

| Endpoint | Access |
|---|---|
| `POST /credentials` | Admin (API key or wallet session) |
| `GET /credentials` | Admin (API key or wallet session) |
| `POST /credentials/{id}/revoke` | Admin (API key or wallet session) |
| `GET /issuer` | Admin (API key or wallet session) |
| `GET /holders/{address}/credentials` | Public |
| `GET /auth/nonce`, `POST /auth/login` | Public |
| `GET /credentials/{id}` | Public |
| `POST /verify` | Public |
| `GET /health` | Public |

### Other protections

- **Privacy:** only the diploma's hash is stored on-chain, never personal data.
- **Validation:** every input is validated with Pydantic.
- **CORS:** only the frontend's origin is allowed.
- **Key compromise:** the contract owner can call `removeIssuer` to stop trusting the university's address.
- **Wallet sign-in:** each message has a random nonce, expires after 5 minutes and works once, so a captured signature can't be replayed.

### Known limits (demo scope)

- The API key is sent by the admin page, so it is visible in the browser. The wallet sign-in avoids this, but the API key is kept as a second way.
- Wallet sessions are kept in memory: a backend restart signs everyone out, and it only works with one backend process.
- `GET /holders/{address}/credentials` is public: anyone who knows a wallet address can see that it holds diplomas (not their content). A production system could ask the graduate to sign a message first.
- One university per backend: the backend signs with a single key, so the wallet sign-in only accepts that university's wallet.
- Diploma IDs are MongoDB ObjectIds, which are partly predictable. A production system would use random IDs (UUID) for public downloads.