"""
Verification of a diploma (Flow 4, optional Way 2).

Runs the 4 checks of the design:
1. signature     → the JWT was signed by the address in its issuer DID
2. onChain       → its hash is anchored, by that same issuer
3. trustedIssuer → that issuer is an accredited university
4. notRevoked    → the diploma was not revoked
Uses only the JWT and the blockchain: the database is not needed.
"""

from app.models import IssuerInfo, VerifyChecks, VerifyResponse
from app.services import blockchain, identity, vc


def _invalid() -> VerifyResponse:
    return VerifyResponse(
        result="invalid",
        checks=VerifyChecks(signature=False, onChain=False, trustedIssuer=False, notRevoked=False),
    )


def verify(jwt: str) -> VerifyResponse:
    # 0. Is it a well-formed JWT, with an issuer DID we understand?
    try:
        _, payload, _, _ = vc.decode_jwt(jwt)
    except vc.InvalidJWT:
        return _invalid()

    issuer_address = identity.address_from_did(payload.get("iss", ""))
    if issuer_address is None:
        return _invalid()

    # 1. Signature
    signature_ok = vc.verify_signature(jwt)

    # 2. On-chain: the hash exists AND was anchored by the same issuer as in the JWT
    record = blockchain.verify_diploma(blockchain.compute_hash(jwt))
    on_chain_ok = record["exists"] and record["issuer"] == issuer_address

    # 3. Trusted issuer
    trusted_ok = blockchain.is_trusted_issuer(issuer_address)

    # 4. Not revoked
    not_revoked_ok = not record["revoked"]

    # Final result
    others_ok = signature_ok and on_chain_ok and trusted_ok
    if others_ok and not_revoked_ok:
        result = "valid"
    elif others_ok:
        result = "revoked"
    else:
        result = "invalid"

    return VerifyResponse(
        result=result,
        checks=VerifyChecks(
            signature=signature_ok,
            onChain=on_chain_ok,
            trustedIssuer=trusted_ok,
            notRevoked=not_revoked_ok,
        ),
        issuer=IssuerInfo(
            address=issuer_address,
            name=blockchain.get_issuer_name(issuer_address) or None,
        ),
        issuedAt=record["issuedAt"],
    )