from fastapi import APIRouter

from backend.ranking import generate_ranked_schedules
from backend.schemas import GenerateSchedulesRequest, GenerateSchedulesResponse


router = APIRouter(prefix="/schedules", tags=["schedules"])


@router.post("/generate", response_model=GenerateSchedulesResponse)
def generate_schedules(request: GenerateSchedulesRequest) -> GenerateSchedulesResponse:
    return GenerateSchedulesResponse(
        schedules=generate_ranked_schedules(request.courses, request.preferences),
    )
