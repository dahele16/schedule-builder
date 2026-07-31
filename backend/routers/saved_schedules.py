from fastapi import APIRouter, Depends, status
from sqlmodel import Session, select

from backend.auth import get_current_session_user
from backend.database import get_session
from backend.models import SavedSchedule, User
from backend.schemas import SavedScheduleCreate, SavedScheduleRead


router = APIRouter(prefix="/saved-schedules", tags=["saved-schedules"])


def to_read_model(saved_schedule: SavedSchedule) -> SavedScheduleRead:
    return SavedScheduleRead(
        id=saved_schedule.id,
        name=saved_schedule.name,
        schedule=saved_schedule.payload,
        createdAt=saved_schedule.created_at.isoformat(),
    )


@router.post("", response_model=SavedScheduleRead, status_code=status.HTTP_201_CREATED)
def create_saved_schedule(
    request: SavedScheduleCreate,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_session_user),
) -> SavedScheduleRead:
    saved_schedule = SavedSchedule(
        name=request.name.strip(),
        payload=request.schedule.model_dump(mode="json"),
        owner_id=current_user.id,
    )
    session.add(saved_schedule)
    session.commit()
    session.refresh(saved_schedule)
    return to_read_model(saved_schedule)


@router.get("", response_model=list[SavedScheduleRead])
def list_saved_schedules(
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_session_user),
) -> list[SavedScheduleRead]:
    schedules = session.exec(
        select(SavedSchedule)
        .where(SavedSchedule.owner_id == current_user.id)
        .order_by(SavedSchedule.created_at.desc())
    ).all()
    return [to_read_model(schedule) for schedule in schedules]
