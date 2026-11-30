
from sqlalchemy import (
    Column, Integer, String, Text, DateTime,
    Boolean, ForeignKey
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(Integer, primary_key=True, index=True)

    reference_id = Column(String(30), unique=True, index=True)

    category = Column(String(50), nullable=False)
    description = Column(Text, nullable=False)
    original_transcript = Column(Text)

    language = Column(String(20), default="ta-IN")
    duration = Column(String(100))

    landmark = Column(String(255), nullable=False)
    city = Column(String(100), default="Chennai")

    department = Column(String(100))
    status = Column(String(30), default="Registered")

    citizen_id = Column(String(100), default="DEMO-CITIZEN")
    assigned_worker = Column(String(100))

    confirmed = Column(Boolean, default=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    updates = relationship(
        "ComplaintUpdate",
        back_populates="complaint",
        cascade="all, delete-orphan"
    )


class ComplaintUpdate(Base):
    __tablename__ = "complaint_updates"

    id = Column(Integer, primary_key=True, index=True)

    complaint_id = Column(
        Integer,
        ForeignKey("complaints.id"),
        nullable=False
    )

    status = Column(String(30), nullable=False)
    message = Column(Text, nullable=False)
    updated_by = Column(String(100), default="SYSTEM")

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    complaint = relationship(
        "Complaint",
        back_populates="updates"
    )
