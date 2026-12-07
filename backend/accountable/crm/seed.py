"""Sample data so a new user sees a realistic pipeline (spec R13, R14)."""

import random
import sqlite3
from datetime import date, timedelta

from accountable.crm import tables
from accountable.crm.health import record_stage
from accountable.crm.rules import OPEN_STAGES, STAGES

ORGS = [
    ("Atlas Logistics", "Logistics"),
    ("Juniper Health", "Healthcare"),
    ("Northwind Traders", "Wholesale"),
    ("Orbit Retail", "Retail"),
    ("Brightpath Education", "Education"),
    ("Cedar Bank", "Finance"),
    ("Vela Foods", "Food"),
    ("Kite Energy", "Energy"),
]
FIRST = ["Dana", "Andre", "Beth", "Priya", "Marco", "Lena", "Omar", "Sara", "Tom", "Yuki"]
LAST = ["Ortiz", "Shah", "Kim", "Novak", "Reyes", "Brown", "Iyer", "Costa", "Weber", "Ali"]
TITLES = ["CEO", "CFO", "Head of Operations", "IT Director", "Procurement Lead"]
DEALS = [
    "Annual license",
    "Fleet tracking rollout",
    "Clinic onboarding",
    "POS integration",
    "Campus pilot",
    "Data migration",
    "Supplier portal",
    "Analytics add-on",
    "Support renewal",
    "Training package",
]
SUMMARIES = {
    "Call": "Discovery call about requirements",
    "Email": "Sent pricing overview",
    "Meeting": "Demo with the operations team",
    "Note": "Budget confirmed for next quarter",
    "Task": "Follow up on proposal",
}


def _history_path(rng: random.Random, final: str) -> list[str]:
    """The stages a sample deal walked through to reach its final stage."""
    if final in OPEN_STAGES:
        return list(OPEN_STAGES[: OPEN_STAGES.index(final) + 1])
    reached = rng.randint(0, 3) if final == "Lost" else rng.choice([2, 3, 3])
    return [*OPEN_STAGES[: reached + 1], final]


def _write_history(
    conn: sqlite3.Connection,
    rng: random.Random,
    deal_id: int,
    path: list[str],
    started: date,
    today: date,
) -> date:
    """Spread the stage changes between the deal's start and today; return the last one's date."""
    span = max((today - started).days, len(path))
    days = sorted(rng.sample(range(span), len(path) - 1)) if len(path) > 1 else []
    entered = started
    for stage, offset in zip(path, [0, *days], strict=True):
        entered = started + timedelta(days=offset)
        record_stage(conn, deal_id, stage, entered)
    return entered


def seed(conn: sqlite3.Connection, today: date | None = None) -> None:
    today = today or date.today()
    rng = random.Random(42)
    org_ids = []
    for name, industry in ORGS:
        website = "https://" + name.split()[0].lower() + ".example.com"
        org_ids.append(
            tables.insert(
                conn, "organizations", {"name": name, "industry": industry, "website": website}
            )
        )
    contacts = []
    for i in range(20):
        org_id = org_ids[i % len(org_ids)]
        first, last = FIRST[i % 10], LAST[(i * 3 + i // 10) % 10]
        values = {
            "first_name": first,
            "last_name": last,
            "email": f"{first.lower()}.{last.lower()}@example.com",
            "title": TITLES[i % len(TITLES)],
            "organization_id": org_id,
        }
        contacts.append((tables.insert(conn, "contacts", values), org_id))
    for i in range(30):
        contact_id, org_id = contacts[i % len(contacts)]
        stage = STAGES[rng.choices(range(6), weights=[4, 4, 3, 3, 9, 7])[0]]
        offset = -rng.randint(0, 170) if stage in ("Won", "Lost") else rng.randint(-10, 90)
        path = _history_path(rng, stage)
        started = today - timedelta(
            days=rng.randint(20, 200) if stage in ("Won", "Lost") else rng.randint(5, 75)
        )
        deal_id = tables.insert(
            conn,
            "deals",
            {
                "title": DEALS[i % len(DEALS)],
                "value": rng.randrange(5, 120) * 1000,
                "stage": stage,
                "close_date": (today + timedelta(days=offset)).isoformat(),
                "organization_id": org_id,
                "contact_id": contact_id,
                "created_at": started.isoformat(),
            },
        )
        closed_on = _write_history(conn, rng, deal_id, path, started, today)
        if stage in ("Won", "Lost"):  # a closed deal closed when it entered its final stage
            tables.update(conn, "deals", deal_id, {"close_date": closed_on.isoformat()})
        if stage == "Won":
            tables.update(conn, "contacts", contact_id, {"status": "Customer"})
        for kind in rng.sample(list(SUMMARIES), 2):
            is_task = kind == "Task"
            day = today + timedelta(days=rng.randint(0, 14) if is_task else -rng.randint(0, 60))
            tables.insert(
                conn,
                "activities",
                {
                    "type": kind,
                    "summary": SUMMARIES[kind],
                    "date": day.isoformat(),
                    "done": 0,
                    "deal_id": deal_id,
                    "contact_id": contact_id,
                },
            )
    conn.commit()
