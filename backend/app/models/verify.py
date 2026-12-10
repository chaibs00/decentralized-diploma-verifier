"""
Pydantic models for diploma verification (POST /verify).

VerifyRequest is the JWT sent by the verification page.
VerifyResponse holds the result of the 4 checks and the issuer's info.
"""

from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field


class VerifyRequest(BaseModel):
    """What the verification page sends."""

    # MOCK JWT: eyJhbGciOiJFUzI1NksifQ.eyJuYW1l
    jwt: str = Field(min_length=1, examples=["eyJhbGciOiJFUzI1NksifQ..."])


class VerifyChecks(BaseModel):
    """Result of each of the 4 checks."""

    signature: bool
    onChain: bool
    trustedIssuer: bool
    notRevoked: bool


class IssuerInfo(BaseModel):
    """The university that issued the diploma."""

    address: str
    name: Optional[str] = None


class VerifyResponse(BaseModel):
    """Answer of POST /verify."""

    result: Literal["valid", "invalid", "revoked"]
    checks: VerifyChecks
    issuer: Optional[IssuerInfo] = None
    issuedAt: Optional[datetime] = None