# Job Board Backend

A backend-first job board API built with **FastAPI**, **PostgreSQL** and **SQLAlchemy**. Users register and log in with JWT authentication, employers post jobs, candidates search and apply. The project focuses on backend fundamentals: API design, relational modeling, migrations, authentication, full-text search, containerization and automated tests.

<!-- TODO: add a screenshot or GIF of the frontend / Swagger UI here -->

**Live demo:** <!-- TODO: https://your-deployment-url -->  ·  **API docs:** `/docs`

## Features

- **Authentication:** bcrypt password hashing, signed JWT access tokens with expiry, OAuth2 password flow (works with Swagger's Authorize button)
- **Authorization:** only a job's author can edit or delete it
- **Jobs:** full CRUD, with skills normalized to lowercase
- **Applications:** apply once per job (enforced by both an API check and a database unique constraint)
- **Search and filtering:**
  - PostgreSQL full-text search (`tsvector` generated column + GIN index) with stemming, `"phrases"`, `or` and `-exclusions`, weighted so title matches rank above description matches
  - Multi-skill filter with `all` / `any` matching (array operators + GIN index)
  - Filters for location, company, remote, salary range and posting date
  - Sorting (`newest`, `oldest`, `salary_high`, `salary_low`, `relevance`) with deterministic tiebreakers
  - Pagination with `total` and `total_pages`
- **Migrations:** schema versioned with Alembic
- **Deployment-ready:** Dockerfile, Docker Compose with healthchecks and a persistent volume, `/health` endpoint

## Architecture

```mermaid
flowchart LR
    Client[Frontend / API client] -->|HTTPS + JWT| API[FastAPI app]
    API --> Auth[Auth: bcrypt + JWT]
    API --> Jobs[Jobs + Applications]
    API --> Users[Users]
    Auth --> DB[(PostgreSQL)]
    Jobs --> DB
    Users --> DB
    Alembic[Alembic migrations] --> DB
```

```mermaid
erDiagram
    USERS ||--o{ JOBS : posts
    USERS ||--o{ APPLICATIONS : submits
    JOBS  ||--o{ APPLICATIONS : receives
```

## Tech stack

| Layer | Choice |
|---|---|
| Framework | FastAPI, Pydantic v2 |
| Database | PostgreSQL |
| ORM / migrations | SQLAlchemy 2.0, Alembic |
| Auth | PyJWT, passlib (bcrypt) |
| Testing | pytest |
| Packaging | Docker, Docker Compose |
| Frontend | <!-- TODO: e.g. React + Vite --> |

## API overview

Interactive docs are served at `/docs` (Swagger UI).

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | no | Create an account |
| POST | `/auth/login` | no | Log in (form: `username` = email, `password`), returns a JWT |
| GET | `/users/me` | yes | Current user |
| GET | `/users/me/applications` | yes | Applications submitted by the current user |
| GET | `/jobs` | no | Search, filter, sort, paginate |
| POST | `/jobs` | yes | Create a job |
| GET | `/jobs/{id}` | no | Get one job |
| PUT | `/jobs/{id}` | owner | Update a job |
| DELETE | `/jobs/{id}` | owner | Delete a job |
| POST | `/jobs/{id}/apply` | yes | Apply to a job |
| GET | `/health` | no | Liveness and database check |

### `GET /jobs` query parameters

| Parameter | Example | Notes |
|---|---|---|
| `q` | `q="site reliability" or kubernetes` | Full-text search |
| `skill` | `skill=python,docker` | Comma-separated |
| `match` | `match=any` | `all` (default) or `any` |
| `location`, `company` | `location=delhi` | Case-insensitive partial match |
| `remote` | `remote=true` | |
| `salary_min`, `salary_max` | `salary_min=1000000` | Jobs with no salary are excluded when used |
| `posted_after` | `posted_after=2026-01-01` | |
| `sort` | `sort=relevance` | `relevance` requires `q` |
| `page`, `page_size` | `page=2&page_size=20` | `page_size` max 100 |

## Getting started

### Option 1: Docker (recommended)

Requires Docker Desktop.

```bash
cp .env.example .env
# edit .env: set POSTGRES_PASSWORD and SECRET_KEY
python -c "import secrets; print(secrets.token_hex(32))"   # use this for SECRET_KEY

docker compose up -d --build --wait
```

The API is now at http://localhost:8000 (docs at `/docs`). Migrations run automatically on startup.

```bash
docker compose logs -f api   # follow logs
docker compose down          # stop, keep data
docker compose down -v       # stop and DELETE the database volume
```

### Option 2: Run locally

Requires Python 3.13 and a running PostgreSQL instance.

```bash
python -m venv venv
venv\Scripts\activate            # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt

cp .env.example .env             # then edit DATABASE_URL and SECRET_KEY
alembic upgrade head
uvicorn app.main:app --reload
```

### Environment variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | e.g. `postgresql+psycopg2://user:password@localhost:5432/jobboard` |
| `SECRET_KEY` | Long random string used to sign JWTs. Never commit it. |
| `ALGORITHM` | JWT algorithm (default `HS256`) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token lifetime (default `30`) |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Used by Docker Compose |

## Running the tests

```bash
pytest
```

<!-- TODO: note any test prerequisites, e.g. "requires a running Postgres test database" -->

## Project structure

```
app/
├── main.py              # app creation, router registration, /health
├── database.py          # engine, session factory, get_db dependency
├── core/
│   ├── config.py        # environment configuration
│   └── security.py      # hashing, JWT creation/verification, auth dependency
├── models/              # SQLAlchemy models (User, Job, Application)
├── schemas/             # Pydantic request/response models
└── routers/             # auth, jobs, users
alembic/                 # migrations
tests/                   # pytest suite
Dockerfile
docker-compose.yml
```

## Design decisions

- **Routers stay thin; the database does the heavy lifting.** Filtering, counting and pagination happen in SQL, not in Python lists.
- **Constraints in the database, friendly errors in the API.** The duplicate-application check returns a clean 400, and the unique constraint guarantees correctness under concurrent requests.
- **Search vector is a generated column**, so it can never drift out of sync with a job's title and description.
- **Deterministic pagination.** Every sort ends with the primary key as a tiebreaker so pages never overlap or skip rows.
- **Identical login errors** for "unknown email" and "wrong password" so the endpoint can't be used to discover accounts.
- **Secrets live in the environment**, never in the image or the repository.

## Known limitations

- JWTs can't be revoked before they expire, and there are no refresh tokens
- `PUT` ignores `null` values, so a field like `salary_min` can't be cleared once set
- Offset pagination slows down on very deep pages (keyset pagination would fix this)
- English-only stemming; no typo or prefix matching (`pg_trgm` would add this)
- No rate limiting on login

## Deployment

### Docker / any container host

Use the Dockerfile directly. Set the environment variables above on the host and point `DATABASE_URL` at a managed PostgreSQL instance.

### Vercel

<!-- TODO: fill in after deploying; see the deployment notes in your project docs -->

## Roadmap

- Refresh tokens and logout
- Employer/candidate roles
- Resume upload and skill extraction
- Rate limiting
- CI pipeline running the test suite on every push

## License

<!-- TODO: choose a license, e.g. MIT -->