"""Pipeline health and forecast calibration (spec R15–R18)."""

import sqlite3
from datetime import date
from typing import Any

from accountable.crm.rules import OPEN_STAGES, PROBABILITY, expected_revenue

QUIET_DAYS = 14
STUCK_DAYS = 30
MIN_CLOSED = 5
VERDICT_MARGIN = 5  # percentage points before the forecast counts as off


def record_stage(conn: sqlite3.Connection, deal_id: int, stage: str, on: date) -> None:
    conn.execute(
        "INSERT INTO stage_history (deal_id, stage, entered_at) VALUES (?, ?, ?)",
        (deal_id, stage, on.isoformat()),
    )


def _days(since: str | None, today: date) -> int:
    return (today - date.fromisoformat(since[:10])).days if since else 0


def deal_flags(deal: dict[str, Any], today: date) -> list[dict[str, Any]]:
    """Why an open deal needs attention; closed deals never do."""
    if deal["stage"] not in OPEN_STAGES:
        return []
    flags = []
    if deal["close_date"] and deal["close_date"] < today.isoformat():
        flags.append({"kind": "Overdue", "days": _days(deal["close_date"], today)})
    quiet = _days(deal["last_activity"] or deal["created_at"], today)
    if quiet >= QUIET_DAYS:
        flags.append({"kind": "Quiet", "days": quiet})
    stuck = _days(deal["entered_stage"], today)
    if stuck >= STUCK_DAYS:
        flags.append({"kind": "Stuck", "days": stuck})
    return flags


DEALS_WITH_DATES = """
SELECT d.id, d.title, d.value, d.stage, d.close_date, d.created_at,
  o.name AS organization_name,
  (SELECT MAX(a.date) FROM activities a
     WHERE (a.deal_id = d.id OR (d.contact_id IS NOT NULL AND a.contact_id = d.contact_id))
       AND a.date <= :today) AS last_activity,
  (SELECT MAX(h.entered_at) FROM stage_history h
     WHERE h.deal_id = d.id AND h.stage = d.stage) AS entered_stage
FROM deals d LEFT JOIN organizations o ON o.id = d.organization_id"""


def flags_by_deal(conn: sqlite3.Connection, today: date) -> dict[int, list[dict[str, Any]]]:
    rows = conn.execute(DEALS_WITH_DATES, {"today": today.isoformat()})
    return {row["id"]: deal_flags(dict(row), today) for row in rows}


def _ranked(conn: sqlite3.Connection, today: date) -> list[dict[str, Any]]:
    flagged = []
    for row in conn.execute(DEALS_WITH_DATES, {"today": today.isoformat()}):
        deal = dict(row)
        deal["flags"] = deal_flags(deal, today)
        deal["expected_revenue"] = expected_revenue(deal["value"], deal["stage"])
        if deal["flags"]:
            flagged.append(deal)
    return sorted(flagged, key=lambda d: (-len(d["flags"]), -d["expected_revenue"], d["id"]))


def _calibration_row(stage: str, won: int, lost: int) -> dict[str, Any]:
    closed = won + lost
    row: dict[str, Any] = {"stage": stage, "assumed": PROBABILITY[stage], "closed": closed}
    if closed < MIN_CLOSED:
        return row | {"real": None, "gap": None, "suggested": None}
    real = round(100 * won / closed)
    return row | {
        "real": real,
        "gap": real - PROBABILITY[stage],
        "suggested": int(5 * round(real / 5)),
    }


def calibration(conn: sqlite3.Connection) -> list[dict[str, Any]]:
    """Real win rate of closed deals that passed through each open stage (R18)."""
    sql = """
    SELECT h.stage,
      COUNT(DISTINCT CASE WHEN d.stage = 'Won' THEN d.id END) AS won,
      COUNT(DISTINCT CASE WHEN d.stage = 'Lost' THEN d.id END) AS lost
    FROM stage_history h JOIN deals d ON d.id = h.deal_id
    WHERE d.stage IN ('Won', 'Lost') GROUP BY h.stage"""
    counts = {row["stage"]: (row["won"], row["lost"]) for row in conn.execute(sql)}
    return [_calibration_row(stage, *counts.get(stage, (0, 0))) for stage in OPEN_STAGES]


def verdict(rows: list[dict[str, Any]]) -> str:
    gaps = [row["gap"] for row in rows if row["gap"] is not None]
    if not gaps:
        return "Not enough data yet"
    average = sum(gaps) / len(gaps)
    if average > VERDICT_MARGIN:
        return "Too pessimistic: deals win more often than we assume"
    if average < -VERDICT_MARGIN:
        return "Too optimistic: deals win less often than we assume"
    return "About right"


def health_report(conn: sqlite3.Connection, today: date) -> dict[str, Any]:
    flagged = _ranked(conn, today)
    rows = calibration(conn)
    open_count = conn.execute(
        f"SELECT COUNT(*) FROM deals WHERE stage IN ({','.join('?' * len(OPEN_STAGES))})",
        OPEN_STAGES,
    ).fetchone()[0]
    return {
        "flagged": flagged,
        "open_deals": open_count,
        "value_at_risk": sum(d["value"] for d in flagged),
        "calibration": rows,
        "verdict": verdict(rows),
        "thresholds": {
            "quiet_days": QUIET_DAYS,
            "stuck_days": STUCK_DAYS,
            "min_closed": MIN_CLOSED,
        },
    }
