import pytest

from backend.parsing import parse_course_paste


def test_supported_paste_grammar_groups_sections_by_course():
    result = parse_course_paste(
        """
        COP3530 | 001 | MW | 09:00-10:15
        COP3530 | 002 | TR | 11:00-12:15
        ENC1101 | A01 | F | 10:00-10:50
        """
    )

    assert [course.code for course in result.courses] == ["COP3530", "ENC1101"]
    assert [section.label for section in result.courses[0].sections] == ["001", "002"]
    assert result.courses[0].sections[0].meetings[0].day == "M"
    assert result.courses[0].sections[0].meetings[1].day == "W"
    assert result.errors == []


def test_empty_paste_is_rejected_without_courses():
    result = parse_course_paste("  \n\t  ")

    assert result.courses == []
    assert result.errors == [
        {
            "row": 0,
            "field": "text",
            "message": "Paste input is required.",
        }
    ]


def test_malformed_rows_report_rejected_fields_and_no_partial_courses():
    result = parse_course_paste(
        """
        COP3530 | 001 | MW
        ENC1101 | A01 | X | 10:00-10:50
        MAC2311 | 002 | TR | 14:00-13:15
        """
    )

    assert result.courses == []
    assert result.errors == [
        {"row": 1, "field": "format", "message": "Expected course | section | days | start-end."},
        {"row": 2, "field": "days", "message": "Unsupported day code 'X'."},
        {"row": 3, "field": "time", "message": "End time must be after start time."},
    ]


@pytest.mark.parametrize("source_word", ["OCR", "scrape", "script", "browser automation"])
def test_unsupported_automation_source_is_rejected(source_word):
    result = parse_course_paste(f"This data requires {source_word} from the portal")

    assert result.courses == []
    assert result.errors[0]["field"] == "text"
    assert "Unsupported automation source" in result.errors[0]["message"]
