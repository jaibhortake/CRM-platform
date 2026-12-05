"""Data access for CRM records. All SQL for the CRM lives here."""

import sqlite3
from dataclasses import dataclass
from datetime import date
from typing import Any

from accountable.crm.rules import OPEN_STAGES, PROBABILITY, STAGES, expected_revenue

PAGE_SIZE = 25

ORG_SELECT = """
SELECT o.*,
  (SELECT COUNT(*) FROM contacts c WHERE c.organization_id = o.id) AS contact_count,
  (SELECT COUNT(*) FROM deals d WHERE d.organization_id = o.id) AS deal_count
FROM organizations o"""
CONTACT_SELECT = """
SELECT c.*, o.name AS organization_name
FROM contacts c LEFT JOIN organizations o ON o.id = c.organization_id"""
DEAL_SELECT = """
SELECT d.*, o.name AS organization_name,
  CASE WHEN c.id IS NULL THEN NULL ELSE c.first_name || ' ' || c.last_name END AS contact_name
FROM deals d
LEFT JOIN organizations o ON o.id = d.organization_id
LEFT JOIN contacts c ON c.id = d.contact_id"""


@dataclass(frozen=True)
class ListSpec:
    select: str
    search: tuple[str, ...]
    sort: dict[str, str]
    default: str


LISTS = {
    "organizations": ListSpec(
        select=ORG_SELECT,
        search=("o.name", "o.industry"),
        sort={"name": "o.name", "industry": "o.industry", "created": "o.created_at"},
        default="name",
    ),
    "contacts": ListSpec(
        select=CONTACT_SELECT,
        search=("c.first_name", "c.last_name", "c.email", "o.name"),
        sort={
            "name": "c.last_name || c.first_name",
            "organization": "o.name",
            "status": "c.status",
            "created": "c.created_at",
        },
        default="name",
    ),
    "deals": ListSpec(
        select=DEAL_SELECT,
        search=("d.title", "o.name"),
        sort={
            "title": "d.title",
            "value": "d.value",
            "stage": "d.stage",
            "close_date": "d.close_date",
            "organization": "o.name",
        },
        default="title",
    ),
}


def _row(row: sqlite3.Row | None) -> dict[str, Any] | None:
    return dict(row) if row else None


def with_deal_extras(deal: dict[str, Any]) -> dict[str, Any]:
    deal["probability"] = PROBABILITY[deal["stage"]]
    deal["expected_revenue"] = expected_revenue(deal["value"], deal["stage"])
    return deal


def list_records(
    conn: sqlite3.Connection, kind: str, q: str, sort: str | None, order: str, page: int
) -> dict[str, Any]:
    spec = LISTS[kind]
    where, params = "", []
    if q:
        where = " WHERE " + " OR ".join(f"{col} LIKE ?" for col in spec.search)
        params = [f"%{q}%"] * len(spec.search)
    column = spec.sort.get(sort or spec.default, spec.sort[spec.default])
    direction = "DESC" if order == "desc" else "ASC"
    base = f"{spec.select}{where}"
    total = conn.execute(f"SELECT COUNT(*) FROM ({base})", params).fetchone()[0]
    rows = conn.execute(
        f"{base} ORDER BY {column} COLLATE NOCASE {direction}, 1 LIMIT ? OFFSET ?",
        [*params, PAGE_SIZE, (max(page, 1) - 1) * PAGE_SIZE],
    ).fetchall()
    items = [dict(r) for r in rows]
    if kind == "deals":
        items = [with_deal_extras(d) for d in items]
    return {"items": items, "total": total, "page": max(page, 1), "page_size": PAGE_SIZE}


def pipeline(conn: sqlite3.Connection) -> list[dict[str, Any]]:
    """Every deal for the board, biggest first within a stage (spec R9)."""
    rows = conn.execute(f"{DEAL_SELECT} ORDER BY d.value DESC, d.id")
    return [with_deal_extras(dict(r)) for r in rows]


def get_organization(conn: sqlite3.Connection, org_id: int) -> dict[str, Any] | None:
    return _row(conn.execute(f"{ORG_SELECT} WHERE o.id = ?", (org_id,)).fetchone())


def get_contact(conn: sqlite3.Connection, contact_id: int) -> dict[str, Any] | None:
    return _row(conn.execute(f"{CONTACT_SELECT} WHERE c.id = ?", (contact_id,)).fetchone())


def get_deal(conn: sqlite3.Connection, deal_id: int) -> dict[str, Any] | None:
    deal = _row(conn.execute(f"{DEAL_SELECT} WHERE d.id = ?", (deal_id,)).fetchone())
    return with_deal_extras(deal) if deal else None


def insert(conn: sqlite3.Connection, table: str, values: dict[str, Any]) -> int:
    cols = ", ".join(values)
    marks = ", ".join("?" for _ in values)
    cur = conn.execute(f"INSERT INTO {table} ({cols}) VALUES ({marks})", list(values.values()))
    return int(cur.lastrowid or 0)


