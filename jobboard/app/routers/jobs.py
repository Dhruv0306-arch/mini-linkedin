from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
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
    location: Optional[str] = None,
    skill: Optional[str] = None,
    remote: Optional[bool] = None,
    salary_min: Optional[int] = None,
    salary_max: Optional[int] = None,
    q: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(Job)

    if location:
        stmt = stmt.where(Job.location.ilike(f"%{location}%"))
    if skill:
        stmt = stmt.where(Job.skills.contains([skill.strip().lower()]))
    if remote is not None:
        stmt = stmt.where(Job.remote == remote)
    if salary_min is not None:
        stmt = stmt.where(func.coalesce(Job.salary_max, 0) >= salary_min)
    if salary_max is not None:
        stmt = stmt.where(func.coalesce(Job.salary_min, 0) <= salary_max)
    if q:
        stmt = stmt.where(
            or_(Job.title.ilike(f"%{q}%"), Job.description.ilike(f"%{q}%"))
        )

    # Count matching rows BEFORE applying limit/offset.
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))

    # Stable ordering is required for pagination to be consistent.
    stmt = (
        stmt.order_by(Job.created_at.desc(), Job.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    jobs = db.scalars(stmt).all()

    return JobListOut(
        total=total,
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