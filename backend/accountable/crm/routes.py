import sqlite3
from collections.abc import Iterator
from datetime import date
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Query, Response

from accountable.core.db import transaction
from accountable.crm import health, tables
from accountable.crm.schemas import (
    ActivityIn,
    ActivityPatch,
    ContactIn,
    ContactPatch,
    DealIn,
    DealPatch,
    OrganizationIn,
    OrganizationPatch,
)

router = APIRouter(prefix="/api")


def db() -> Iterator[sqlite3.Connection]:
    with transaction() as conn:
        yield conn


Db = Annotated[sqlite3.Connection, Depends(db)]


def field_error(field: str, message: str, status: int = 422) -> HTTPException:
    return HTTPException(status, detail=[{"loc": ["body", field], "msg": message}])


def found(record: dict[str, Any] | None, what: str) -> dict[str, Any]:
    if record is None:
        raise HTTPException(404, detail=f"{what} not found")
    return record


def list_params(
    q: str = "", sort: str | None = None, order: str = "asc", page: Annotated[int, Query(ge=1)] = 1
) -> dict[str, Any]:
    return {"q": q.strip(), "sort": sort, "order": order, "page": page}


ListParams = Annotated[dict[str, Any], Depends(list_params)]


# Organizations


def _unique_org_name(conn: sqlite3.Connection, name: str, own_id: int | None = None) -> None:
    row = conn.execute("SELECT id FROM organizations WHERE name = ? COLLATE NOCASE", (name,))
    match = row.fetchone()
    if match and match["id"] != own_id:
        raise field_error("name", "An organization with this name already exists", 409)


@router.get("/organizations")
def list_organizations(conn: Db, params: ListParams):
    return tables.list_records(conn, "organizations", **params)


@router.post("/organizations", status_code=201)
def create_organization(body: OrganizationIn, conn: Db):
    _unique_org_name(conn, body.name)
    org_id = tables.insert(conn, "organizations", body.model_dump())
    return tables.get_organization(conn, org_id)


@router.get("/organizations/{org_id}")
def read_organization(org_id: int, conn: Db):
    org = found(tables.get_organization(conn, org_id), "Organization")
    org["contacts"] = tables.related(conn, "contacts", "organization_id", org_id)
    org["deals"] = tables.related(conn, "deals", "organization_id", org_id)
    return org


@router.patch("/organizations/{org_id}")
def update_organization(org_id: int, body: OrganizationPatch, conn: Db):
    found(tables.get_organization(conn, org_id), "Organization")
    changes = body.model_dump(exclude_unset=True, exclude_none=True)
    if "name" in changes:
        _unique_org_name(conn, changes["name"], org_id)
    tables.update(conn, "organizations", org_id, changes)
    return tables.get_organization(conn, org_id)


@router.delete("/organizations/{org_id}", status_code=204)
def delete_organization(org_id: int, conn: Db):
    """Contacts and deals are kept and become unlinked (spec R2)."""
    if not tables.delete(conn, "organizations", org_id):
        raise HTTPException(404, detail="Organization not found")
    return Response(status_code=204)


@router.get("/organizations/{org_id}/timeline")
def organization_timeline(org_id: int, conn: Db):
    found(tables.get_organization(conn, org_id), "Organization")
    return tables.timeline(conn, "organization", org_id)


# Contacts


def _require_org(conn: sqlite3.Connection, org_id: int) -> None:
    if tables.get_organization(conn, org_id) is None:
        raise field_error("organization_id", "Choose an existing organization")


@router.get("/contacts")
def list_contacts(conn: Db, params: ListParams):
    return tables.list_records(conn, "contacts", **params)


@router.post("/contacts", status_code=201)
def create_contact(body: ContactIn, conn: Db):
    _require_org(conn, body.organization_id)
    contact_id = tables.insert(conn, "contacts", body.model_dump())
    return tables.get_contact(conn, contact_id)


@router.get("/contacts/{contact_id}")
def read_contact(contact_id: int, conn: Db):
    contact = found(tables.get_contact(conn, contact_id), "Contact")
    contact["deals"] = tables.related(conn, "deals", "contact_id", contact_id)
    return contact


@router.patch("/contacts/{contact_id}")
def update_contact(contact_id: int, body: ContactPatch, conn: Db):
    found(tables.get_contact(conn, contact_id), "Contact")
    changes = body.model_dump(exclude_unset=True, exclude_none=True)
    if "organization_id" in changes:
        _require_org(conn, changes["organization_id"])
    tables.update(conn, "contacts", contact_id, changes)
    return tables.get_contact(conn, contact_id)


@router.delete("/contacts/{contact_id}", status_code=204)
def delete_contact(contact_id: int, conn: Db):
    if not tables.delete(conn, "contacts", contact_id):
        raise HTTPException(404, detail="Contact not found")
    return Response(status_code=204)


@router.get("/contacts/{contact_id}/timeline")
def contact_timeline(contact_id: int, conn: Db):
    found(tables.get_contact(conn, contact_id), "Contact")
    return tables.timeline(conn, "contact", contact_id)


# Deals


