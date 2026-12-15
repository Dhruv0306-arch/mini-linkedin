def test_create_job_sets_owner_and_lowercases_skills(make_user, make_job):
    user = make_user()
    job = make_job(user)
    assert job["posted_by"] == user["id"]
    assert job["skills"] == ["python", "docker"]


def test_create_job_requires_login(client):
    r = client.post(
        "/jobs",
        json={"title": "x", "company_name": "y", "location": "z",
              "description": "d", "skills": []},
    )
    assert r.status_code == 401


def test_get_job_by_id(client, make_user, make_job):
    job = make_job(make_user())
    r = client.get(f"/jobs/{job['id']}")
    assert r.status_code == 200
    assert r.json()["title"] == job["title"]


def test_missing_job_returns_404(client):
    assert client.get("/jobs/999999").status_code == 404


def test_full_text_search_finds_only_matching_job(client, make_user, make_job):
    user = make_user()
    make_job(user, title="Zebra Wrangler", description="manages zebras")
    make_job(user, title="Accountant", description="does books")
    r = client.get("/jobs", params={"q": "zebra"})
    assert r.status_code == 200
    assert r.json()["total"] == 1


def test_skill_filter_requires_all_skills(client, make_user, make_job):
    make_job(make_user(), skills=["Python", "Docker"])
    assert client.get("/jobs", params={"skill": "python,docker"}).json()["total"] == 1
    assert client.get("/jobs", params={"skill": "python,java"}).json()["total"] == 0


def test_owner_can_update_job(client, make_user, make_job):
    owner = make_user()
    job = make_job(owner)
    r = client.put(f"/jobs/{job['id']}", json={"title": "Renamed"}, headers=owner["headers"])
    assert r.status_code == 200
    assert r.json()["title"] == "Renamed"


def test_non_owner_cannot_update_job(client, make_user, make_job):
    job = make_job(make_user())
    other = make_user()
    r = client.put(f"/jobs/{job['id']}", json={"title": "Hacked"}, headers=other["headers"])
    assert r.status_code == 403
    assert client.get(f"/jobs/{job['id']}").json()["title"] == job["title"]


def test_non_owner_cannot_delete_job(client, make_user, make_job):
    job = make_job(make_user())
    other = make_user()
    r = client.delete(f"/jobs/{job['id']}", headers=other["headers"])
    assert r.status_code == 403


def test_owner_can_delete_job(client, make_user, make_job):
    owner = make_user()
    job = make_job(owner)
    assert client.delete(f"/jobs/{job['id']}", headers=owner["headers"]).status_code < 300
    assert client.get(f"/jobs/{job['id']}").status_code == 404