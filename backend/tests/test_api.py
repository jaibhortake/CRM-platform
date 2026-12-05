from datetime import date


def test_health(client):
    assert client.get("/api/health").json() == {"ok": True}


def test_organization_crud_and_unique_name(client, org):
    assert client.post("/api/organizations", json={"name": "acme"}).status_code == 409
    updated = client.patch(f"/api/organizations/{org['id']}", json={"industry": "Tools"}).json()
    assert updated["industry"] == "Tools"
    assert client.post("/api/organizations", json={"name": "  "}).status_code == 422
    assert client.get("/api/organizations/999").status_code == 404


def test_delete_org_keeps_children(client, org, contact, deal):
    assert client.delete(f"/api/organizations/{org['id']}").status_code == 204
    assert client.get(f"/api/contacts/{contact['id']}").json()["organization_id"] is None
    kept = client.get(f"/api/deals/{deal['id']}").json()
    assert kept["organization_id"] is None and kept["organization_name"] is None


def test_contact_requires_existing_org(client):
    body = {"first_name": "A", "last_name": "B"}
    assert client.post("/api/contacts", json=body).status_code == 422
    assert client.post("/api/contacts", json=body | {"organization_id": 42}).status_code == 422


def test_deal_validation(client, org, contact):
    other = client.post("/api/organizations", json={"name": "Other"}).json()
    base = {"title": "X", "value": 10, "organization_id": other["id"]}
    assert client.post("/api/deals", json=base | {"contact_id": contact["id"]}).status_code == 422
    assert client.post("/api/deals", json=base | {"value": -1}).status_code == 422
    assert client.post("/api/deals", json=base | {"stage": "Maybe"}).status_code == 422
    created = client.post("/api/deals", json=base).json()
    assert created["probability"] == 5 and created["expected_revenue"] == 1


def test_moving_org_clears_contact_from_other_org(client, org, contact, deal):
    other = client.post("/api/organizations", json={"name": "Other"}).json()
    moved = client.patch(f"/api/deals/{deal['id']}", json={"organization_id": other["id"]}).json()
    assert moved["contact_id"] is None


def test_won_rule_and_stage_log(client, contact, deal):
    won = client.patch(f"/api/deals/{deal['id']}", json={"stage": "Won"}).json()
    assert won["close_date"] == date.today().isoformat()
    assert client.get(f"/api/contacts/{contact['id']}").json()["status"] == "Customer"
    timeline = client.get(f"/api/deals/{deal['id']}/timeline").json()
    assert timeline[0]["summary"] == "Stage changed from Lead to Won"
    back = client.patch(f"/api/deals/{deal['id']}", json={"stage": "Negotiation"}).json()
    assert back["close_date"] == date.today().isoformat()
    assert client.get(f"/api/contacts/{contact['id']}").json()["status"] == "Customer"


def test_timelines(client, org, contact, deal):
    today = date.today().isoformat()
    client.post(
        "/api/activities",
        json={"type": "Call", "summary": "on deal", "date": today, "deal_id": deal["id"]},
    )
    client.post(
        "/api/activities",
        json={
            "type": "Email",
            "summary": "on contact",
            "date": "2020-01-01",
            "contact_id": contact["id"],
        },
    )
    contact_line = [
        a["summary"] for a in client.get(f"/api/contacts/{contact['id']}/timeline").json()
    ]
    assert contact_line == ["on deal", "on contact"]
    org_line = [a["summary"] for a in client.get(f"/api/organizations/{org['id']}/timeline").json()]
    assert org_line == ["on deal", "on contact"]


def test_activity_needs_link_and_can_be_done(client, deal):
    body = {"type": "Task", "summary": "Call back", "date": "2030-01-01"}
    assert client.post("/api/activities", json=body).status_code == 422
    task = client.post("/api/activities", json=body | {"deal_id": deal["id"]}).json()
    assert client.patch(f"/api/activities/{task['id']}", json={"done": True}).json()["done"] == 1
    assert client.delete(f"/api/activities/{task['id']}").status_code == 204


def test_list_search_sort_page(client):
    for i in range(30):
        client.post(
            "/api/organizations",
            json={"name": f"Org {i:02d}", "industry": "Retail" if i % 2 else "Food"},
        )
    page2 = client.get("/api/organizations?page=2").json()
    assert page2["total"] == 30 and len(page2["items"]) == 5
    top = client.get("/api/organizations?sort=name&order=desc").json()["items"][0]
    assert top["name"] == "Org 29"
    assert client.get("/api/organizations?q=retail").json()["total"] == 15


def test_dashboard_numbers(client, org):
    for stage, value in [("Lead", 1000), ("Proposal", 2000), ("Won", 500), ("Lost", 900)]:
        client.post(
            "/api/deals",
            json={"title": stage, "value": value, "stage": stage, "organization_id": org["id"]},
        )
    data = client.get("/api/dashboard").json()
    assert data["open_pipeline"] == 3000
    assert data["weighted_forecast"] == 50 + 800
    assert data["won_this_month"] == 500
    assert data["open_deals"] == 2
    assert len(data["revenue_by_month"]) == 6 and data["revenue_by_month"][-1]["value"] == 500
    assert [s["stage"] for s in data["by_stage"]][0] == "Lead"


def test_delete_missing_records_404(client):
    for kind in ("organizations", "contacts", "deals", "activities"):
        assert client.delete(f"/api/{kind}/999").status_code == 404


def test_pipeline_returns_all_deals_biggest_first(client, org):
    for i in range(30):
        client.post("/api/deals", json={"title": f"D{i}", "value": i, "organization_id": org["id"]})
    board = client.get("/api/pipeline").json()
    assert len(board) == 30 and board[0]["value"] == 29


def test_recent_activity_excludes_future_tasks(client, deal):
    client.post(
        "/api/activities",
        json={"type": "Task", "summary": "future", "date": "2099-01-01", "deal_id": deal["id"]},
    )
    client.post(
        "/api/activities",
        json={"type": "Call", "summary": "past", "date": "2020-01-01", "deal_id": deal["id"]},
    )
    recent = [a["summary"] for a in client.get("/api/dashboard").json()["recent_activity"]]
    assert recent == ["past"]


def test_website_must_be_http(client, org):
    bad = {"name": "Evil", "website": "javascript:alert(1)"}
    assert client.post("/api/organizations", json=bad).status_code == 422
    assert (
        client.patch(
            f"/api/organizations/{org['id']}", json={"website": "javascript:x"}
        ).status_code
        == 422
    )
    ok = client.post("/api/organizations", json={"name": "Good", "website": "https://good.example"})
    assert ok.status_code == 201
