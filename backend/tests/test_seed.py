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


def test_sample_closed_deals_close_when_they_reach_their_final_stage(tmp_path, monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "c.db"))
    conn = connect()
    migrate(conn)
    seed(conn)
    rows = conn.execute(
        """SELECT d.close_date, d.created_at,
             (SELECT MAX(entered_at) FROM stage_history h WHERE h.deal_id = d.id) AS last_stage
           FROM deals d WHERE d.stage IN ('Won', 'Lost')"""
    ).fetchall()
    conn.close()
    assert rows
    for close_date, created_at, last_stage in rows:
        assert close_date == last_stage
        assert created_at[:10] <= close_date
