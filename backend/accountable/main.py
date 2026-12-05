from fastapi import FastAPI

from accountable.core.db import connect, migrate
from accountable.crm.routes import router


def create_app() -> FastAPI:
    app = FastAPI(title="Accountable")
    app.include_router(router)

    @app.get("/api/health")
    def health():
        return {"ok": True}

    return app


def prepare_database(seed_if_new: bool = True) -> None:
    """Run migrations; on the very first start load sample data (spec R13)."""
    from accountable.crm.seed import seed

    conn = connect()
    try:
        first_start = not conn.execute(
            "SELECT 1 FROM sqlite_master WHERE name = 'migrations'"
        ).fetchone()
        migrate(conn)
        if first_start and seed_if_new:
            seed(conn)
    finally:
        conn.close()


app = create_app()
