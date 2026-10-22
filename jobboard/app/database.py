from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.core.config import DATABASE_URL

#Engine: manages a pool of connections to postgres. Created once
engine = create_engine(DATABASE_URL, pool_pre_ping = True)

#SessionLocal: a factory, calling sessionlocal() gives a fresh session
SessionLocal = sessionmaker(bind = engine, autoflush = False, autocommit = False)

class Base(DeclarativeBase):
    """All ORM models inherit from this so SQLAlchemy can track the tables."""
    pass

def get_db():
    """FastAPI dependency: one session per request , always closed afterward."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()