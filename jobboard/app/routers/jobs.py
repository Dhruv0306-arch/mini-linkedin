import math
from datetime import date
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database import get_db
from app.models import Application, Job, User
from app.schemas.application import ApplicationCreate, ApplicationOut
from app.schemas.job import JobCreate, JobListOut, JobOut, JobUpdate

router = APIRouter(prefix="/jobs", tags=["jobs"])


def normalize_skills(skills: list[str]) -> list[str]:
    return [s.strip().lower() for s in skills if s.strip()]


@router.get("", response_model=JobListOut)
def list_jobs(
    q: Optional[str] = Query(None, description='Full-text search. Supports "phrases", or, -exclude'),
    location: Optional[str] = None,
    company: Optional[str] = None,
    skill: Optional[str] = Query(None, description="Comma-separated, e.g. python,fastapi"),
    match: Literal["all", "any"] = Query("all", description="Require ALL or ANY of the skills"),
    remote: Optional[bool] = None,
    salary_min: Optional[int] = Query(None, ge=0),
    salary_max: Optional[int] = Query(None, ge=0),
    posted_after: Optional[date] = None,
    sort: Literal["newest", "oldest", "salary_high", "salary_low", "relevance"] = "newest",
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
):
    conditions = []
    ts_query = None

    if q and q.strip():
        # websearch_to_tsquery never raises syntax errors on messy user input
        ts_query = func.websearch_to_tsquery("english", q)
        conditions.append(Job.search_vector.bool_op("@@")(ts_query))

    if location:
        conditions.append(Job.location.icontains(location, autoescape=True))
    if company:
        conditions.append(Job.company_name.icontains(company, autoescape=True))

    if skill:
        wanted = normalize_skills(skill.split(","))
        if wanted:
            if match == "all":
                conditions.append(Job.skills.contains(wanted))   # array @> wanted
            else:
                conditions.append(Job.skills.overlap(wanted))    # array && wanted

    if remote is not None:
        conditions.append(Job.remote == remote)

    # Jobs with no salary info at all are excluded when a salary filter is used.
    if salary_min is not None:
        conditions.append(func.coalesce(Job.salary_max, Job.salary_min) >= salary_min)
    if salary_max is not None:
        conditions.append(func.coalesce(Job.salary_min, Job.salary_max) <= salary_max)

    if posted_after:
        conditions.append(Job.created_at >= posted_after)

    # Sorting: always end with a unique tiebreaker (id) so pages never overlap or skip rows.
    if sort == "relevance":
        if ts_query is None:
            raise HTTPException(status_code=400, detail="sort=relevance requires a search query (q)")
        order = [func.ts_rank(Job.search_vector, ts_query).desc(), Job.id.desc()]
    else:
        order = {
            "newest": [Job.created_at.desc(), Job.id.desc()],
            "oldest": [Job.created_at.asc(), Job.id.asc()],
            "salary_high": [
                func.coalesce(Job.salary_max, Job.salary_min).desc().nulls_last(),
                Job.id.desc(),
            ],
            "salary_low": [
                func.coalesce(Job.salary_min, Job.salary_max).asc().nulls_last(),
                Job.id.asc(),
            ],
        }[sort]

    total = db.scalar(select(func.count(Job.id)).where(*conditions)) or 0

    jobs = db.scalars(
        select(Job)
        .where(*conditions)
        .order_by(*order)
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    return JobListOut(
        total=total,
        total_pages=math.ceil(total / page_size) if total else 0,
        page=page,
        page_size=page_size,
        results=[JobOut.model_validate(j) for j in jobs],
    )


@router.post("", response_model=JobOut, status_code=status.HTTP_201_CREATED)
def create_job(
    payload: JobCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    data = payload.model_dump()
    data["skills"] = normalize_skills(data["skills"])

    job = Job(**data, posted_by=current_user.id)
    db.add(job)
    db.commit()
    db.refresh(job)
    return job


@router.get("/{job_id}", response_model=JobOut)
def get_job(job_id: int, db: Session = Depends(get_db)):
    job = db.get(Job, job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@router.put("/{job_id}", response_model=JobOut)
def update_job(
    job_id: int,
    payload: JobUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    job = db.get(Job, job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.posted_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to edit this job")

    changes = payload.model_dump(exclude_unset=True)
    for field, value in changes.items():
        if value is None:
            continue
        if field == "skills":
            value = normalize_skills(value)
        setattr(job, field, value)

    db.commit()
    db.refresh(job)
    return job

@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    job = db.get(Job, job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.posted_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this job")

    db.delete(job)
    db.commit()


@router.post(
    "/{job_id}/apply",
    response_model=ApplicationOut,
    status_code=status.HTTP_201_CREATED,
)
def apply_to_job(
    job_id: int,
    payload: ApplicationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    job = db.get(Job, job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")

    already_applied = db.scalar(
        select(Application).where(
            Application.job_id == job_id, Application.user_id == current_user.id
        )
    )
    if already_applied:
        raise HTTPException(status_code=400, detail="You already applied to this job")

    application = Application(
        job_id=job_id, user_id=current_user.id, cover_note=payload.cover_note
    )
    db.add(application)
    try:
        db.commit()
    except IntegrityError:
        # Two simultaneous requests can both pass the check above;
        # the database's unique constraint is the real safety net.
        db.rollback()
        raise HTTPException(status_code=400, detail="You already applied to this job")
    db.refresh(application)
    return application