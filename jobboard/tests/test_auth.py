from tests.conftest import PASSWORD


def test_register_succeeds(client):
    r = client.post(
        "/auth/register",
        json={"email": "new@b.com", "password": PASSWORD, "full_name": "New User"},
    )
    assert r.status_code < 300


def test_duplicate_register_is_rejected(client):
    body = {"email": "dup@b.com", "password": PASSWORD, "full_name": "Dup"}
    assert client.post("/auth/register", json=body).status_code < 300
    assert client.post("/auth/register", json=body).status_code == 400


def test_wrong_password_is_rejected(client, make_user):
    user = make_user()
    r = client.post("/auth/login", data={"username": user["email"], "password": "nope"})
    assert r.status_code == 401


def test_unknown_email_is_rejected(client):
    r = client.post("/auth/login", data={"username": "ghost@b.com", "password": PASSWORD})
    assert r.status_code == 401


def test_me_requires_token(client):
    assert client.get("/users/me").status_code == 401


def test_me_rejects_garbage_token(client):
    r = client.get("/users/me", headers={"Authorization": "Bearer not.a.token"})
    assert r.status_code == 401


def test_me_returns_logged_in_user(client, make_user):
    user = make_user("Alice")
    r = client.get("/users/me", headers=user["headers"])
    assert r.status_code == 200
    assert r.json()["email"] == user["email"]