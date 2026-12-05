from accountable.core.db import connect, migrate, reset
from accountable.crm.seed import seed


def test_seed_and_empty(tmp_path, monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "s.db"))
    conn = connect()
    migrate(conn)
    seed(conn)
    counts = [
        conn.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
        for t in ("organizations", "contacts", "deals", "activities")
    ]
    assert counts == [8, 20, 30, 60]
    reset(conn)
    assert conn.execute("SELECT COUNT(*) FROM deals").fetchone()[0] == 0
    migrate(conn)  # re-running migrations is safe
    conn.close()


def test_first_start_seeds_once(tmp_path, monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "f.db"))
    from accountable.main import prepare_database

    prepare_database()
    prepare_database()
    conn = connect()
    assert conn.execute("SELECT COUNT(*) FROM organizations").fetchone()[0] == 8
    conn.close()
