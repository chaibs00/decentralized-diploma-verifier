# Backend documentation

University backend (P2) of the **Decentralized Diploma Verification System**.

# Role

The backend is the university's server. It:

- turns diploma data into a signed **W3C Verifiable Credential** (VC)
- records the VC's hash on **Ethereum** (`DiplomaRegistry` contract)
- stores the university's records in **MongoDB**
- handles **revocation** (database + on-chain)
- exposes a **REST API** for the frontend (admin page)

It is the only part of the system that holds the university's private key.

# Tech stack

| Tool | Purpose |
|---|---|
| Python + FastAPI | REST API |
| Pydantic | Validate diploma data |
| Web3.py (+ eth-account) | Connect to Ethereum, manage the university's key |
| PyJWT | Sign the VC as a JWT (ES256K) |
| MongoDB | Store university records |
| Docker / Docker Compose | Run the backend, MongoDB and the local blockchain |

<br>

# Project structure

```bash
backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI app, includes the routers
│   ├── config.py            # reads .env
│   ├── db.py                # MongoDB connection
│   ├── models/
│   │   ├── __init__.py
│   │   └── diploma.py       # Pydantic models (DiplomaCreate, DiplomaRecord)
│   ├── services/
│   │   ├── __init__.py
│   │   ├── blockchain.py    # Web3.py: anchor, revoke, verify
│   │   └── vc.py            # build + sign the VC (JWT)
│   └── routes/
│       ├── __init__.py
│       └── credentials.py   # /credentials endpoints
├── tests/
│   └── __init__.py
├── .dockerignore                   
├── .env.example
├── Dockerfile
├── README.md
└── requirements.txt
```

<br>

# Backend Design :

- **Writing** to the blockchain is done only by **your backend**, because writing needs the university's private key.
- **Reading** from the blockchain can be done by **anyone**, from the frontend or from the backend. Reading is free and needs no key.


## Actors : 

Your backend is **the university's server**. It's the only part with the university's **private key**, the "digital stamp" that signs diplomas.

<div align="center">

<img src="../assets/actors.png" width="40%" height="30%">

</div>


**1. University admin**

