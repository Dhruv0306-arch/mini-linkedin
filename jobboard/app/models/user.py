from sqlalchemy import String

from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key = True)
    email: Mapped[str] = mapped_column(String(255), unique = True, index = True)
    full_name: Mapped[str] = mapped_column(String(255))
    hashed_password : Mapped[str] = mapped_column(String(255))

    jobs: Mapped[list["Job"]] = relationship(back_populates="poster")
    applications: Mapped[list["Application"]] = relationship(back_populates="user")