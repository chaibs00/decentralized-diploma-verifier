"""
MongoDB access for the university's diploma records.

Database MONGO_DB, collection "credentials": one document per diploma
(diploma data, signed JWT, hash, transaction hashes, status).
Same functions as app/mock_data.py, so the routes can switch to it.

MongoDB's _id is returned as "id" (a string) to the rest of the app.
"""

from functools import wraps
from typing import Optional

from bson import ObjectId
from bson.errors import InvalidId
from pymongo import DESCENDING, MongoClient, ReturnDocument
from pymongo.errors import DuplicateKeyError, PyMongoError

from app.config import settings

# tz_aware=True: dates come back with their timezone (UTC), like the ones we save
client = MongoClient(settings.MONGO_URL, serverSelectionTimeoutMS=5000, tz_aware=True)
db = client[settings.MONGO_DB]
credentials = db["credentials"]


# ---------- Errors ----------

class DatabaseUnavailable(Exception):
    """MongoDB can't be reached (or refused the operation)."""


class DuplicateDiploma(Exception):
    """A diploma with this hash is already saved."""


def _handle_errors(function):
    """Turn PyMongo errors into our own exceptions, for every database function."""
    @wraps(function)
    def wrapper(*args, **kwargs):
        try:
            return function(*args, **kwargs)
        except DuplicateKeyError:
            raise DuplicateDiploma("A diploma with this hash already exists")
        except PyMongoError as e:
            raise DatabaseUnavailable(f"Database error: {e}")
    return wrapper


# ---------- Helpers ----------

def _to_record(document: dict) -> dict:
    """MongoDB document → app record: _id (ObjectId) becomes id (string)."""
    record = dict(document)
    record["id"] = str(record.pop("_id"))
    return record


def _object_id(credential_id: str) -> Optional[ObjectId]:
    """Text id → ObjectId, or None if it isn't a valid id."""
    try:
        return ObjectId(credential_id)
    except (InvalidId, TypeError):
        return None


# ---------- Setup ----------

@_handle_errors
def ping() -> None:
    """Check that MongoDB answers."""
    client.admin.command("ping")


@_handle_errors
def init_db() -> None:
    """Create the indexes (does nothing if they already exist)."""
    credentials.create_index("hash", unique=True)
    credentials.create_index([("issuedAt", DESCENDING)])
    credentials.create_index("studentAddress")


# ---------- Database functions ----------

@_handle_errors
def save_credential(record: dict) -> dict:
    """Save a new diploma record. Returns it with its new id."""
    document = dict(record)
    credentials.insert_one(document)  # adds _id to `document`
    return _to_record(document)


@_handle_errors
def list_credentials() -> list[dict]:
    """All diplomas, newest first."""
    return [_to_record(d) for d in credentials.find().sort("issuedAt", DESCENDING)]


@_handle_errors
def list_by_student(student_address: str) -> list[dict]:
    """Diplomas issued to one wallet address, newest first."""
    cursor = credentials.find({"studentAddress": student_address}).sort("issuedAt", DESCENDING)
    return [_to_record(d) for d in cursor]


@_handle_errors
def get_credential(credential_id: str) -> Optional[dict]:
    """One diploma by id, or None if not found (or invalid id)."""
    object_id = _object_id(credential_id)
    if object_id is None:
        return None
    document = credentials.find_one({"_id": object_id})
    return _to_record(document) if document else None


@_handle_errors
def find_by_hash(diploma_hash: str) -> Optional[dict]:
    """One diploma by its hash, or None."""
    document = credentials.find_one({"hash": diploma_hash})
    return _to_record(document) if document else None


@_handle_errors
def mark_revoked(credential_id: str, revoked_at, revoke_tx_hash: str) -> Optional[dict]:
    """Set status to revoked. Returns the updated record, or None if not found."""
    object_id = _object_id(credential_id)
    if object_id is None:
        return None
    document = credentials.find_one_and_update(
        {"_id": object_id},
        {"$set": {"status": "revoked", "revokedAt": revoked_at, "revokeTxHash": revoke_tx_hash}},
        return_document=ReturnDocument.AFTER,
    )
    return _to_record(document) if document else None