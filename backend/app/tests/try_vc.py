"""
Quick manual check of VC signing (Phase 8).

Builds and signs Sara's diploma, checks the signature, then changes
one field and checks that the signature is no longer valid.
Needs UNIVERSITY_PRIVATE_KEY in backend/.env.

Run (from the project root, with docker compose running):
    docker compose exec backend python -m tests.try_vc
"""

import json
from app.models import DiplomaCreate
from app.services import identity, vc

data = DiplomaCreate(
    name="Sara Alami",
    studentAddress="0x8ba1f109551bD432803012645Ac136ddd64DBA72",
    degree="Engineering degree",
    field="Computer Engineering",
    honors="Good",
    graduationYear=2026,
)

# 1. Sign
jwt, payload = vc.issue_vc(data)
print("JWT:\n", jwt, "\n")
print("Payload:\n", json.dumps(payload, indent=2), "\n")

# 2. Check the signature
print("University address :", identity.get_university_address())
print("Recovered signers  :", vc.recover_signers(jwt))
print("Signature valid    :", vc.verify_signature(jwt))

# 3. Change one field, keep the old signature → must be invalid
header_b64, payload_b64, signature_b64 = jwt.split(".")
fake = json.loads(vc._b64url_decode(payload_b64))
fake["vc"]["credentialSubject"]["honors"] = "Very good"
tampered = header_b64 + "." + vc._b64url_encode(vc._json_bytes(fake)) + "." + signature_b64
print("Tampered valid     :", vc.verify_signature(tampered))

# 4. Not a JWT at all
print("Garbage valid      :", vc.verify_signature("hello"))