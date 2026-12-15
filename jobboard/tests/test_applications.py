def test_apply_succeeds_and_is_listed(client, make_user, make_job):
    job = make_job(make_user())
    applicant = make_user()
    r = client.post(f"/jobs/{job['id']}/apply", json={"cover_note": "hello"},
                    headers=applicant["headers"])
    assert r.status_code < 300
    r = client.get("/users/me/applications", headers=applicant["headers"])
    assert len(r.json()) == 1


def test_duplicate_apply_is_rejected(client, make_user, make_job):
    job = make_job(make_user())
    applicant = make_user()
    url = f"/jobs/{job['id']}/apply"
    body = {"cover_note": "hello"}
    assert client.post(url, json=body, headers=applicant["headers"]).status_code < 300
    assert client.post(url, json=body, headers=applicant["headers"]).status_code == 400


def test_apply_requires_login(client, make_user, make_job):
    job = make_job(make_user())
    r = client.post(f"/jobs/{job['id']}/apply", json={"cover_note": "hi"})
    assert r.status_code == 401


def test_applications_list_requires_login(client):
    assert client.get("/users/me/applications").status_code == 401