def _check_deal_links(conn: sqlite3.Connection, org_id: int | None, contact_id: int | None):
    if org_id is not None:
        _require_org(conn, org_id)
    if contact_id is not None:
        contact = tables.get_contact(conn, contact_id)
        if contact is None or (org_id is not None and contact["organization_id"] != org_id):
            raise field_error("contact_id", "Choose a contact from this organization")


def apply_stage_change(
    conn: sqlite3.Connection, deal: dict[str, Any], from_stage: str, stage: str
) -> dict:
    """Log the move and apply the Won rule (spec R6, R7). Returns extra column changes."""
    tables.insert(
        conn,
        "activities",
        {
            "type": "Note",
            "summary": f"Stage changed from {from_stage} to {stage}",
            "date": date.today().isoformat(),
            "deal_id": deal["id"],
            "contact_id": None,
        },
    )
    health.record_stage(conn, deal["id"], stage, date.today())
    if stage != "Won":
        return {}
    if deal["contact_id"]:
        tables.update(conn, "contacts", deal["contact_id"], {"status": "Customer"})
    return {"close_date": date.today().isoformat()}


@router.get("/deals")
def list_deals(conn: Db, params: ListParams):
    return tables.list_records(conn, "deals", **params)


@router.post("/deals", status_code=201)
def create_deal(body: DealIn, conn: Db):
    _check_deal_links(conn, body.organization_id, body.contact_id)
    values = body.model_dump()
    if body.stage == "Won":
        values["close_date"] = values["close_date"] or date.today()
        if body.contact_id:
            tables.update(conn, "contacts", body.contact_id, {"status": "Customer"})
    values["close_date"] = values["close_date"].isoformat() if values["close_date"] else None
    deal_id = tables.insert(conn, "deals", values)
    health.record_stage(conn, deal_id, body.stage, date.today())
    return tables.get_deal(conn, deal_id)


@router.get("/pipeline")
def get_pipeline(conn: Db):
    flags = health.flags_by_deal(conn, date.today())
    return [deal | {"flags": flags.get(deal["id"], [])} for deal in tables.pipeline(conn)]


@router.get("/pipeline-health")
def get_pipeline_health(conn: Db):
    return health.health_report(conn, date.today())


@router.get("/deals/{deal_id}")
def read_deal(deal_id: int, conn: Db):
    return found(tables.get_deal(conn, deal_id), "Deal")


@router.patch("/deals/{deal_id}")
def update_deal(deal_id: int, body: DealPatch, conn: Db):
    deal = found(tables.get_deal(conn, deal_id), "Deal")
    changes = body.model_dump(exclude_unset=True)
    changes = {
        k: v for k, v in changes.items() if v is not None or k in ("close_date", "contact_id")
    }
    org_id = changes.get("organization_id", deal["organization_id"])
    if "organization_id" in changes and "contact_id" not in changes and deal["contact_id"]:
        contact = tables.get_contact(conn, deal["contact_id"])
        if contact and contact["organization_id"] != org_id:
            changes["contact_id"] = None
    if "organization_id" in changes:
        _require_org(conn, org_id)
    if changes.get("contact_id") is not None:
        _check_deal_links(conn, org_id, changes["contact_id"])
    if "close_date" in changes and changes["close_date"] is not None:
        changes["close_date"] = changes["close_date"].isoformat()
    new_stage = changes.get("stage")
    if new_stage and new_stage != deal["stage"]:
        extra = apply_stage_change(conn, deal | changes, deal["stage"], new_stage)
        changes.update(extra)
    tables.update(conn, "deals", deal_id, changes)
    return tables.get_deal(conn, deal_id)


@router.delete("/deals/{deal_id}", status_code=204)
def delete_deal(deal_id: int, conn: Db):
    if not tables.delete(conn, "deals", deal_id):
        raise HTTPException(404, detail="Deal not found")
    return Response(status_code=204)


@router.get("/deals/{deal_id}/timeline")
def deal_timeline(deal_id: int, conn: Db):
    found(tables.get_deal(conn, deal_id), "Deal")
    return tables.timeline(conn, "deal", deal_id)


# Activities and dashboard


@router.post("/activities", status_code=201)
def create_activity(body: ActivityIn, conn: Db):
    if body.contact_id is None and body.deal_id is None:
        raise field_error("summary", "Link the activity to a contact or a deal")
    if body.contact_id is not None:
        found(tables.get_contact(conn, body.contact_id), "Contact")
    if body.deal_id is not None:
        found(tables.get_deal(conn, body.deal_id), "Deal")
    values = body.model_dump() | {"date": body.date.isoformat(), "done": int(body.done)}
    return tables.get_activity(conn, tables.insert(conn, "activities", values))


@router.patch("/activities/{activity_id}")
def update_activity(activity_id: int, body: ActivityPatch, conn: Db):
    found(tables.get_activity(conn, activity_id), "Activity")
    tables.update(conn, "activities", activity_id, {"done": int(body.done)})
    return tables.get_activity(conn, activity_id)


@router.delete("/activities/{activity_id}", status_code=204)
def delete_activity(activity_id: int, conn: Db):
    if not tables.delete(conn, "activities", activity_id):
        raise HTTPException(404, detail="Activity not found")
    return Response(status_code=204)


@router.get("/dashboard")
def get_dashboard(conn: Db):
    return tables.dashboard(conn, date.today())