def update(conn: sqlite3.Connection, table: str, record_id: int, values: dict[str, Any]) -> None:
    if values:
        sets = ", ".join(f"{col} = ?" for col in values)
        conn.execute(f"UPDATE {table} SET {sets} WHERE id = ?", [*values.values(), record_id])


def delete(conn: sqlite3.Connection, table: str, record_id: int) -> bool:
    return conn.execute(f"DELETE FROM {table} WHERE id = ?", (record_id,)).rowcount > 0


def related(conn: sqlite3.Connection, kind: str, column: str, record_id: int) -> list[dict]:
    select = {"contacts": CONTACT_SELECT, "deals": DEAL_SELECT}[kind]
    alias = "c" if kind == "contacts" else "d"
    rows = conn.execute(f"{select} WHERE {alias}.{column} = ? ORDER BY 1", (record_id,))
    items = [dict(r) for r in rows]
    return [with_deal_extras(d) for d in items] if kind == "deals" else items


ACTIVITY_SELECT = """
SELECT a.*, d.title AS deal_title,
  CASE WHEN c.id IS NULL THEN NULL ELSE c.first_name || ' ' || c.last_name END AS contact_name,
  COALESCE(o1.name, o2.name) AS organization_name
FROM activities a
LEFT JOIN contacts c ON c.id = a.contact_id
LEFT JOIN deals d ON d.id = a.deal_id
LEFT JOIN organizations o1 ON o1.id = d.organization_id
LEFT JOIN organizations o2 ON o2.id = c.organization_id"""
TIMELINE_ORDER = " ORDER BY a.date DESC, a.id DESC"

TIMELINE_FILTERS = {
    "deal": "a.deal_id = :id",
    "contact": "a.contact_id = :id OR a.deal_id IN (SELECT id FROM deals WHERE contact_id = :id)",
    "organization": (
        "a.deal_id IN (SELECT id FROM deals WHERE organization_id = :id)"
        " OR a.contact_id IN (SELECT id FROM contacts WHERE organization_id = :id)"
    ),
}


def timeline(conn: sqlite3.Connection, kind: str, record_id: int) -> list[dict[str, Any]]:
    """Activities for a record, newest first (spec R10)."""
    sql = f"{ACTIVITY_SELECT} WHERE {TIMELINE_FILTERS[kind]}{TIMELINE_ORDER}"
    return [dict(r) for r in conn.execute(sql, {"id": record_id})]


def get_activity(conn: sqlite3.Connection, activity_id: int) -> dict[str, Any] | None:
    return _row(conn.execute(f"{ACTIVITY_SELECT} WHERE a.id = ?", (activity_id,)).fetchone())


def _month_starts(today: date, count: int) -> list[date]:
    months, year, month = [], today.year, today.month
    for _ in range(count):
        months.insert(0, date(year, month, 1))
        month -= 1
        if month == 0:
            year, month = year - 1, 12
    return months


def dashboard(conn: sqlite3.Connection, today: date) -> dict[str, Any]:
    """Numbers for the dashboard (spec R8)."""
    deals = [dict(r) for r in conn.execute("SELECT value, stage, close_date FROM deals")]
    open_deals = [d for d in deals if d["stage"] in OPEN_STAGES]
    month_key = today.strftime("%Y-%m")
    won = [d for d in deals if d["stage"] == "Won" and d["close_date"]]
    revenue = [
        {
            "month": start.strftime("%b"),
            "value": sum(d["value"] for d in won if d["close_date"][:7] == start.strftime("%Y-%m")),
        }
        for start in _month_starts(today, 6)
    ]
    by_stage = [
        {
            "stage": stage,
            "count": sum(1 for d in deals if d["stage"] == stage),
            "value": sum(d["value"] for d in deals if d["stage"] == stage),
        }
        for stage in STAGES
    ]
    follow_ups = conn.execute(
        f"{ACTIVITY_SELECT} WHERE a.type = 'Task' AND a.done = 0 ORDER BY a.date, a.id LIMIT 6"
    ).fetchall()
    recent = conn.execute(
        f"{ACTIVITY_SELECT} WHERE a.date <= ?{TIMELINE_ORDER} LIMIT 8", (today.isoformat(),)
    ).fetchall()
    return {
        "open_pipeline": sum(d["value"] for d in open_deals),
        "weighted_forecast": sum(expected_revenue(d["value"], d["stage"]) for d in open_deals),
        "won_this_month": sum(d["value"] for d in won if d["close_date"][:7] == month_key),
        "open_deals": len(open_deals),
        "revenue_by_month": revenue,
        "by_stage": by_stage,
        "follow_ups": [dict(r) for r in follow_ups],
        "recent_activity": [dict(r) for r in recent],
    }
