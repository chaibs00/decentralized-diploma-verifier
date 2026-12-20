"""
Pydantic models for diplomas.

DiplomaCreate is the input sent by the admin page (with validation rules).
DiplomaResponse, DiplomaSummary, DiplomaDownload and RevokeResponse are
the outputs returned by the /credentials endpoints.
"""

from datetime import date, datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator
from web3 import Web3

# An Ethereum address: "0x" followed by 40 hexadecimal characters
ETH_ADDRESS_PATTERN = r"^0x[a-fA-F0-9]{40}$"

# A diploma can only be in one of these two states
Status = Literal["valid", "revoked"]


# ---------- Input ----------

class DiplomaCreate(BaseModel):
    """What the admin page sends to issue a diploma."""

    name: str = Field(min_length=2, max_length=100, examples=["Sara Alami"])
    studentAddress: str = Field(
        pattern=ETH_ADDRESS_PATTERN,
        examples=["0x8ba1f109551bD432803012645Ac136ddd64DBA72"],
    )
    degree: str = Field(min_length=2, max_length=100, examples=["Engineering degree"])
    field: str = Field(min_length=2, max_length=100, examples=["Computer Engineering"])
    honors: Optional[str] = Field(default=None, max_length=50, examples=["Good"])
    graduationYear: int = Field(examples=[2026])

    @field_validator("graduationYear")
    @classmethod
    def check_year(cls, year: int) -> int:
        max_year = date.today().year + 1
        if not 2000 <= year <= max_year:
            raise ValueError(f"must be between 2000 and {max_year}")
        return year

    @field_validator("studentAddress")
    @classmethod
    def checksum_address(cls, address: str) -> str:
        # Always store the address in the same format (checksum), whatever the case typed
        return Web3.to_checksum_address(address)


# ---------- Outputs ----------

class DiplomaResponse(BaseModel):
    """Answer of POST /credentials (issue)."""

    id: str
    name: str
    degree: str
    graduationYear: int
    status: Status
    jwt: str
    hash: str
    txHash: str
    issuedAt: datetime


class DiplomaSummary(BaseModel):
    """One line of the list returned by GET /credentials."""

    id: str
    name: str
    degree: str
    graduationYear: int
    status: Status
    issuedAt: datetime


class DiplomaDownload(BaseModel):
    """Answer of GET /credentials/{id} (download)."""

    id: str
    jwt: str
    status: Status


class RevokeResponse(BaseModel):
    """Answer of POST /credentials/{id}/revoke."""

    id: str
    status: Status
    revokedAt: datetime
    revokeTxHash: str