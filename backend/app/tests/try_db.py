"""
Quick manual check of the MongoDB functions (Phase 10).

Saves a test diploma, reads it back, lists, revokes it, checks that a
duplicate hash is refused, then deletes the test diploma.
Uses fake JWT/hash values: nothing is sent to the blockchain.

Run (from the project root, with docker compose running):
    docker compose exec backend python -m tests.try_db
"""

import secrets
from datetime import datetime, timezone

from app import db

now = datetime.now(timezone.utc)
record = {
    "name": "Test Student",
    "studentAddress": "0x8ba1f109551bD432803012645Ac136ddd64DBA72",
    "studentDid": "did:ethr:sepolia:0x8ba1f109551bD432803012645Ac136ddd64DBA72",
    "degree": "Engineering degree",
    "field": "Computer Engineering",
    "honors": "Good",
    "graduationYear": 2026,
    "jwt": "test.jwt.value",
    "hash": "0x" + secrets.token_hex(32),
    "txHash": "0x" + secrets.token_hex(32),
    "status": "valid",
    "issuedAt": now,
    "revokedAt": None,
    "revokeTxHash": None,
}

db.ping()
db.init_db()
print("Connected to MongoDB")

# 1. Save
saved = db.save_credential(record)
print("Saved, id        :", saved["id"])

# 2. Read back
print("Get by id        :", db.get_credential(saved["id"])["name"])
print("Find by hash     :", db.find_by_hash(record["hash"])["id"] == saved["id"])
print("Unknown id       :", db.get_credential("abc"))
print("Total diplomas   :", len(db.list_credentials()))

# 3. Duplicate hash → refused by the unique index
try:
    db.save_credential(record)
    print("Duplicate        : accepted (unexpected!)")
except db.DuplicateDiploma as e:
    print("Duplicate        : refused →", e)

# 4. Revoke
revoked = db.mark_revoked(saved["id"], datetime.now(timezone.utc), "0x" + secrets.token_hex(32))
print("Status after     :", revoked["status"])

# 5. Clean up: delete the test diploma
db.credentials.delete_one({"hash": record["hash"]})
print("Test diploma deleted")