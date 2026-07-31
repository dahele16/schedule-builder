from __future__ import annotations

from datetime import time
import re

from pydantic import ValidationError

from .schemas import CourseInput, MeetingInput, ParseCoursesResult, SectionInput


SUPPORTED_DAYS = {"M", "T", "W", "R", "F", "S", "U"}
UNSUPPORTED_AUTOMATION_TERMS = ("ocr", "scrape", "scraping", "script", "browser automation", "portal automation")
TIME_RANGE_PATTERN = re.compile(r"^(?P<start>\d{1,2}:\d{2})\s*-\s*(?P<end>\d{1,2}:\d{2})$")


def parse_course_paste(text: str) -> ParseCoursesResult:
    if not text or not text.strip():
        return ParseCoursesResult(courses=[], errors=[_error(0, "text", "Paste input is required.")])

    lowered = text.lower()
    if any(term in lowered for term in UNSUPPORTED_AUTOMATION_TERMS):
        return ParseCoursesResult(
            courses=[],
            errors=[_error(0, "text", "Unsupported automation source. Paste course rows manually using course | section | days | start-end.")],
        )

    rows = [(index, row) for index, row in enumerate((row.strip() for row in text.splitlines() if row.strip()), start=1)]
    grouped_sections: dict[str, list[SectionInput]] = {}
    course_names: dict[str, str | None] = {}
    errors: list[dict[str, int | str]] = []

    for row_number, row in rows:
        parts = [part.strip() for part in row.split("|")]
        if len(parts) != 4:
            errors.append(_error(row_number, "format", "Expected course | section | days | start-end."))
            continue

        course_code, section_label, day_codes, time_range = parts
        if not course_code:
            errors.append(_error(row_number, "course", "Course code is required."))
            continue
        if not section_label:
            errors.append(_error(row_number, "section", "Section label is required."))
            continue

        days = _parse_days(day_codes)
        invalid_days = [day for day in day_codes.upper().replace(" ", "") if day not in SUPPORTED_DAYS]
        if invalid_days:
            errors.append(_error(row_number, "days", f"Unsupported day code '{invalid_days[0]}'."))
            continue
        if not days:
            errors.append(_error(row_number, "days", "At least one day code is required."))
            continue

        parsed_range = _parse_time_range(time_range)
        if parsed_range is None:
            errors.append(_error(row_number, "time", "Expected time range like 09:00-10:15."))
            continue
        start, end = parsed_range
        if end <= start:
            errors.append(_error(row_number, "time", "End time must be after start time."))
            continue

        try:
            section = SectionInput(
                id=f"{course_code.upper()}-{section_label}",
                label=section_label,
                meetings=[MeetingInput(day=day, start=start, end=end) for day in days],
            )
        except ValidationError as exc:
            errors.append(_error(row_number, "row", exc.errors()[0]["msg"]))
            continue

        normalized_code = course_code.upper()
        grouped_sections.setdefault(normalized_code, []).append(section)
        course_names.setdefault(normalized_code, None)

    if errors:
        return ParseCoursesResult(courses=[], errors=errors)

    courses = [CourseInput(code=code, name=course_names[code], sections=sections) for code, sections in grouped_sections.items()]
    return ParseCoursesResult(courses=courses, errors=[])


def _parse_days(value: str) -> list[str]:
    return [day for day in value.upper().replace(" ", "") if day in SUPPORTED_DAYS]


def _parse_time_range(value: str) -> tuple[time, time] | None:
    match = TIME_RANGE_PATTERN.match(value.strip())
    if not match:
        return None
    try:
        return time.fromisoformat(match.group("start")), time.fromisoformat(match.group("end"))
    except ValueError:
        return None


def _error(row: int, field: str, message: str) -> dict[str, int | str]:
    return {"row": row, "field": field, "message": message}
