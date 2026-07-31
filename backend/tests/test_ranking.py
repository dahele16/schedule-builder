from fastapi.testclient import TestClient
import pytest

from backend.ranking import generate_ranked_schedules
from backend.schemas import CourseInput, GenerateSchedulesRequest, MeetingInput, PreferencesInput, SectionInput


def section(section_id: str, label: str, day: str, start: str, end: str) -> SectionInput:
    return SectionInput(id=section_id, label=label, meetings=[MeetingInput(day=day, start=start, end=end)])


def test_overlapping_sections_are_excluded_from_generated_schedules():
    courses = [
        CourseInput(
            code="COP3530",
            name="Data Structures",
            sections=[section("cop-early", "001", "M", "09:00", "10:15")],
        ),
        CourseInput(
            code="ENC1101",
            name="Writing",
            sections=[
                section("enc-conflict", "A01", "M", "10:00", "10:50"),
                section("enc-valid", "A02", "T", "10:00", "10:50"),
            ],
        ),
    ]

    schedules = generate_ranked_schedules(courses, PreferencesInput())

    assert len(schedules) == 1
    assert [item.id for item in schedules[0].sections] == ["cop-early", "enc-valid"]


def test_no_valid_schedules_returns_empty_ranked_list():
    courses = [
        CourseInput(code="COP3530", sections=[section("cop", "001", "M", "09:00", "10:15")]),
        CourseInput(code="ENC1101", sections=[section("enc", "A01", "M", "09:30", "10:00")]),
    ]

    assert generate_ranked_schedules(courses, PreferencesInput()) == []


def test_preference_weights_change_order_and_include_explanations():
    courses = [
        CourseInput(
            code="COP3530",
            sections=[
                section("cop-morning", "001", "M", "08:00", "09:15"),
                section("cop-afternoon", "002", "M", "14:00", "15:15"),
            ],
        ),
        CourseInput(code="ENC1101", sections=[section("enc", "A01", "M", "15:30", "16:20")]),
    ]

    morning_first = generate_ranked_schedules(courses, PreferencesInput(morning=10, compactness=0, dayBalance=0))
    compact_first = generate_ranked_schedules(courses, PreferencesInput(morning=0, compactness=10, dayBalance=0))

    assert morning_first[0].sections[0].id == "cop-morning"
    assert compact_first[0].sections[0].id == "cop-afternoon"
    assert {item.factor for item in morning_first[0].explanation} == {"morning", "compactness", "dayBalance"}


def test_tie_scores_use_stable_section_key_ordering():
    courses = [
        CourseInput(
            code="COP3530",
            sections=[
                section("b-section", "002", "T", "10:00", "11:00"),
                section("a-section", "001", "T", "10:00", "11:00"),
            ],
        )
    ]

    first = generate_ranked_schedules(courses, PreferencesInput())
    second = generate_ranked_schedules(courses, PreferencesInput())

    assert [schedule.sections[0].id for schedule in first] == ["a-section", "b-section"]
    assert [schedule.id for schedule in first] == [schedule.id for schedule in second]


def test_invalid_preference_weights_are_rejected_by_generate_api(monkeypatch):
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("DATABASE_URL", "sqlite:///:memory:")
    monkeypatch.setenv("SECRET_KEY", "a-test-secret-with-more-than-thirty-two-characters")

    from backend.config import clear_settings_cache
    clear_settings_cache()
    from backend.main import app

    with TestClient(app) as client:
        response = client.post(
            "/schedules/generate",
            json={
                "courses": [{"code": "COP3530", "sections": [{"id": "cop", "label": "001", "meetings": [{"day": "M", "start": "09:00", "end": "10:15"}]}]}],
                "preferences": {"morning": 11, "compactness": 0, "dayBalance": 0},
            },
        )

    assert response.status_code == 422


def test_generate_api_returns_ranked_explanations(monkeypatch):
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("DATABASE_URL", "sqlite:///:memory:")
    monkeypatch.setenv("SECRET_KEY", "a-test-secret-with-more-than-thirty-two-characters")

    from backend.config import clear_settings_cache
    clear_settings_cache()
    from backend.main import app

    with TestClient(app) as client:
        response = client.post(
            "/schedules/generate",
            json={
                "courses": [{"code": "COP3530", "sections": [{"id": "cop", "label": "001", "meetings": [{"day": "M", "start": "09:00", "end": "10:15"}]}]}],
                "preferences": {"morning": 5, "compactness": 5, "dayBalance": 5},
            },
        )

    assert response.status_code == 200
    body = response.json()
    assert body["schedules"][0]["sections"][0]["id"] == "cop"
    assert body["schedules"][0]["explanation"]
