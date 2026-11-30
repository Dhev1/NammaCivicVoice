
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func, select
from pydantic import BaseModel
from typing import Optional

from app.database import Base, engine, get_db
from app.models import Complaint, ComplaintUpdate


# --------------------------------------------------
# APPLICATION INITIALIZATION
# --------------------------------------------------

app = FastAPI(
    title="Namma Civic Voice API",
    description="Multilingual Voice-First Civic Grievance Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Create database tables
Base.metadata.create_all(bind=engine)


# --------------------------------------------------
# REQUEST SCHEMAS
# --------------------------------------------------

class ComplaintCreate(BaseModel):
    category: str
    description: str
    original_transcript: Optional[str] = None
    language: str = "ta-IN"
    duration: Optional[str] = None
    landmark: str
    city: str = "Chennai"
    confirmed: bool = False


class WorkerUpdate(BaseModel):
    message: str
    status: str
    worker_name: str = "Demo Worker"
    confirmed: bool = False


# --------------------------------------------------
# ROOT AND HEALTH CHECK
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "application": "Namma Civic Voice",
        "message": "Welcome to Namma Civic Voice API",
        "status": "running"
    }


@app.get("/health")
def health(db: Session = Depends(get_db)):
    db.execute(select(func.now()))

    return {
        "status": "healthy",
        "database": "connected"
    }


# --------------------------------------------------
# CITIZEN: REGISTER COMPLAINT
# --------------------------------------------------

@app.post("/api/complaints", status_code=201)
def create_complaint(
    data: ComplaintCreate,
    db: Session = Depends(get_db)
):

    if not data.confirmed:
        raise HTTPException(
            status_code=400,
            detail="Citizen confirmation is required before registration."
        )

    complaint = Complaint(
        category=data.category,
        description=data.description,
        original_transcript=data.original_transcript,
        language=data.language,
        duration=data.duration,
        landmark=data.landmark,
        city=data.city,
        confirmed=True,
        department=data.category,
        status="Registered"
    )

    try:
        db.add(complaint)
        db.flush()

        # First complaint will be NCV-1024
        complaint.reference_id = f"NCV-{1023 + complaint.id}"

        initial_update = ComplaintUpdate(
            complaint_id=complaint.id,
            status="Registered",
            message="Complaint successfully registered.",
            updated_by="SYSTEM"
        )

        db.add(initial_update)
        db.commit()
        db.refresh(complaint)

        return {
            "message": "Complaint registered successfully",
            "reference_id": complaint.reference_id,
            "category": complaint.category,
            "description": complaint.description,
            "location": complaint.landmark,
            "duration": complaint.duration,
            "status": complaint.status,
            "created_at": complaint.created_at
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to register complaint."
        )


# --------------------------------------------------
# CITIZEN: GET ALL COMPLAINTS
# --------------------------------------------------

@app.get("/api/complaints")
def get_complaints(db: Session = Depends(get_db)):

    complaints = (
        db.query(Complaint)
        .order_by(Complaint.created_at.desc())
        .all()
    )

    return complaints


# --------------------------------------------------
# CITIZEN: TRACK COMPLAINT
# --------------------------------------------------

@app.get("/api/complaints/{reference_id}")
def get_complaint(
    reference_id: str,
    db: Session = Depends(get_db)
):

    complaint = db.query(Complaint).filter(
        Complaint.reference_id == reference_id
    ).first()

    if not complaint:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found."
        )

    return {
        "reference_id": complaint.reference_id,
        "category": complaint.category,
        "description": complaint.description,
        "original_transcript": complaint.original_transcript,
        "language": complaint.language,
        "location": complaint.landmark,
        "city": complaint.city,
        "duration": complaint.duration,
        "department": complaint.department,
        "status": complaint.status,
        "assigned_worker": complaint.assigned_worker,
        "created_at": complaint.created_at,

        "history": [
            {
                "status": update.status,
                "message": update.message,
                "updated_by": update.updated_by,
                "created_at": update.created_at
            }
            for update in complaint.updates
        ]
    }


# --------------------------------------------------
# MUNICIPAL WORKER: UPDATE COMPLAINT
# --------------------------------------------------

@app.post("/api/workers/complaints/{reference_id}/update")
def worker_update(
    reference_id: str,
    data: WorkerUpdate,
    db: Session = Depends(get_db)
):

    if not data.confirmed:
        raise HTTPException(
            status_code=400,
            detail="Worker confirmation is required before saving."
        )

    allowed_statuses = [
        "Assigned",
        "In Progress",
        "Resolved"
    ]

    if data.status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="Invalid complaint status."
        )

    complaint = db.query(Complaint).filter(
        Complaint.reference_id == reference_id
    ).first()

    if not complaint:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found."
        )

    # Prevent invalid backward transitions
    status_order = {
        "Registered": 0,
        "Assigned": 1,
        "In Progress": 2,
        "Resolved": 3
    }

    if status_order[data.status] < status_order[complaint.status]:
        raise HTTPException(
            status_code=400,
            detail="Complaint cannot move to an earlier status."
        )

    complaint.status = data.status
    complaint.assigned_worker = data.worker_name

    update = ComplaintUpdate(
        complaint_id=complaint.id,
        status=data.status,
        message=data.message,
        updated_by=data.worker_name
    )

    try:
        db.add(update)
        db.commit()

        return {
            "message": "Complaint status updated successfully",
            "reference_id": reference_id,
            "status": complaint.status,
            "updated_by": data.worker_name
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update complaint."
        )


# --------------------------------------------------
# ADMIN: DASHBOARD ANALYTICS
# --------------------------------------------------

@app.get("/api/admin/dashboard")
def dashboard(db: Session = Depends(get_db)):

    total = db.query(Complaint).count()

    resolved = db.query(Complaint).filter(
        Complaint.status == "Resolved"
    ).count()

    pending = total - resolved

    category_counts = (
        db.query(
            Complaint.category,
            func.count(Complaint.id)
        )
        .group_by(Complaint.category)
        .all()
    )

    status_counts = (
        db.query(
            Complaint.status,
            func.count(Complaint.id)
        )
        .group_by(Complaint.status)
        .all()
    )

    return {
        "total_complaints": total,
        "pending_complaints": pending,
        "resolved_complaints": resolved,

        "category_counts": {
            category: count
            for category, count in category_counts
        },

        "status_counts": {
            status: count
            for status, count in status_counts
        }
    }


# --------------------------------------------------
# ADMIN: RECENT COMPLAINTS
# --------------------------------------------------

@app.get("/api/admin/recent-complaints")
def recent_complaints(db: Session = Depends(get_db)):

    complaints = (
        db.query(Complaint)
        .order_by(Complaint.created_at.desc())
        .limit(10)
        .all()
    )

    return [
        {
            "reference_id": c.reference_id,
            "category": c.category,
            "location": c.landmark,
            "status": c.status,
            "created_at": c.created_at
        }
        for c in complaints
    ]
