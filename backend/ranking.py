from __future__ import annotations

from collections import defaultdict
from itertools import product

from .schemas import CourseInput, PreferencesInput, RankedSchedule, RankedSection, ScoreExplanation, SectionInput


def generate_ranked_schedules(courses: list[CourseInput], preferences: PreferencesInput) -> list[RankedSchedule]:
    candidates: list[tuple[SectionInput, ...]] = []
    for combination in product(*(course.sections for course in courses)):
        if not _has_conflict(combination):
            candidates.append(combination)

    ranked = [_build_ranked_schedule(courses, sections, preferences) for sections in candidates]
    ranked.sort(key=lambda schedule: (-schedule.score, _tie_key(schedule)))
    return [schedule.model_copy(update={"id": f"schedule-{index}"}) for index, schedule in enumerate(ranked, start=1)]


def _build_ranked_schedule(
    courses: list[CourseInput],
    sections: tuple[SectionInput, ...],
    preferences: PreferencesInput,
) -> RankedSchedule:
    course_by_section_id = {section.id: course.code for course in courses for section in course.sections}
    factors = {
        "morning": (_morning_score(sections), preferences.morning),
        "compactness": (_compactness_score(sections), preferences.compactness),
        "dayBalance": (_day_balance_score(sections), preferences.day_balance),
    }
    explanation = [
        ScoreExplanation(factor=factor, weight=weight, impact=round(score * weight, 3))
        for factor, (score, weight) in factors.items()
    ]
    total_score = round(sum(item.impact for item in explanation), 3)
    ranked_sections = [
        RankedSection(id=section.id, courseCode=course_by_section_id[section.id], label=section.label, meetings=section.meetings)
        for section in sections
    ]
    return RankedSchedule(id="pending", sections=ranked_sections, score=total_score, explanation=explanation)


def _has_conflict(sections: tuple[SectionInput, ...]) -> bool:
    meetings = [meeting for section in sections for meeting in section.meetings]
    for index, meeting in enumerate(meetings):
        for other in meetings[index + 1 :]:
            if meeting.day == other.day and meeting.start < other.end and meeting.end > other.start:
                return True
    return False


def _morning_score(sections: tuple[SectionInput, ...]) -> float:
    meetings = [meeting for section in sections for meeting in section.meetings]
    if not meetings:
        return 0
    average_start_minutes = sum(_minutes(meeting.start) for meeting in meetings) / len(meetings)
    latest_supported_start = 18 * 60
    earliest_supported_start = 7 * 60
    normalized = (latest_supported_start - average_start_minutes) / (latest_supported_start - earliest_supported_start)
    return _clamp(normalized)


def _compactness_score(sections: tuple[SectionInput, ...]) -> float:
    meetings_by_day = _meetings_by_day(sections)
    if not meetings_by_day:
        return 0
    day_scores = []
    for meetings in meetings_by_day.values():
        first_start = min(_minutes(meeting.start) for meeting in meetings)
        last_end = max(_minutes(meeting.end) for meeting in meetings)
        class_minutes = sum(_minutes(meeting.end) - _minutes(meeting.start) for meeting in meetings)
        gap_minutes = max((last_end - first_start) - class_minutes, 0)
        day_scores.append(1 - min(gap_minutes / (8 * 60), 1))
    return sum(day_scores) / len(day_scores)


def _day_balance_score(sections: tuple[SectionInput, ...]) -> float:
    meetings_by_day = _meetings_by_day(sections)
    if len(meetings_by_day) <= 1:
        return 0
    counts = [len(meetings) for meetings in meetings_by_day.values()]
    spread = max(counts) - min(counts)
    return _clamp(1 - (spread / max(len(sections), 1)))


def _meetings_by_day(sections: tuple[SectionInput, ...]):
    meetings_by_day = defaultdict(list)
    for section in sections:
        for meeting in section.meetings:
            meetings_by_day[meeting.day].append(meeting)
    return meetings_by_day


def _minutes(value) -> int:
    return value.hour * 60 + value.minute


def _clamp(value: float) -> float:
    return max(0, min(1, value))


def _tie_key(schedule: RankedSchedule) -> tuple[str, ...]:
    return tuple(sorted(section.id for section in schedule.sections))
