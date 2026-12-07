from datetime import date, timedelta
from pathlib import Path

from accountable.core.db import connect, migrate
from accountable.crm import health
from accountable.crm.rules import PROBABILITY

TODAY = date(2026, 12, 7)


def days_ago(n: int) -> str:
    return (TODAY - timedelta(days=n)).isoformat()


def deal(**overrides):
    base = {
        "stage": "Proposal",
        "close_date": None,
        "last_activity": days_ago(1),
        "created_at": days_ago(100),
        "entered_stage": days_ago(1),
    }
    return base | overrides


def kinds(flags):
    return {(f["kind"], f["days"]) for f in flags}


def test_quiet_from_14_days_not_13():
    assert health.deal_flags(deal(last_activity=days_ago(13)), TODAY) == []
    assert kinds(health.deal_flags(deal(last_activity=days_ago(14)), TODAY)) == {("Quiet", 14)}


def test_quiet_counts_from_creation_when_no_activity():
    assert kinds(health.deal_flags(deal(last_activity=None, created_at=days_ago(20)), TODAY)) == {
        ("Quiet", 20)
    }


def test_overdue_and_stuck():
    flags = health.deal_flags(deal(close_date=days_ago(3), entered_stage=days_ago(30)), TODAY)
    assert kinds(flags) == {("Overdue", 3), ("Stuck", 30)}
    assert (
        health.deal_flags(deal(close_date=TODAY.isoformat(), entered_stage=days_ago(29)), TODAY)
        == []
    )


def test_closed_deals_are_never_flagged():
    for stage in ("Won", "Lost"):
        assert (
            health.deal_flags(deal(stage=stage, close_date=days_ago(90), last_activity=None), TODAY)
            == []
        )


def test_calibration_rules():
    assert health._calibration_row("Lead", 2, 2)["real"] is None  # fewer than 5 closed
    row = health._calibration_row("Qualified", 3, 4)  # 43% real
    assert row == {
        "stage": "Qualified",
        "assumed": 20,
        "closed": 7,
        "real": 43,
        "gap": 23,
        "suggested": 45,
    }


def test_verdict():
    assert health.verdict([{"gap": None}]) == "Not enough data yet"
    assert health.verdict([{"gap": 10}, {"gap": 2}]).startswith("Too pessimistic")
    assert health.verdict([{"gap": -10}]).startswith("Too optimistic")
    assert health.verdict([{"gap": 3}, {"gap": -3}]) == "About right"


def test_history_recorded_on_create_and_move(client, org):
    created = client.post(
        "/api/deals", json={"title": "X", "value": 100, "organization_id": org["id"]}
    ).json()
    client.patch(f"/api/deals/{created['id']}", json={"stage": "Qualified"})
    conn = connect()
    stages = [
        r[0]
        for r in conn.execute(
            "SELECT stage FROM stage_history WHERE deal_id = ? ORDER BY id", (created["id"],)
        )
    ]
    conn.close()
    assert stages == ["Lead", "Qualified"]


def test_health_endpoint_ranks_and_calibrates(client, org):
    conn = connect()
    old = days_ago(400)
    for i, (stage, value) in enumerate([("Proposal", 1000), ("Qualified", 5000), ("Lead", 9000)]):
        conn.execute(
            "INSERT INTO deals (id, title, value, stage, close_date, organization_id, created_at)"
            " VALUES (?,?,?,?,?,?,?)",
            (100 + i, f"D{i}", value, stage, "2020-01-01" if i == 0 else None, org["id"], old),
        )
        health.record_stage(conn, 100 + i, stage, date(2020, 1, 1))
    for i in range(6):  # 4 won, 2 lost, all passed through Qualified
        final = "Won" if i < 4 else "Lost"
        conn.execute(
            "INSERT INTO deals (id, title, value, stage, organization_id) VALUES (?,?,?,?,?)",
            (200 + i, f"C{i}", 10, final, org["id"]),
        )
        for stage in ("Qualified", final):
            health.record_stage(conn, 200 + i, stage, date(2020, 1, 1))
    conn.commit()
    conn.close()
    report = client.get("/api/pipeline-health").json()
    titles = [d["title"] for d in report["flagged"]]
    assert titles[0] == "D0"  # three flags beats higher expected revenue
    assert titles[1:] == [
        "D1",
        "D2",
    ]  # same flag count: higher expected revenue first (5000*20% > 9000*5%)
    qualified = next(r for r in report["calibration"] if r["stage"] == "Qualified")
    assert (qualified["closed"], qualified["real"], qualified["suggested"]) == (6, 67, 65)
    assert report["calibration"][0]["real"] is None  # Lead: no closed deals passed through it
    assert report["value_at_risk"] == 15000
    assert PROBABILITY["Qualified"] == 20  # suggestions never change probabilities
    board = client.get("/api/pipeline").json()
    assert next(d for d in board if d["title"] == "D0")["flags"]


def test_migration_backfills_existing_deals(tmp_path, monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "old.db"))
    conn = connect()
    conn.execute("CREATE TABLE migrations (name TEXT PRIMARY KEY)")
    conn.executescript(Path("accountable/core/migrations/001_initial.sql").read_text())
    conn.execute("INSERT INTO migrations VALUES ('001_initial.sql')")
    conn.execute("INSERT INTO deals (title, value, stage) VALUES ('Old', 5, 'Proposal')")
    conn.commit()
    migrate(conn)
    rows = conn.execute("SELECT stage FROM stage_history").fetchall()
    conn.close()
    assert [r[0] for r in rows] == ["Proposal"]
