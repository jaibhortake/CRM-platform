import sqlite3
from collections.abc import Generator
from contextlib import contextmanager
from pathlib import Path

from accountable.core.settings import db_path

MIGRATIONS = Path(__file__).parent / "migrations"


def connect() -> sqlite3.Connection:
    path = db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


@contextmanager
def transaction() -> Generator[sqlite3.Connection]:
    conn = connect()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def migrate(conn: sqlite3.Connection) -> None:
    """Apply any migration files not yet recorded, in name order."""
    conn.execute("CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)")
    applied = {row[0] for row in conn.execute("SELECT name FROM migrations")}
    for file in sorted(MIGRATIONS.glob("*.sql")):
        if file.name not in applied:
            conn.executescript(file.read_text())
            conn.execute("INSERT INTO migrations (name) VALUES (?)", (file.name,))
    conn.commit()


def reset(conn: sqlite3.Connection) -> None:
    for table in ("stage_history", "activities", "deals", "contacts", "organizations"):
        conn.execute(f"DELETE FROM {table}")
    conn.commit()
