import os
from pathlib import Path
from uuid import uuid4

import psycopg2
import pytest
from dotenv import load_dotenv
from psycopg2 import sql
from sqlalchemy.engine import make_url

ROOT = Path(__file__).resolve().parent.parent

# --- Point the app at the TEST database BEFORE any `app` import ---------
load_dotenv(ROOT / ".env")
_user = os.getenv("POSTGRES_USER", "postgres")
_pw = os.getenv("POSTGRES_PASSWORD", "postgres")
# Port 5433 is the Postgres container from docker-compose (docker compose up -d db)
TEST_DATABASE_URL = os.getenv(
    "TEST_DATABASE_URL",
    f"postgresql+psycopg2://{_user}:{_pw}@localhost:5433/jobboard_test",
)
os.environ["DATABASE_URL"] = TEST_DATABASE_URL
os.environ.setdefault("SECRET_KEY", "test-secret-key-not-for-production")

PASSWORD = "secret123"


def _create_test_database():
    url = make_url(TEST_DATABASE_URL)
    # Safety: never run against a database that isn't clearly a test one
    assert url.database.endswith("_test"), "Test database name must end with _test"
    conn = psycopg2.connect(
        host=url.host, port=url.port, user=url.username,
        password=url.password, dbname="postgres",
    )
    conn.autocommit = True
    with conn.cursor() as cur:
        cur.execute("SELECT 1 FROM pg_database WHERE datname = %s", (url.database,))
        if not cur.fetchone():
            cur.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(url.database)))
    conn.close()


@pytest.fixture(scope="session", autouse=True)
def _database():
    """Create the test DB if needed and build the schema with the real migrations."""
    _create_test_database()
    from alembic import command
    from alembic.config import Config

    cfg = Config(str(ROOT / "alembic.ini"))
    cfg.set_main_option("script_location", str(ROOT / "alembic"))
    command.upgrade(cfg, "head")
    yield


@pytest.fixture(autouse=True)
def _clean_tables(_database):
    """After every test, empty all tables so tests never affect each other."""
    yield
    from sqlalchemy import text

    import app.models  # noqa: F401  (registers all tables on Base.metadata)
    from app.database import Base, engine

    names = ", ".join(f'"{t.name}"' for t in Base.metadata.sorted_tables)
    with engine.begin() as conn:
        conn.execute(text(f"TRUNCATE {names} RESTART IDENTITY CASCADE"))


@pytest.fixture
def client():
    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app) as c:
        yield c


@pytest.fixture
def make_user(client):
    """Factory: registers a user, logs in, returns email, id and auth headers."""

    def _make(name="Test User"):
        email = f"{uuid4().hex[:10]}@b.com"
        r = client.post(
            "/auth/register",
            json={"email": email, "password": PASSWORD, "full_name": name},
        )
        assert r.status_code < 300, r.text
        r = client.post("/auth/login", data={"username": email, "password": PASSWORD})
        assert r.status_code == 200, r.text
        headers = {"Authorization": f"Bearer {r.json()['access_token']}"}
        me = client.get("/users/me", headers=headers).json()
        return {"email": email, "id": me["id"], "headers": headers}

    return _make


@pytest.fixture
def make_job(client):
    """Factory: posts a job as the given user and returns the response JSON."""

    def _make(user, **overrides):
        body = {
            "title": "Backend Engineer",
            "company_name": "Test Co",
            "location": "Delhi",
            "description": "test job",
            "skills": ["Python", "Docker"],
        }
        body.update(overrides)
        r = client.post("/jobs", json=body, headers=user["headers"])
        assert r.status_code < 300, r.text
        return r.json()

    return _make