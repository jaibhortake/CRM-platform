import pytest
from fastapi.testclient import TestClient

from accountable.core.db import connect, migrate


@pytest.fixture
def client(tmp_path, monkeypatch):
    """A client on a throwaway database, so tests never touch real data (plan risk 1)."""
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "test.db"))
    conn = connect()
    migrate(conn)
    conn.close()
    from accountable.main import app

    return TestClient(app)


@pytest.fixture
def org(client):
    return client.post("/api/organizations", json={"name": "Acme"}).json()


@pytest.fixture
def contact(client, org):
    body = {"first_name": "Ann", "last_name": "Lee", "organization_id": org["id"]}
    return client.post("/api/contacts", json=body).json()


@pytest.fixture
def deal(client, org, contact):
    body = {
        "title": "Big deal",
        "value": 1000,
        "organization_id": org["id"],
        "contact_id": contact["id"],
    }
    return client.post("/api/deals", json=body).json()
