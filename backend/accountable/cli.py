"""Commands: `python -m accountable.cli serve|seed|empty`."""

import sys

import uvicorn

from accountable.core.db import connect, migrate, reset
from accountable.crm.seed import seed
from accountable.main import prepare_database


def main(command: str) -> None:
    if command == "serve":
        prepare_database()
        uvicorn.run("accountable.main:app", host="127.0.0.1", port=8000)
        return
    conn = connect()
    try:
        migrate(conn)
        reset(conn)
        if command == "seed":
            seed(conn)
        print(f"Database {'reset to sample data' if command == 'seed' else 'emptied'}.")
    finally:
        conn.close()


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "serve")
