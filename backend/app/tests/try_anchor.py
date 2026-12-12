"""
Quick manual check of anchoring a diploma on the blockchain (Phase 9).

Signs Sara's diploma, hashes it, anchors the hash with anchorDiploma,
reads it back with verifyDiploma, then tries to anchor it a second time
(the contract must refuse with "Already anchored").

Needs: docker compose running, contracts deployed, and the university
registered as a trusted issuer (Phase 7).

Run (from the project root):
    docker compose exec backend python -m tests.try_anchor
"""

from app.models import DiplomaCreate
from app.services import blockchain, identity, vc
from app.services.blockchain import ContractRejected

university = identity.get_university_address()
balance_before = blockchain.w3.eth.get_balance(university)

# 1. Sign and hash
data = DiplomaCreate(
    name="Sara Alami",
    studentAddress="0x8ba1f109551bD432803012645Ac136ddd64DBA72",
    degree="Engineering degree",
    field="Computer Engineering",
    honors="Good",
    graduationYear=2026,
)
jwt, _ = vc.issue_vc(data)
diploma_hash = blockchain.compute_hash(jwt)
print("Hash          :", diploma_hash)

# 2. Before anchoring: unknown
print("Before        :", blockchain.verify_diploma(diploma_hash))

# 3. Anchor (first real transaction!)
tx_hash = blockchain.anchor_diploma(diploma_hash)
print("Tx hash       :", tx_hash)

# 4. After anchoring: known, issued by the university
record = blockchain.verify_diploma(diploma_hash)
print("After         :", record)
print("Issuer is us  :", record["issuer"] == university)

# 5. Anchor again: must be refused
try:
    blockchain.anchor_diploma(diploma_hash)
    print("Second anchor : accepted (unexpected!)")
except ContractRejected as e:
    print("Second anchor : refused →", e.reason)

# 6. Gas was paid
balance_after = blockchain.w3.eth.get_balance(university)
print("Gas paid (ETH):", blockchain.w3.from_wei(balance_before - balance_after, "ether"))