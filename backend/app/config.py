"""
Application settings, read once from backend/.env.

Other files import them with:
    from app.config import settings
"""

import os
from pathlib import Path
from dotenv import load_dotenv

# backend/ folder (config.py is in backend/app/)
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

class Settings:
    # Blockchain
    NETWORK: str = os.getenv("NETWORK")
    RPC_URL: str = os.getenv("RPC_URL")
    UNIVERSITY_PRIVATE_KEY: str = os.getenv("UNIVERSITY_PRIVATE_KEY")

    # Database
    MONGO_URL: str = os.getenv("MONGO_URL")
    MONGO_DB: str = os.getenv("MONGO_DB")
    MONGO_USERNAME: str = os.getenv("MONGO_USERNAME")
    MONGO_PASSWORD: str = os.getenv("MONGO_PASSWORD")

    # Folder with the contracts' ABI and addresses (written by blockchain/scripts/deploy.js)
    DEPLOYMENTS_DIR: str = os.getenv(
        "DEPLOYMENTS_DIR", str(BASE_DIR.parent / "blockchain" / "deployments")
    )

    API_KEY: str = os.getenv("API_KEY")
    FRONTEND_ORIGIN: str = os.getenv("FRONTEND_ORIGIN")


    


settings = Settings()