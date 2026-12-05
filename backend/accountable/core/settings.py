import os
from pathlib import Path

DEFAULT_DB = Path(__file__).resolve().parents[2] / "data" / "accountable.db"


def db_path() -> Path:
    return Path(os.environ.get("ACCOUNTABLE_DB", DEFAULT_DB))
