from __future__ import annotations

from datetime import time
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


DayCode = Literal["M", "T", "W", "R", "F", "S", "U"]


class MeetingInput(BaseModel):
    day: DayCode
    start: time
    end: time

    @model_validator(mode="after")
    def validate_time_range(self) -> "MeetingInput":
        if self.end <= self.start:
            raise ValueError("Meeting end time must be after start time")
        return self


class SectionInput(BaseModel):
    id: str
    label: str
    meetings: list[MeetingInput] = Field(min_length=1)


class CourseInput(BaseModel):
    code: str
    name: str | None = None
    sections: list[SectionInput] = Field(min_length=1)


class PreferencesInput(BaseModel):
    compactness: float = Field(default=5, ge=0, le=10)
    morning: float = Field(default=5, ge=0, le=10)
    day_balance: float = Field(default=5, alias="dayBalance", ge=0, le=10)

    model_config = ConfigDict(populate_by_name=True)


class GenerateSchedulesRequest(BaseModel):
    courses: list[CourseInput] = Field(min_length=1)
    preferences: PreferencesInput = Field(default_factory=PreferencesInput)


class ScoreExplanation(BaseModel):
    factor: Literal["morning", "compactness", "dayBalance"]
    weight: float
    impact: float


class RankedSection(BaseModel):
    id: str
    courseCode: str
    label: str
    meetings: list[MeetingInput]


class RankedSchedule(BaseModel):
    id: str
    sections: list[RankedSection]
    score: float
    explanation: list[ScoreExplanation]


class GenerateSchedulesResponse(BaseModel):
    schedules: list[RankedSchedule]


class ParseError(BaseModel):
    row: int
    field: str
    message: str


class ParseCoursesResult(BaseModel):
    courses: list[CourseInput]
    errors: list[dict[str, int | str]]


class SavedScheduleCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    schedule: RankedSchedule


class SavedScheduleRead(BaseModel):
    id: int
    name: str
    schedule: RankedSchedule
    createdAt: str