- This is a staff member at ENSA's administration office.
- They use the **admin page** (built by P3 frontend).
- They do three things , all go throught the **backend P2** :
    - **Issue** a diploma: fill in a form (Sara's name, degree, year...) and click "Issue"
    - **List** all the diplomas issued so far
    - **Revoke** a diploma, if there was a mistake or fraud

**2. Graduate**

- She uses the **wallet page** (built by P3) with her MetaMask account.
- She **downloads** her diploma from your backend, once.
- After that, she keeps it herself and shares it (as a QR code or a file). She doesn't need the backend anymore.

**3. Employer (the company)**

- They use the **verification page** (built by P3).
- They receive graduate diploma and check whether it's real.
- There are two ways to check:
    - **Way 1 (main):** the page reads the blockchain directly. Your backend isn't involved at all.
    - **Way 2 (optional):** the page asks your backend to check, through `/verify`.

    ### Why it optional ? 
    1. **Testing and debugging (main use for you).** You can check that the whole chain works (sign → hash → anchor → verify) from Postman or `/docs`, before P3's verification page exists.
    2. **Fallback for P3.** If in-browser verification (Way 1) isn't ready in time, the verification page can call `/verify` instead, so the demo still works.
    3. **Convenience for other systems.** A company's HR software, for example, could call one API instead of doing cryptography and blockchain reads itself. That's more of a real-world use than something you need for this project.

<br>

## Flow 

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
- The graduate's wallet asks for the diploma by its ID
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


<br>

## Contract interface

The backend uses two contracts. Their ABI files and addresses are in `blockchain/deployments/`.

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
| `addIssuer` | Transaction, owner only | `address issuer`, `string name` | — | Setup (P1), not the backend |
| `removeIssuer` | Transaction, owner only | `address issuer` | — | Setup (P1), not the backend |

**Events:** `IssuerAdded(issuer, name)`, `IssuerRemoved(issuer)`


<br>

## Data models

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

<br>

## API endpoints

- Base URL (local): `http://localhost:8000`
- Interactive docs: `http://localhost:8000/docs`

### Overview

| # | Method | Path | Flow | Access |
|---|---|---|---|---|
| 1 | `POST` | `/credentials` | Issue a diploma | Admin |
| 2 | `GET` | `/credentials` | List diplomas | Admin |
| 3 | `GET` | `/credentials/{id}` | Download a diploma | Public |
| 4 | `POST` | `/credentials/{id}/revoke` | Revoke a diploma | Admin |
| 5 | `POST` | `/verify` | Verify a diploma (optional) | Public |
| — | `GET` | `/health` | Check that the server is running | Public |

**Admin** endpoints need the header `X-API-Key: <key>`. Without it, or with a wrong key, they return `401`.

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
| `401` | Missing or wrong API key |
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

An invalid diploma is **not** an error: the endpoint still returns `200`, with `"result": "invalid"`.

**Errors:**

| Code | When |
|---|---|
| `422` | No `jwt` in the body |
| `503` | The blockchain is unreachable |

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
| `401` | Unauthorized | Missing or wrong API key | `"Invalid API key"` |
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

### Step 7: Security
Security answers two questions:
- What must stay secret? (keys, passwords)
- Who is allowed to do what? (which endpoints are protected)


- All secrets are stored in `backend/.env`, which is **never committed** (`.gitignore`) and **never copied into the Docker image** (`.dockerignore`). `.env.example` lists the variables with empty values.

<br>

| Variable | Content | Risk if leaked |
|---|---|---|
| `UNIVERSITY_PRIVATE_KEY` | The university's Ethereum private key | Fake diplomas issued in the university's name |
| `API_KEY` | Key for the admin endpoints | Anyone could issue or revoke diplomas |
| `RPC_URL` | Blockchain node URL (Alchemy/Infura) | Quota abuse |
| `MONGO_URL` | Database connection | Data read or deleted |

- The private key is only used inside `services/` to sign VCs and transactions. It is never returned by the API or written to logs.

### Access control

| Endpoint | Access |
|---|---|
| `POST /credentials` | Admin (`X-API-Key`) |
| `GET /credentials` | Admin (`X-API-Key`) |
| `POST /credentials/{id}/revoke` | Admin (`X-API-Key`) |
| `GET /credentials/{id}` | Public |
| `POST /verify` | Public |
| `GET /health` | Public |

### Other protections

- **Privacy:** only the diploma's hash is stored on-chain, never personal data.
- **Validation:** every input is validated with Pydantic.
- **CORS:** only the frontend's origin is allowed.
- **Key compromise:** the contract owner can call `removeIssuer` to stop trusting the university's address.

### Known limits (demo scope)

- The API key is sent by the admin page, so it is visible in the browser. A production system would use real authentication (login + session tokens).
- Diploma IDs are MongoDB ObjectIds, which are partly predictable. A production system would use random IDs (UUID) for public downloads.

<br>

<br>


## Data models 

- Data models: define the shapes of the data in Python (Pydantic)
- Which models do we need?

| Model             | What it is                        | Used by                         |
| ----------------- | --------------------------------- | ------------------------------- |
| `DiplomaCreate`   | What the admin sends              | `POST /credentials` (input)     |
| `DiplomaResponse` | The full answer after issuing     | `POST /credentials` (output)    |
| `DiplomaSummary`  | One line of the admin list        | `GET /credentials`              |
| `DiplomaDownload` | The signed diploma for the wallet | `GET /credentials/{id}`         |
| `RevokeResponse`  | The answer after revoking         | `POST /credentials/{id}/revoke` |
| `VerifyRequest`   | The JWT to check                  | `POST /verify` (input)          |
| `VerifyResponse`  | The result of the 4 checks        | `POST /verify` (output)         |

```bash
app/models/
├── __init__.py
├── diploma.py     ← diploma models
└── verify.py      ← verify models
```

Value	Where it comes from
Diploma data (name, degree...)	The admin's request (the form)
ID, JWT, hash, tx hash, dates	Produced by the backend, then stored in MongoDB
Fake data for now	A mock file we'll write in step 2 (the routes)
Keys, URLs, settings	.env


<br>

## ENV secrets :

UNIVERSITY_PRIVATE_KEY stays empty until the University identity phase.
RPC_URL and MONGO_URL use localhost for now. In the Docker Compose phase they'll change to hardhat and mongo.

```bash
# Blockchain
NETWORK=
RPC_URL=
UNIVERSITY_PRIVATE_KEY=

# Database
MONGO_URL=
MONGO_DB=

# API
API_KEY=
FRONTEND_ORIGIN=
```

<br>

## Routes :


File	What it does
2.1	app/mock_data.py	A fake in-memory "database" with Sara's diploma
2.2	app/security.py	Checks the X-API-Key header for admin routes
2.3	app/routes/credentials.py	The 4 /credentials routes
2.4	app/routes/verify.py	The /verify route
2.5	app/main.py	Plugs in the routers and CORS


## How to run (local)

```bash
cd backend
cp .env.example .env      # then fill in API_KEY
pip install -r requirements.txt
uvicorn app.main:app --reload
```

- API docs: http://localhost:8000/docs
- Admin endpoints: click **Authorize** and enter the `API_KEY` from `.env`
- Phase 4: the API returns **mock data**, which resets on every restart

<br>

## How to run (docker)

- Run from project root !!!

```bash

# Build the image 
docker build -t diploma-backend ./backend

# Run container
docker run --rm --name diploma-api -p 8000:8000 --env-file backend/.env diploma-backend
```


<br>


# Global docker-compose.yaml 

In the end it will have 3 services, plus 1 later from P3:

Service	Added in	What it runs
mongo	Step 5.2 (now)	The database
hardhat	Step 5.3	Your friend's local blockchain
backend	Step 5.4	Your FastAPI app (from your Dockerfile)
frontend	Later, by P3	The React app

```bash
docker compose up -d
docker compose ps
docker exec -it diploma-mongo mongosh
docker compose down -v
```

